interface SendEmailPayload {
  to: string;
  subject: string;
  html: string;
}

export function escapeHtml(input: string | null | undefined): string {
  if (!input) return "";
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://pr3ssctrl.com").replace(/\/+$/, "");
}

export async function sendEmail({ to, subject, html }: SendEmailPayload): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.EMAIL_FROM || "noreply@pr3ssctrl.com";
  const senderName = process.env.EMAIL_FROM_NAME || "PR3SSCTRL";

  if (!apiKey) {
    console.info(`[email:dev] To=${to} | Subject="${subject}"`);
    return false;
  }

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.error(`sendEmail (Brevo) returned HTTP ${res.status}`);
    }
    return res.ok;
  } catch (err) {
    console.error("sendEmail (Brevo) error:", err);
    return false;
  }
}
