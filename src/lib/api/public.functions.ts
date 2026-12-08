// Server functions anyone can call: public reads, donation and t-shirt
// requests, and the contact form. Signed-in callers are attached to what they
// create. The site takes no payment: a request is stored as 'pending' for the
// admin to follow up from the dashboard (the email alert is disabled for now).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
// EMAIL DISABLED: uncomment with the block in notifyAdmin() below.
// import { getRequestHeader } from "@tanstack/react-start/server";
import { currentUser } from "@/server/auth.server";
import {
  // EMAIL DISABLED: uncomment with the block in notifyAdmin() below.
  // donationRequestEmail,
  // sendAdminEmail,
  type DonationRequestEmail,
} from "@/server/email.server";
import { db, pgCode } from "@/server/db.server";
import { clientIp, rateLimit } from "@/server/rate-limit.server";
import {
  DONATION_FREQUENCIES,
  TSHIRT_SIZE_VALUES,
  type Campaign,
  type Faq,
  type Testimonial,
  type TshirtInventory,
  type TshirtTemplate,
} from "@/lib/db-types";
import { PublicError } from "@/lib/errors";
import { validate } from "./validate";

export const listCampaigns = createServerFn({ method: "GET" })
  .validator(validate(z.object({ featuredOnly: z.boolean().optional() }).optional()))
  .handler(async ({ data }): Promise<Campaign[]> => {
    const sql = db();
    const featuredOnly = data?.featuredOnly ?? false;
    const rows = await sql`
      select * from campaigns
      where status <> 'draft' and (not ${featuredOnly} or featured)
      order by featured desc, created_at`;
    return rows as Campaign[];
  });

export const getCampaign = createServerFn({ method: "GET" })
  .validator(validate(z.object({ slug: z.string().min(1).max(200) })))
  .handler(async ({ data }): Promise<Campaign | null> => {
    const sql = db();
    const rows = await sql`
      select * from campaigns where slug = ${data.slug} and status <> 'draft'`;
    return (rows[0] as Campaign | undefined) ?? null;
  });

export const listTemplates = createServerFn({ method: "GET" }).handler(
  async (): Promise<TshirtTemplate[]> => {
    const sql = db();
    const rows = await sql`
      select * from tshirt_templates where active order by min_donation_amount`;
    return rows as TshirtTemplate[];
  },
);

export const listInventory = createServerFn({ method: "GET" })
  .validator(validate(z.object({ templateId: z.string().uuid() })))
  .handler(async ({ data }): Promise<TshirtInventory[]> => {
    const sql = db();
    const rows = await sql`
      select * from tshirt_inventory where template_id = ${data.templateId}`;
    return rows as TshirtInventory[];
  });

export const listTestimonials = createServerFn({ method: "GET" }).handler(
  async (): Promise<Testimonial[]> => {
    const sql = db();
    const rows = await sql`select * from testimonials where published order by sort_order`;
    return rows as Testimonial[];
  },
);

export const listFaqs = createServerFn({ method: "GET" }).handler(async (): Promise<Faq[]> => {
  const sql = db();
  const rows = await sql`select * from faqs order by sort_order`;
  return rows as Faq[];
});

export const getImpactStats = createServerFn({ method: "GET" }).handler(async () => {
  const sql = db();
  const rows = await sql`
    select coalesce(sum(raised_amount), 0) as raised,
           coalesce(sum(donor_count), 0) as donors,
           count(*) as campaigns
    from campaigns where status <> 'draft'`;
  const totals = rows[0] as { raised: number; donors: number; campaigns: number };
  return {
    raised: totals.raised,
    donors: totals.donors,
    campaigns: totals.campaigns,
    volunteers: 240,
    beneficiaries: Math.round(totals.raised / 25000),
  };
});

const donor = {
  reference: z.string().regex(/^TF(-TS)?-[A-Z0-9]{4}-[A-Z0-9]{4}$/, "Invalid reference"),
  donor_name: z.string().trim().min(1, "Enter your name").max(120),
  donor_email: z.string().trim().email("Enter a valid email address").max(254),
  donor_phone: z
    .string()
    .trim()
    .max(40)
    .regex(/^\+?[\d\s().-]{7,}$/, "Enter a phone number we can reach you on"),
};

/**
 * Emails the admin about a new request.
 *
 * EMAIL DISABLED FOR NOW. Requests are still saved and shown in the admin
 * dashboard; only the email is switched off, because Resend will not deliver
 * to other people until the foundation has its own verified domain.
 *
 * To switch it back on once the domain is verified in Resend:
 *   1. Set EMAIL_FROM (an address on that domain), RESEND_API_KEY and
 *      ADMIN_NOTIFY_EMAIL in the environment (see .env.example).
 *   2. Uncomment the block below and the three imports at the top of this file.
 *   3. Run `npm run email:test` to confirm delivery.
 */
async function notifyAdmin(request: DonationRequestEmail): Promise<void> {
  void request;
  // try {
  //   const siteUrl = process.env["SITE_URL"] || getRequestHeader("origin");
  //   const message = donationRequestEmail({ ...request, siteUrl });
  //   // The request is already saved, so a failed email is logged, not shown to the donor.
  //   await sendAdminEmail({ ...message, replyTo: request.donorEmail });
  // } catch (error) {
  //   console.error("Admin notification email failed:", error);
  // }
}

