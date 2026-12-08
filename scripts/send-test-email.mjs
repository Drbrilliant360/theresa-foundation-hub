// Sends a sample "new donation request" email to ADMIN_NOTIFY_EMAIL, to check
// the Resend setup and preview the template. Run with: npm run email:test
import { donationRequestEmail, sendAdminEmail } from "../src/server/email.server.ts";

const message = donationRequestEmail({
  reference: "TF-TEST-MAIL",
  donorName: "Amina Hassan (test)",
  donorEmail: "amina.test@example.com",
  donorPhone: "+255 712 345 678",
  amount: 50000,
  frequency: "monthly",
  campaignTitle: "Education Support Fund",
  anonymous: false,
  siteUrl: process.env.SITE_URL,
});

const { id } = await sendAdminEmail({ ...message, subject: `[TEST] ${message.subject}` });
console.log(`Sent to ${process.env.ADMIN_NOTIFY_EMAIL} (Resend id ${id})`);
