// Server functions anyone can call: public reads, donating, ordering and the
// contact form. Signed-in callers are attached to what they create.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { currentUser } from "@/server/auth.server";
import { db, pgCode } from "@/server/db.server";
import {
  DONATION_FREQUENCIES,
  TSHIRT_SIZE_VALUES,
  type Campaign,
  type Faq,
  type Testimonial,
  type TshirtInventory,
  type TshirtTemplate,
} from "@/lib/db-types";
import { PAYMENT_METHODS } from "@/lib/format";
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
  donor_phone: z.string().trim().max(40).nullable(),
  payment_method: z
    .string()
    .refine((id) => PAYMENT_METHODS.some((m) => m.id === id), "Choose a payment method"),
};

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
    const user = await currentUser();
    const sql = db();
    await sql`
      insert into donations
        (reference, user_id, donor_name, donor_email, donor_phone, amount, frequency,
         anonymous, campaign_id, payment_method, status)
      values
        (${data.reference}, ${user?.id ?? null}, ${data.donor_name}, ${data.donor_email},
         ${data.donor_phone}, ${data.amount}, ${data.frequency}, ${data.anonymous},
         ${data.campaign_id}, ${data.payment_method}, 'completed')`;
    return { reference: data.reference };
  });

const orderInput = z.object({
  ...donor,
  template_id: z.string().uuid(),
  size: z.enum(TSHIRT_SIZE_VALUES),
});

/** Records the qualifying donation and its t-shirt order together, or neither. */
export const createTshirtOrder = createServerFn({ method: "POST" })
  .validator(validate(orderInput))
  .handler(async ({ data }) => {
    const user = await currentUser();
    const sql = db();
    const templates = await sql`
      select min_donation_amount from tshirt_templates
      where id = ${data.template_id} and active`;
    const template = templates[0] as { min_donation_amount: number } | undefined;
    if (!template) throw new Error("That t-shirt design is no longer available.");

    const donationId = crypto.randomUUID();
    const userId = user?.id ?? null;
    try {
      await sql.transaction([
        sql`
          insert into donations
            (id, reference, user_id, donor_name, donor_email, donor_phone, amount,
             payment_method, status)
          values
            (${donationId}, ${data.reference}, ${userId}, ${data.donor_name},
             ${data.donor_email}, ${data.donor_phone}, ${template.min_donation_amount},
             ${data.payment_method}, 'completed')`,
        sql`
          insert into tshirt_orders (donation_id, user_id, template_id, size)
          values (${donationId}, ${userId}, ${data.template_id}, ${data.size})`,
      ]);
    } catch (error) {
      if (pgCode(error) === "23505") throw new Error("This order was already submitted.");
      throw error;
    }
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
    const sql = db();
    await sql`
      insert into contact_messages (name, email, message)
      values (${data.name}, ${data.email}, ${data.message})`;
    return { ok: true };
  });