const donationInput = z.object({
  ...donor,
  amount: z.number().int().min(1000).max(1_000_000_000),
  frequency: z.enum(DONATION_FREQUENCIES),
  anonymous: z.boolean(),
  campaign_id: z.string().uuid().nullable(),
});

export const createDonation = createServerFn({ method: "POST" })
  .validator(validate(donationInput))
  .handler(async ({ data }) => {
    await rateLimit("request-ip", clientIp(), 10, 60 * 60);
    const user = await currentUser();
    const sql = db();
    try {
      await sql`
        insert into donations
          (reference, user_id, donor_name, donor_email, donor_phone, amount, frequency,
           anonymous, campaign_id, status)
        values
          (${data.reference}, ${user?.id ?? null}, ${data.donor_name}, ${data.donor_email},
           ${data.donor_phone}, ${data.amount}, ${data.frequency}, ${data.anonymous},
           ${data.campaign_id}, 'pending')`;
    } catch (error) {
      if (pgCode(error) === "23505") throw new PublicError("This request was already submitted.");
      throw error;
    }
    const campaigns = data.campaign_id
      ? await sql`select title from campaigns where id = ${data.campaign_id}`
      : [];
    await notifyAdmin({
      reference: data.reference,
      donorName: data.donor_name,
      donorEmail: data.donor_email,
      donorPhone: data.donor_phone,
      amount: data.amount,
      frequency: data.frequency,
      campaignTitle: (campaigns[0] as { title: string } | undefined)?.title ?? null,
      anonymous: data.anonymous,
    });
    return { reference: data.reference };
  });

const orderInput = z.object({
  ...donor,
  template_id: z.string().uuid(),
  size: z.enum(TSHIRT_SIZE_VALUES),
  city: z.string().trim().min(1, "Enter your city").max(120),
  address: z.string().trim().min(1, "Enter a delivery address").max(300),
});

/** Records the donation request and its t-shirt order together, or neither. */
export const createTshirtOrder = createServerFn({ method: "POST" })
  .validator(validate(orderInput))
  .handler(async ({ data }) => {
    await rateLimit("request-ip", clientIp(), 10, 60 * 60);
    const user = await currentUser();
    const sql = db();
    const templates = await sql`
      select name, min_donation_amount from tshirt_templates
      where id = ${data.template_id} and active`;
    const template = templates[0] as { name: string; min_donation_amount: number } | undefined;
    if (!template) throw new PublicError("That t-shirt design is no longer available.");

    // A size with no stock row is unlimited; a row at zero is sold out.
    const stock = await sql`
      select quantity_available from tshirt_inventory
      where template_id = ${data.template_id} and size = ${data.size}`;
    const available = (stock[0] as { quantity_available: number } | undefined)?.quantity_available;
    if (available !== undefined && available <= 0) {
      throw new PublicError("That size has just sold out. Please choose another size.");
    }

    const donationId = crypto.randomUUID();
    const userId = user?.id ?? null;
    try {
      await sql.transaction([
        sql`
          insert into donations
            (id, reference, user_id, donor_name, donor_email, donor_phone, amount, status)
          values
            (${donationId}, ${data.reference}, ${userId}, ${data.donor_name},
             ${data.donor_email}, ${data.donor_phone}, ${template.min_donation_amount},
             'pending')`,
        sql`
          insert into tshirt_orders
            (donation_id, user_id, template_id, size, delivery_city, delivery_address)
          values
            (${donationId}, ${userId}, ${data.template_id}, ${data.size}, ${data.city},
             ${data.address})`,
        // Reserve one shirt so the size shows as sold out when stock runs down.
        sql`
          update tshirt_inventory set quantity_available = quantity_available - 1
          where template_id = ${data.template_id} and size = ${data.size}
            and quantity_available > 0`,
      ]);
    } catch (error) {
      if (pgCode(error) === "23505") throw new PublicError("This request was already submitted.");
      throw error;
    }
    await notifyAdmin({
      reference: data.reference,
      donorName: data.donor_name,
      donorEmail: data.donor_email,
      donorPhone: data.donor_phone,
      amount: template.min_donation_amount,
      frequency: "one_time",
      campaignTitle: null,
      anonymous: false,
      tshirt: { name: template.name, size: data.size, city: data.city, address: data.address },
    });
    return { reference: data.reference };
  });

const contactInput = z.object({
  name: z.string().trim().min(1, "Enter your name").max(120),
  email: z.string().trim().email("Enter a valid email address").max(254),
  message: z.string().trim().min(1, "Enter a message").max(5000),
});

export const sendContactMessage = createServerFn({ method: "POST" })
  .validator(validate(contactInput))
  .handler(async ({ data }) => {
    await rateLimit("contact-ip", clientIp(), 5, 60 * 60);
    const sql = db();
    await sql`
      insert into contact_messages (name, email, message)
      values (${data.name}, ${data.email}, ${data.message})`;
    return { ok: true };
  });
