export function formatTZS(amount: number | string | null | undefined): string {
  const value = Number(amount ?? 0);
  return `TZS ${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export function formatCompact(amount: number | string | null | undefined): string {
  const value = Number(amount ?? 0);
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return `${value}`;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function progressPercent(raised: number | string, goal: number | string): number {
  const g = Number(goal ?? 0);
  if (!g) return 0;
  return Math.min(100, Math.round((Number(raised ?? 0) / g) * 100));
}

/** "3 days left", "1 day left", "Ends today" or "Ended" for a campaign end date. */
export function daysLeftLabel(endDate: string | null | undefined): string | null {
  if (!endDate) return null;
  const diff = new Date(endDate).getTime() - Date.now();
  if (diff < -86_400_000) return "Ended";
  const days = Math.max(0, Math.ceil(diff / 86_400_000));
  if (days === 0) return "Ends today";
  return `${days} ${days === 1 ? "day" : "days"} left`;
}

/**
 * Client-generated donation reference. Guests cannot read rows back after
 * inserting them, so the reference is created here instead of by the database.
 */
export function makeReference(prefix = "TF"): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const code = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `${prefix}-${code.slice(0, 4)}-${code.slice(4)}`;
}

/** Rough, illustrative examples of what a gift can fund. */
export function impactFor(amount: number): string | null {
  if (!Number.isFinite(amount) || amount < 1000) return null;
  if (amount >= 500_000) return "can help fund a classroom repair or a village water point";
  if (amount >= 100_000) return "can cover a term of school fees for a secondary student";
  if (amount >= 50_000) return "can fund a mobile clinic visit for a family";
  if (amount >= 25_000) return "can supply a child with books and a uniform";
  if (amount >= 10_000) return "can provide school supplies for a child";
  return "helps keep our community programmes running";
}

export function daysRemaining(endDate: string | null | undefined): number | null {
  if (!endDate) return null;
  const diff = new Date(endDate).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86_400_000));
}

export const PAYMENT_METHODS = [
  { id: "mpesa", label: "M-Pesa", hint: "Vodacom mobile money" },
  { id: "airtel", label: "Airtel Money", hint: "Airtel mobile money" },
  { id: "tigo", label: "Tigo Pesa", hint: "Mixx by Yas" },
  { id: "visa", label: "Visa", hint: "Debit or credit card" },
  { id: "mastercard", label: "Mastercard", hint: "Debit or credit card" },
] as const;

export function paymentLabel(id: string): string {
  return PAYMENT_METHODS.find((m) => m.id === id)?.label ?? id;
}

export const TSHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type TshirtSize = (typeof TSHIRT_SIZES)[number];

export const ORDER_STEPS = [
  "confirmed",
  "reserved",
  "processing",
  "ready",
  "shipped",
  "delivered",
] as const;

export const ORDER_STEP_LABELS: Record<string, string> = {
  confirmed: "Donation confirmed",
  reserved: "Reserved",
  processing: "Processing",
  ready: "Ready",
  shipped: "Shipped",
  delivered: "Delivered",
};
