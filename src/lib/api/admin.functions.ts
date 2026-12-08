// Server functions for the admin area. Each one checks the session for the
// admin role before touching the database.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "@/server/auth.server";
import { db, pgCode } from "@/server/db.server";
import {
  CAMPAIGN_STATUSES,
  DONATION_STATUSES,
  ORDER_STATUSES,
  TSHIRT_SIZE_VALUES,
  type AdminOrder,
  type AppRole,
  type Campaign,
  type ContactMessage,
  type DonationWithCampaign,
  type Faq,
  type Profile,
  type ProfileWithRoles,
  type TemplateWithInventory,
  type Testimonial,
} from "@/lib/db-types";
import { PublicError } from "@/lib/errors";
import { validate } from "./validate";

const id = z.object({ id: z.string().uuid() });

/* ---------------- Reads ---------------- */

export const adminListCampaigns = createServerFn({ method: "GET" }).handler(
  async (): Promise<Campaign[]> => {
    await requireAdmin();
    const sql = db();
    return (await sql`select * from campaigns order by created_at desc`) as Campaign[];
  },
);

export const adminListDonations = createServerFn({ method: "GET" }).handler(
  async (): Promise<DonationWithCampaign[]> => {
    await requireAdmin();
    const sql = db();
    const rows = await sql`
      select d.*,
        case when c.id is null then null
             else json_build_object('title', c.title, 'slug', c.slug) end as campaigns
      from donations d
      left join campaigns c on c.id = d.campaign_id
      order by d.created_at desc`;
    return rows as DonationWithCampaign[];
  },
);

export const adminListOrders = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminOrder[]> => {
    await requireAdmin();
    const sql = db();
    const rows = await sql`
      select o.*,
        json_build_object('name', t.name, 'image_key', t.image_key) as tshirt_templates,
        json_build_object('reference', d.reference, 'donor_name', d.donor_name,
                          'donor_email', d.donor_email, 'donor_phone', d.donor_phone) as donations
      from tshirt_orders o
      join tshirt_templates t on t.id = o.template_id
      join donations d on d.id = o.donation_id
      order by o.created_at desc`;
    return rows as AdminOrder[];
  },
);

export const adminListTemplates = createServerFn({ method: "GET" }).handler(
  async (): Promise<TemplateWithInventory[]> => {
    await requireAdmin();
    const sql = db();
    const rows = await sql`
      select t.*,
        coalesce(
          (select json_agg(i) from tshirt_inventory i where i.template_id = t.id), '[]'::json
        ) as tshirt_inventory
      from tshirt_templates t
      order by t.created_at`;
    return rows as TemplateWithInventory[];
  },
);

export const adminListProfiles = createServerFn({ method: "GET" }).handler(
  async (): Promise<ProfileWithRoles[]> => {
    await requireAdmin();
    const sql = db();
    const rows = await sql`
      select p.*,
        coalesce(
          (select json_agg(r.role) from user_roles r where r.user_id = p.id), '[]'::json
        ) as roles
      from profiles p
      order by p.created_at desc`;
    return rows as (Profile & { roles: AppRole[] })[];
  },
);

export const adminListMessages = createServerFn({ method: "GET" }).handler(
  async (): Promise<ContactMessage[]> => {
    await requireAdmin();
    const sql = db();
    return (await sql`
      select * from contact_messages order by created_at desc`) as ContactMessage[];
  },
);

export const adminListTestimonials = createServerFn({ method: "GET" }).handler(
  async (): Promise<Testimonial[]> => {
    await requireAdmin();
    const sql = db();
    return (await sql`select * from testimonials order by sort_order`) as Testimonial[];
  },
);

export const adminListFaqs = createServerFn({ method: "GET" }).handler(async (): Promise<Faq[]> => {
  await requireAdmin();
  const sql = db();
  return (await sql`select * from faqs order by sort_order`) as Faq[];
});

/* ---------------- Campaigns ---------------- */

const campaignInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Add a title").max(200),
  slug: z
    .string()
    .trim()
    .min(1, "Add a slug")
    .max(200)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens"),
  summary: z.string().max(500),
  description: z.string().max(10_000),
  category: z.string().trim().min(1).max(60),
  image_key: z.string().trim().min(1).max(60),
  goal_amount: z.number().min(0).max(1_000_000_000_000),
  status: z.enum(CAMPAIGN_STATUSES),
  featured: z.boolean(),
});

export const adminSaveCampaign = createServerFn({ method: "POST" })
  .validator(validate(campaignInput))
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    try {
      if (data.id) {
        await sql`
          update campaigns set
            title = ${data.title}, slug = ${data.slug}, summary = ${data.summary},
            description = ${data.description}, category = ${data.category},
            image_key = ${data.image_key}, goal_amount = ${data.goal_amount},
            status = ${data.status}, featured = ${data.featured}
          where id = ${data.id}`;
      } else {
        await sql`
          insert into campaigns
            (title, slug, summary, description, category, image_key, goal_amount, status, featured)
          values
            (${data.title}, ${data.slug}, ${data.summary}, ${data.description}, ${data.category},
             ${data.image_key}, ${data.goal_amount}, ${data.status}, ${data.featured})`;
      }
    } catch (error) {
      if (pgCode(error) === "23505") {
        throw new PublicError("Another campaign already uses that slug.");
      }
      throw error;
    }
    return { ok: true };
  });

export const adminDeleteCampaign = createServerFn({ method: "POST" })
  .validator(validate(id))
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    await sql`delete from campaigns where id = ${data.id}`;
    return { ok: true };
  });

