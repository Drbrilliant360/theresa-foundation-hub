// Server functions for the signed-in donor. Every query is scoped to the
// session's user id, never to an id sent by the browser.
import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/server/auth.server";
import { db } from "@/server/db.server";
import type {
  DonationWithCampaign,
  Notification,
  OrderWithTemplate,
  Profile,
} from "@/lib/db-types";

export const listMyDonations = createServerFn({ method: "GET" }).handler(
  async (): Promise<DonationWithCampaign[]> => {
    const user = await requireUser();
    const sql = db();
    const rows = await sql`
      select d.*,
        case when c.id is null then null
             else json_build_object('title', c.title, 'slug', c.slug) end as campaigns
      from donations d
      left join campaigns c on c.id = d.campaign_id
      where d.user_id = ${user.id}
      order by d.created_at desc`;
    return rows as DonationWithCampaign[];
  },
);

export const listMyOrders = createServerFn({ method: "GET" }).handler(
  async (): Promise<OrderWithTemplate[]> => {
    const user = await requireUser();
    const sql = db();
    const rows = await sql`
      select o.*,
        json_build_object('name', t.name, 'image_key', t.image_key) as tshirt_templates
      from tshirt_orders o
      join tshirt_templates t on t.id = o.template_id
      where o.user_id = ${user.id}
      order by o.created_at desc`;
    return rows as OrderWithTemplate[];
  },
);

export const listMyNotifications = createServerFn({ method: "GET" }).handler(
  async (): Promise<Notification[]> => {
    const user = await requireUser();
    const sql = db();
    const rows = await sql`
      select * from notifications where user_id = ${user.id} order by created_at desc`;
    return rows as Notification[];
  },
);

export const getMyProfile = createServerFn({ method: "GET" }).handler(
  async (): Promise<Profile | null> => {
    const user = await requireUser();
    const sql = db();
    const rows = await sql`select * from profiles where id = ${user.id}`;
    return (rows[0] as Profile | undefined) ?? null;
  },
);
