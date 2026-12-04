import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { escapeHtml, sendEmail } from "@/lib/email";
import { checkDistributedRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = await checkDistributedRateLimit(`contact:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many messages sent. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!name || !phone || !message) {
      return NextResponse.json(
        { error: "Name, phone number, and message are required." },
        { status: 400 }
      );
    }

    if (message.length > 3000) {
      return NextResponse.json({ error: "Message is too long (max 3000 chars)." }, { status: 400 });
    }

    const adminRecipients = (process.env.ADMIN_EMAILS || process.env.EMAIL_FROM || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const authUser = await getAuthUser(req);

    if (adminRecipients.length > 0) {
      await Promise.all(
        adminRecipients.map((to) =>
          sendEmail({
            to,
            subject: `PR3SSCTRL Contact Inquiry from ${name}`,
            html: `<p><strong>Name:</strong> ${escapeHtml(name)}</p>
              <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
              ${authUser?.email ? `<p><strong>Account Email:</strong> ${escapeHtml(authUser.email)}</p>` : ""}
              <p><strong>Message:</strong></p>
              <p>${escapeHtml(message).replace(/\n/g, "<br/>")}</p>`,
          })
        )
      );
    } else {
      console.info(`[contact:dev] From=${name} (${phone}): ${message}`);
    }

    return NextResponse.json({ message: "Message sent! We'll be in touch soon." });
  } catch (error) {
    console.error("POST /api/contact error:", error);
    return NextResponse.json({ error: "Failed to send message." }, { status: 500 });
  }
}
