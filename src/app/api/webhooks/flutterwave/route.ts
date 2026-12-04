import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { verifyAndSettleOrderPayment } from "@/lib/payment";

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req: NextRequest) {
  const secretHash = process.env.FLUTTERWAVE_WEBHOOK_HASH;
  if (!secretHash) {
    console.error("Missing FLUTTERWAVE_WEBHOOK_HASH environment variable.");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }

  const signature = req.headers.get("verif-hash") || "";
  if (!signature || !safeCompare(signature, secretHash)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  try {
    const payload = (await req.json()) as {
      event?: string;
      data?: {
        id?: number | string;
        tx_ref?: string;
        status?: string;
      };
    };

    const eventType = payload.event || "";
    const txData = payload.data;

    if (eventType !== "charge.completed" || !txData?.id || !txData?.tx_ref) {
      return NextResponse.json({ received: true });
    }

    if (txData.status !== "successful") {
      return NextResponse.json({ received: true });
    }

    // Extract orderId from tx_ref format `${orderId}_${timestamp}` or exact UUID
    const orderIdMatch = txData.tx_ref.match(/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
    if (!orderIdMatch) {
      return NextResponse.json({ error: "Unrecognized tx_ref format" }, { status: 400 });
    }

    const orderId = orderIdMatch[1];
    const result = await verifyAndSettleOrderPayment({
      transactionId: txData.id,
      orderId,
      enforceUserOwnership: false,
    });

    if (!result.ok && result.status >= 500) {
      return NextResponse.json({ error: result.message }, { status: result.status });
    }

    return NextResponse.json({ received: true, settled: result.ok });
  } catch (error) {
    console.error("Flutterwave webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
