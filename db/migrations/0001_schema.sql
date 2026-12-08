-- Theresa Foundation schema for Neon (plain Postgres).
-- Ported from the Supabase migrations. Row-level security, grants and the
-- auth.users trigger are gone: the app connects with one server-side role and
-- enforces access in src/server/*.
-- ENUMS
CREATE TYPE public.app_role AS ENUM ('donor','admin');
CREATE TYPE public.campaign_status AS ENUM ('draft','active','paused','completed');
CREATE TYPE public.donation_status AS ENUM ('pending','completed','failed','refunded');
CREATE TYPE public.donation_frequency AS ENUM ('one_time','monthly');
CREATE TYPE public.tshirt_size AS ENUM ('XS','S','M','L','XL','XXL');
CREATE TYPE public.order_status AS ENUM ('confirmed','reserved','processing','ready','shipped','delivered');

-- UPDATED AT HELPER
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- USERS & SESSIONS (replaces Supabase Auth)
CREATE TABLE public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_key ON public.users (lower(email));

CREATE TABLE public.sessions (
  -- SHA-256 of the cookie token, so a database leak does not expose live sessions.
  token_hash TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX sessions_user_id_idx ON public.sessions (user_id);

-- PROFILES
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT,
  country TEXT DEFAULT 'Tanzania',
  address TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ROLES
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'donor',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);



-- CAMPAIGNS
CREATE TABLE public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'General',
  image_key TEXT NOT NULL DEFAULT 'education',
  goal_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  raised_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  donor_count INTEGER NOT NULL DEFAULT 0,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE,
  status public.campaign_status NOT NULL DEFAULT 'active',
  featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER campaigns_updated_at BEFORE UPDATE ON public.campaigns FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- TSHIRT TEMPLATES
CREATE TABLE public.tshirt_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_key TEXT NOT NULL DEFAULT 'tshirt-hope',
  min_donation_amount NUMERIC(14,2) NOT NULL DEFAULT 25000,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.tshirt_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID NOT NULL REFERENCES public.tshirt_templates(id) ON DELETE CASCADE,
  size public.tshirt_size NOT NULL,
  quantity_available INTEGER NOT NULL DEFAULT 0,
  UNIQUE (template_id, size)
);

-- DONATIONS
CREATE SEQUENCE public.donation_ref_seq START 8900;
CREATE TABLE public.donations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE DEFAULT ('TF-' || nextval('public.donation_ref_seq')::text),
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  donor_name TEXT NOT NULL,
  donor_email TEXT NOT NULL,
  donor_phone TEXT,
  country TEXT NOT NULL DEFAULT 'Tanzania',
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  frequency public.donation_frequency NOT NULL DEFAULT 'one_time',
  campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
  payment_method TEXT NOT NULL DEFAULT 'mpesa',
  status public.donation_status NOT NULL DEFAULT 'pending',
  anonymous BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- TSHIRT ORDERS
CREATE TABLE public.tshirt_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id UUID NOT NULL REFERENCES public.donations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  template_id UUID NOT NULL REFERENCES public.tshirt_templates(id),
  size public.tshirt_size NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  status public.order_status NOT NULL DEFAULT 'confirmed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER tshirt_orders_updated_at BEFORE UPDATE ON public.tshirt_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- NOTIFICATIONS
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'general',
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- TESTIMONIALS
CREATE TABLE public.testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Donor',
  amount NUMERIC(14,2),
  story TEXT NOT NULL,
  published BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- FAQS
CREATE TABLE public.faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- CONTACT MESSAGES
CREATE TABLE public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- INDEXES for the lookups the app performs
CREATE INDEX donations_user_id_idx ON public.donations (user_id);
CREATE INDEX donations_created_at_idx ON public.donations (created_at DESC);
CREATE INDEX tshirt_orders_user_id_idx ON public.tshirt_orders (user_id);
CREATE INDEX notifications_user_id_idx ON public.notifications (user_id);
