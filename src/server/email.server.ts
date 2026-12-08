// Server-only email: tells the foundation's admin about new donation requests
// through Resend (https://resend.com/docs). Uses relative imports only, so
// scripts/send-test-email.mjs can load this file directly with Node.

const BRAND = "Mama Thereza Karungi Foundation";
// Resend's shared sender. It only delivers to the Resend account owner; verify
// a domain in Resend and set EMAIL_FROM to send from the foundation's address.
const DEFAULT_FROM = `${BRAND} <onboarding@resend.dev>`;

export type DonationRequestEmail = {
  reference: string;
  donorName: string;
  donorEmail: string;
  donorPhone: string;
  amount: number;
  frequency: "one_time" | "monthly";
  campaignTitle: string | null;
  anonymous: boolean;
  /** Set when the request is for a supporter t-shirt. */
  tshirt?: { name: string; size: string; city: string; address: string } | undefined;
  /** Site origin, e.g. https://example.org, used for the admin panel link. */
  siteUrl?: string | undefined;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatAmount(amount: number): string {
  return `TZS ${amount.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

/** Builds the admin notification for a new donation request. */
export function donationRequestEmail(request: DonationRequestEmail) {
  const amount =
    formatAmount(request.amount) + (request.frequency === "monthly" ? " every month" : "");
  const rows: [string, string][] = [
    ["Name", request.donorName],
    ["Email", request.donorEmail],
    ["Phone", request.donorPhone],
    ["Wants to give", amount],
    ["Towards", request.campaignTitle ?? "General fund"],
  ];
  if (request.tshirt) {
    rows.push(
      ["T-shirt", `${request.tshirt.name}, size ${request.tshirt.size}`],
      ["Deliver to", `${request.tshirt.address}, ${request.tshirt.city}`],
    );
  }
  if (request.anonymous) rows.push(["Public listing", "Asked to stay anonymous"]);
  rows.push(["Reference", request.reference]);

  const kind = request.tshirt ? "t-shirt request" : "donation request";
  const subject = `New ${kind} from ${request.donorName} (${formatAmount(request.amount)})`;
  const adminUrl = request.siteUrl ? `${request.siteUrl}/admin/donations` : null;

  const text = [
    `${request.donorName} would like to donate. Please follow up with them.`,
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    adminUrl ? `Open the admin panel: ${adminUrl}` : "",
    "No payment has been taken. Mark the donation completed in the admin panel once it is received.",
  ]
    .filter((line, index, all) => line !== "" || all[index - 1] !== "")
    .join("\n");

  const cell = "padding:10px 0;border-bottom:1px solid #e6e9ef;font-size:15px;line-height:22px;";
  const tableRows = rows
    .map(
      ([label, value]) =>
        `<tr><td style="${cell}color:#5b6577;width:130px;vertical-align:top;">${escapeHtml(label)}</td>` +
        `<td style="${cell}color:#101828;font-weight:600;">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  const telHref = request.donorPhone.replace(/[^\d+]/g, "");
  const button =
    "display:inline-block;padding:12px 20px;border-radius:8px;font-size:15px;font-weight:600;text-decoration:none;";

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background:#f3f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(request.donorName)} would like to give ${escapeHtml(amount)}. Follow up to complete the donation.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f9;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;">
<tr><td style="background:#1e3a8a;padding:20px 28px;color:#ffffff;font-size:15px;font-weight:600;">${escapeHtml(BRAND)}</td></tr>
<tr><td style="padding:28px;">
<p style="margin:0 0 6px;font-size:13px;letter-spacing:0.04em;text-transform:uppercase;color:#16a34a;font-weight:700;">New ${escapeHtml(kind)}</p>
<h1 style="margin:0 0 10px;font-size:22px;line-height:28px;color:#101828;">${escapeHtml(request.donorName)} would like to donate</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:22px;color:#5b6577;">Please contact them to arrange the donation. No payment has been taken on the website.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e6e9ef;">${tableRows}</table>
<p style="margin:24px 0 0;">
<a href="mailto:${escapeHtml(request.donorEmail)}" style="${button}background:#1e3a8a;color:#ffffff;">Email ${escapeHtml(request.donorName.split(" ")[0] ?? "donor")}</a>
&nbsp;
<a href="tel:${escapeHtml(telHref)}" style="${button}background:#eef2ff;color:#1e3a8a;">Call ${escapeHtml(request.donorPhone)}</a>
</p>
${adminUrl ? `<p style="margin:20px 0 0;font-size:14px;line-height:20px;color:#5b6577;">Once the donation is received, mark it completed in the <a href="${escapeHtml(adminUrl)}" style="color:#1e3a8a;">admin panel</a>.</p>` : ""}
</td></tr>
<tr><td style="padding:16px 28px;background:#f8fafc;font-size:12px;line-height:18px;color:#7a8394;">Sent automatically by the ${escapeHtml(BRAND)} website. Replying to this email writes to the donor.</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { subject, html, text };
}

/**
 * Emails the admin. Throws when email is not configured or Resend rejects the
 * message, so callers decide whether that should fail their request.
 */
export async function sendAdminEmail(message: {
  subject: string;
  html: string;
  text: string;
  replyTo?: string | undefined;
}): Promise<{ id: string }> {
  const apiKey = process.env["RESEND_API_KEY"];
  const to = process.env["ADMIN_NOTIFY_EMAIL"];
  if (!apiKey || !to) {
    throw new Error("Email is not configured: set RESEND_API_KEY and ADMIN_NOTIFY_EMAIL.");
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env["EMAIL_FROM"] || DEFAULT_FROM,
      to: to.split(",").map((address) => address.trim()),
      subject: message.subject,
      html: message.html,
      text: message.text,
      ...(message.replyTo ? { reply_to: message.replyTo } : {}),
    }),
  });
  if (!response.ok) {
    throw new Error(`Resend rejected the email (${response.status}): ${await response.text()}`);
  }
  return (await response.json()) as { id: string };
}
