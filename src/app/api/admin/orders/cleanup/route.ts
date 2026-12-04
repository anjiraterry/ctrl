import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, isAdminEmail } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";

function isAuthorizedCron(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization") || "";
  if (!cronSecret || !authHeader.startsWith("Bearer ")) return false;
  const provided = authHeader.slice(7);
  const bufA = Buffer.from(provided);
  const bufB = Buffer.from(cronSecret);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function handleCleanup(req: NextRequest) {
  const isCron = isAuthorizedCron(req);

  if (!isCron) {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAdminEmail(authUser.email)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const urlHours = new URL(req.url).searchParams.get("hours");
    const rawHours = Number(body.hours ?? urlHours ?? 48);
    const hours = Number.isFinite(rawHours) && rawHours >= 1 ? Math.floor(rawHours) : 48;

    const supabase = getSupabase();
    const { data, error } = await supabase.rpc("expire_stale_pending_orders", {
      p_hours: hours,
    });

    if (error) {
      console.error("expire_stale_pending_orders error:", error);
      return NextResponse.json({ error: "Failed to expire stale orders" }, { status: 500 });
    }

    return NextResponse.json({
      expiredCount: typeof data === "number" ? data : 0,
      cutoffHours: hours,
    });
  } catch (err) {
    console.error("Cleanup stale orders error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return handleCleanup(req);
}

export async function POST(req: NextRequest) {
  return handleCleanup(req);
}