/* ---------------- T-shirts ---------------- */

const templateInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Add a design name").max(120),
  description: z.string().max(2000),
  image_key: z.string().trim().min(1).max(60),
  min_donation_amount: z.number().min(0).max(1_000_000_000),
});

export const adminSaveTemplate = createServerFn({ method: "POST" })
  .validator(validate(templateInput))
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    if (data.id) {
      await sql`
        update tshirt_templates set
          name = ${data.name}, description = ${data.description},
          image_key = ${data.image_key}, min_donation_amount = ${data.min_donation_amount}
        where id = ${data.id}`;
    } else {
      await sql`
        insert into tshirt_templates (name, description, image_key, min_donation_amount)
        values (${data.name}, ${data.description}, ${data.image_key}, ${data.min_donation_amount})`;
    }
    return { ok: true };
  });

export const adminSetTemplateActive = createServerFn({ method: "POST" })
  .validator(validate(id.extend({ active: z.boolean() })))
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    await sql`update tshirt_templates set active = ${data.active} where id = ${data.id}`;
    return { ok: true };
  });

export const adminSetStock = createServerFn({ method: "POST" })
  .validator(
    validate(
      z.object({
        templateId: z.string().uuid(),
        size: z.enum(TSHIRT_SIZE_VALUES),
        quantity: z.number().int().min(0).max(1_000_000),
      }),
    ),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    await sql`
      insert into tshirt_inventory (template_id, size, quantity_available)
      values (${data.templateId}, ${data.size}, ${data.quantity})
      on conflict (template_id, size)
      do update set quantity_available = excluded.quantity_available`;
    return { ok: true };
  });

/* ---------------- Donations & orders ---------------- */

export const adminSetDonationStatus = createServerFn({ method: "POST" })
  .validator(validate(id.extend({ status: z.enum(DONATION_STATUSES) })))
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    // One statement: change the status and, when the donation becomes (or
    // stops being) completed, add it to (or take it off) its campaign's totals.
    await sql`
      with old as (
        select status, amount, campaign_id from donations where id = ${data.id} for update
      ),
      changed as (
        update donations set status = ${data.status} where id = ${data.id}
      )
      update campaigns c set
        raised_amount = greatest(0, c.raised_amount +
          case when ${data.status} = 'completed' then old.amount else -old.amount end),
        donor_count = greatest(0, c.donor_count +
          case when ${data.status} = 'completed' then 1 else -1 end)
      from old
      where c.id = old.campaign_id
        and (old.status = 'completed') <> (${data.status} = 'completed')`;
    return { ok: true };
  });

export const adminSetOrderStatus = createServerFn({ method: "POST" })
  .validator(validate(id.extend({ status: z.enum(ORDER_STATUSES) })))
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    await sql`update tshirt_orders set status = ${data.status} where id = ${data.id}`;
    return { ok: true };
  });

/* ---------------- Messages ---------------- */

export const adminDeleteMessage = createServerFn({ method: "POST" })
  .validator(validate(id))
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    await sql`delete from contact_messages where id = ${data.id}`;
    return { ok: true };
  });

/* ---------------- Site content ---------------- */

export const adminAddTestimonial = createServerFn({ method: "POST" })
  .validator(
    validate(
      z.object({
        name: z.string().trim().min(1).max(120),
        role: z.string().trim().max(120),
        story: z.string().trim().min(1).max(5000),
        sort_order: z.number().int().min(0),
      }),
    ),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    await sql`
      insert into testimonials (name, role, story, sort_order)
      values (${data.name}, ${data.role}, ${data.story}, ${data.sort_order})`;
    return { ok: true };
  });

export const adminSetTestimonialPublished = createServerFn({ method: "POST" })
  .validator(validate(id.extend({ published: z.boolean() })))
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    await sql`update testimonials set published = ${data.published} where id = ${data.id}`;
    return { ok: true };
  });

export const adminDeleteTestimonial = createServerFn({ method: "POST" })
  .validator(validate(id))
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    await sql`delete from testimonials where id = ${data.id}`;
    return { ok: true };
  });

export const adminAddFaq = createServerFn({ method: "POST" })
  .validator(
    validate(
      z.object({
        question: z.string().trim().min(1).max(500),
        answer: z.string().trim().min(1).max(5000),
        sort_order: z.number().int().min(0),
      }),
    ),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    await sql`
      insert into faqs (question, answer, sort_order)
      values (${data.question}, ${data.answer}, ${data.sort_order})`;
    return { ok: true };
  });

export const adminDeleteFaq = createServerFn({ method: "POST" })
  .validator(validate(id))
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    await sql`delete from faqs where id = ${data.id}`;
    return { ok: true };
  });

/* ---------------- Users ---------------- */

export const adminGrantAdmin = createServerFn({ method: "POST" })
  .validator(validate(z.object({ userId: z.string().uuid() })))
  .handler(async ({ data }) => {
    await requireAdmin();
    const sql = db();
    await sql`
      insert into user_roles (user_id, role) values (${data.userId}, 'admin')
      on conflict do nothing`;
    return { ok: true };
  });

export const adminRevokeAdmin = createServerFn({ method: "POST" })
  .validator(validate(z.object({ userId: z.string().uuid() })))
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    // Admins cannot remove their own access, so the site always keeps one.
    if (admin.id === data.userId) throw new PublicError("You cannot revoke your own admin access.");
    const sql = db();
    await sql`delete from user_roles where user_id = ${data.userId} and role = 'admin'`;
    return { ok: true };
  });
