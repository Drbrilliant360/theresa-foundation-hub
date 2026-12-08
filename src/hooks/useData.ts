import { useQuery } from "@tanstack/react-query";
import {
  getCampaign,
  getImpactStats,
  listCampaigns,
  listFaqs,
  listInventory,
  listTemplates,
  listTestimonials,
} from "@/lib/api/public.functions";

type ImpactStats = Awaited<ReturnType<typeof getImpactStats>>;
import type { Campaign, Faq, Testimonial, TshirtTemplate } from "@/lib/db-types";
import {
  getMyProfile,
  listMyDonations,
  listMyNotifications,
  listMyOrders,
} from "@/lib/api/account.functions";

// Public pages load their data on the server (see loadPublic in
// src/lib/api/load.ts) so it is in the first HTML for search engines and link
// previews. Each hook takes that data as `initial` and then keeps it fresh.

export function useCampaigns(options?: {
  featuredOnly?: boolean;
  initial?: Campaign[] | undefined;
}) {
  const featuredOnly = options?.featuredOnly ?? false;
  return useQuery({
    queryKey: ["campaigns", featuredOnly],
    queryFn: () => listCampaigns({ data: { featuredOnly } }),
    initialData: options?.initial,
  });
}

export function useCampaign(slug: string, initial?: Campaign | null) {
  return useQuery({
    queryKey: ["campaign", slug],
    queryFn: () => getCampaign({ data: { slug } }),
    initialData: initial,
  });
}

export function useTemplates(initial?: TshirtTemplate[]) {
  return useQuery({
    queryKey: ["tshirt_templates"],
    queryFn: () => listTemplates(),
    initialData: initial,
  });
}

export function useInventory(templateId?: string) {
  return useQuery({
    queryKey: ["tshirt_inventory", templateId],
    enabled: !!templateId,
    queryFn: () => listInventory({ data: { templateId: templateId! } }),
  });
}

export function useTestimonials(initial?: Testimonial[]) {
  return useQuery({
    queryKey: ["testimonials"],
    queryFn: () => listTestimonials(),
    initialData: initial,
  });
}

export function useFaqs(initial?: Faq[]) {
  return useQuery({ queryKey: ["faqs"], queryFn: () => listFaqs(), initialData: initial });
}

export function useImpactStats(initial?: ImpactStats) {
  return useQuery({
    queryKey: ["impact-stats"],
    queryFn: () => getImpactStats(),
    initialData: initial,
  });
}

// The hooks below take the signed-in user's id only to key the cache and to
// stay idle while signed out. The server reads the user from the session.

export function useMyDonations(userId?: string) {
  return useQuery({
    queryKey: ["my-donations", userId],
    enabled: !!userId,
    queryFn: () => listMyDonations(),
  });
}

export function useMyOrders(userId?: string) {
  return useQuery({
    queryKey: ["my-orders", userId],
    enabled: !!userId,
    queryFn: () => listMyOrders(),
  });
}

export function useNotifications(userId?: string) {
  return useQuery({
    queryKey: ["notifications", userId],
    enabled: !!userId,
    queryFn: () => listMyNotifications(),
  });
}

export function useProfile(userId?: string) {
  return useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: () => getMyProfile(),
  });
}
