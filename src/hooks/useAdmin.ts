import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { claimAdmin } from "@/lib/api/auth.functions";
import {
  adminListCampaigns,
  adminListDonations,
  adminListFaqs,
  adminListMessages,
  adminListOrders,
  adminListProfiles,
  adminListTemplates,
  adminListTestimonials,
} from "@/lib/api/admin.functions";
import { useAuth } from "@/hooks/useAuth";

export function useIsAdmin() {
  const { user, loading } = useAuth();
  return { isAdmin: user?.isAdmin ?? false, loading };
}

export function useClaimAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => claimAdmin(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session"] }),
  });
}

/* ---------------- Reads ---------------- */

export function useAdminCampaigns() {
  return useQuery({ queryKey: ["admin", "campaigns"], queryFn: () => adminListCampaigns() });
}

export function useAdminDonations() {
  return useQuery({ queryKey: ["admin", "donations"], queryFn: () => adminListDonations() });
}

export function useAdminOrders() {
  return useQuery({ queryKey: ["admin", "orders"], queryFn: () => adminListOrders() });
}

export function useAdminTemplates() {
  return useQuery({ queryKey: ["admin", "templates"], queryFn: () => adminListTemplates() });
}

export function useAdminProfiles() {
  return useQuery({ queryKey: ["admin", "profiles"], queryFn: () => adminListProfiles() });
}

export function useAdminMessages() {
  return useQuery({ queryKey: ["admin", "messages"], queryFn: () => adminListMessages() });
}

export function useAdminTestimonials() {
  return useQuery({ queryKey: ["admin", "testimonials"], queryFn: () => adminListTestimonials() });
}

export function useAdminFaqs() {
  return useQuery({ queryKey: ["admin", "faqs"], queryFn: () => adminListFaqs() });
}

/* ---------------- Mutations ---------------- */

/** Public query keys that must refresh when admin content changes. */
const PUBLIC_KEYS: Record<string, string[][]> = {
  campaigns: [["campaigns"], ["campaign"], ["impact-stats"]],
  templates: [["tshirt_templates"], ["tshirt_inventory"]],
  testimonials: [["testimonials"]],
  faqs: [["faqs"]],
  donations: [["impact-stats"], ["my-donations"]],
  orders: [["my-orders"]],
};

export function useInvalidateAdmin() {
  const qc = useQueryClient();
  return async (key?: string) => {
    await qc.invalidateQueries({ queryKey: key ? ["admin", key] : ["admin"] });
    const publicKeys = key ? (PUBLIC_KEYS[key] ?? []) : Object.values(PUBLIC_KEYS).flat();
    await Promise.all(
      publicKeys.map((queryKey) => qc.invalidateQueries({ queryKey, refetchType: "all" })),
    );
  };
}
