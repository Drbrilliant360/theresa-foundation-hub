// Row shapes returned by the server functions in src/lib/api. They mirror the
// tables in db/migrations; numeric columns arrive as numbers and timestamps as
// ISO strings (see src/server/db.server.ts).

export const CAMPAIGN_STATUSES = ["draft", "active", "paused", "completed"] as const;
export const DONATION_STATUSES = ["pending", "completed", "failed", "refunded"] as const;
export const DONATION_FREQUENCIES = ["one_time", "monthly"] as const;
export const TSHIRT_SIZE_VALUES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export const ORDER_STATUSES = [
  "confirmed",
  "reserved",
  "processing",
  "ready",
  "shipped",
  "delivered",
] as const;

export type AppRole = "donor" | "admin";
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];
export type DonationStatus = (typeof DONATION_STATUSES)[number];
export type DonationFrequency = (typeof DONATION_FREQUENCIES)[number];
export type TshirtSizeValue = (typeof TSHIRT_SIZE_VALUES)[number];
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type Campaign = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  image_key: string;
  goal_amount: number;
  raised_amount: number;
  donor_count: number;
  start_date: string;
  end_date: string | null;
  status: CampaignStatus;
  featured: boolean;
  created_at: string;
  updated_at: string;
};

export type TshirtTemplate = {
  id: string;
  name: string;
  description: string;
  image_key: string;
  min_donation_amount: number;
  active: boolean;
  created_at: string;
};

export type TshirtInventory = {
  id: string;
  template_id: string;
  size: TshirtSizeValue;
  quantity_available: number;
};

export type Donation = {
  id: string;
  reference: string;
  user_id: string | null;
  donor_name: string;
  donor_email: string;
  donor_phone: string | null;
  country: string;
  amount: number;
  frequency: DonationFrequency;
  campaign_id: string | null;
  /** Unused since the site stopped taking payments; kept for older rows. */
  payment_method: string | null;
  status: DonationStatus;
  anonymous: boolean;
  created_at: string;
};

export type TshirtOrder = {
  id: string;
  donation_id: string;
  user_id: string | null;
  template_id: string;
  size: TshirtSizeValue;
  quantity: number;
  delivery_city: string | null;
  delivery_address: string | null;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  title: string;
  body: string;
  category: string;
  read: boolean;
  created_at: string;
};

export type Testimonial = {
  id: string;
  name: string;
  role: string;
  amount: number | null;
  story: string;
  published: boolean;
  sort_order: number;
};

export type Faq = { id: string; question: string; answer: string; sort_order: number };

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
};

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  country: string | null;
  address: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

// Joined shapes, named after the related table as the UI already expects.
export type DonationWithCampaign = Donation & {
  campaigns: { title: string; slug: string } | null;
};
export type OrderWithTemplate = TshirtOrder & {
  tshirt_templates: { name: string; image_key: string } | null;
};
export type AdminOrder = OrderWithTemplate & {
  donations: {
    reference: string;
    donor_name: string;
    donor_email: string;
    donor_phone: string | null;
  } | null;
};
export type TemplateWithInventory = TshirtTemplate & { tshirt_inventory: TshirtInventory[] };
export type ProfileWithRoles = Profile & { roles: AppRole[] };
