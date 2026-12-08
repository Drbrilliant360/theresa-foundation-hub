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
import {
  getMyProfile,
  listMyDonations,
  listMyNotifications,
  listMyOrders,
} from "@/lib/api/account.functions";

export function useCampaigns(options?: { featuredOnly?: boolean }) {
  const featuredOnly = options?.featuredOnly ?? false;
  return useQuery({
    queryKey: ["campaigns", featuredOnly],
    queryFn: () => listCampaigns({ data: { featuredOnly } }),
  });
}

export function useCampaign(slug: string) {
  return useQuery({
    queryKey: ["campaign", slug],
    queryFn: () => getCampaign({ data: { slug } }),
  });
}

export function useTemplates() {
  return useQuery({ queryKey: ["tshirt_templates"], queryFn: () => listTemplates() });
}

export function useInventory(templateId?: string) {
  return useQuery({
    queryKey: ["tshirt_inventory", templateId],
    enabled: !!templateId,
    queryFn: () => listInventory({ data: { templateId: templateId! } }),
  });
}

export function useTestimonials() {
  return useQuery({ queryKey: ["testimonials"], queryFn: () => listTestimonials() });
}

export function useFaqs() {
  return useQuery({ queryKey: ["faqs"], queryFn: () => listFaqs() });
}

export function useImpactStats() {
  return useQuery({ queryKey: ["impact-stats"], queryFn: () => getImpactStats() });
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
