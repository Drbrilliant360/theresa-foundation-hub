import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Loader2, ShieldCheck, Truck } from "lucide-react";
import { SiteLayout, PageHeader } from "@/components/site/SiteLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PaymentMethodPicker } from "@/components/site/PaymentMethodPicker";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useInventory, useProfile, useTemplates } from "@/hooks/useData";
import { useQueryClient } from "@tanstack/react-query";
import { imageFor } from "@/lib/images";
import { formatTZS, makeReference, TSHIRT_SIZES, type TshirtSize } from "@/lib/format";

type CheckoutSearch = { design?: string | undefined };

export const Route = createFileRoute("/checkout")({
  validateSearch: (search: Record<string, unknown>): CheckoutSearch => ({
    design: typeof search["design"] === "string" ? (search["design"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Checkout — Supporter T-Shirts — Theresa Foundation" },
      {
        name: "description",
        content:
          "Demo checkout for Theresa Foundation supporter t-shirts: pick your size, add delivery details and confirm your donation.",
      },
      { property: "og:title", content: "Checkout — Supporter T-Shirts" },
      {
        property: "og:description",
        content: "Reserve your supporter t-shirt with a qualifying donation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CheckoutPage,
});

const DELIVERY_FEE = 5000;

function CheckoutPage() {
  const { design } = Route.useSearch();
  const { user } = useAuth();
  const { data: profile } = useProfile(user?.id);
  const queryClient = useQueryClient();
  const { data: templates, isLoading } = useTemplates();
  const [selectedId, setSelectedId] = useState<string | null>(design ?? null);
  const [chosenSize, setChosenSize] = useState<TshirtSize>("M");
  const [method, setMethod] = useState<string>("mpesa");
  const [processing, setProcessing] = useState(false);
  const [reference, setReference] = useState<string | null>(null);

  const list = templates ?? [];
  const selected = list.find((t) => t.id === selectedId) ?? list[0];
  const { data: inventory } = useInventory(selected?.id);
  const donation = Number(selected?.min_donation_amount ?? 0);
  const total = donation + DELIVERY_FEE;

  // Sizes with no stock row are treated as available; only an explicit 0 is sold out.
  const soldOut = (s: TshirtSize) =>
    (inventory ?? []).some((i) => i.size === s && i.quantity_available <= 0);
  // If the chosen size is sold out, fall back to the closest size still in stock.
  const chosenIndex = TSHIRT_SIZES.indexOf(chosenSize);
  const size = soldOut(chosenSize)
    ? ([...TSHIRT_SIZES]
        .filter((s) => !soldOut(s))
        .sort(
          (a, b) =>
            Math.abs(TSHIRT_SIZES.indexOf(a) - chosenIndex) -
            Math.abs(TSHIRT_SIZES.indexOf(b) - chosenIndex),
        )[0] ?? chosenSize)
    : chosenSize;
  const allSoldOut = TSHIRT_SIZES.every(soldOut);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (processing || !selected || allSoldOut) return;
    const fd = new FormData(e.currentTarget);
    const donationId = crypto.randomUUID();
    const ref = makeReference("TF-TS");
    setProcessing(true);
    try {
      await new Promise((r) => setTimeout(r, 1500));
      // Ids are generated here because guests cannot read inserted rows back.
      const { error: donationError } = await supabase.from("donations").insert({
        id: donationId,
        reference: ref,
        user_id: user?.id ?? null,
        donor_name: String(fd.get("name") ?? "").trim(),
        donor_email: String(fd.get("email") ?? "").trim(),
        donor_phone: String(fd.get("phone") ?? "").trim() || null,
        amount: donation,
        payment_method: method,
        status: "completed",
      });
      if (donationError) {
        toast.error("We couldn't place your order", { description: donationError.message });
        return;
      }
      const { error: orderError } = await supabase.from("tshirt_orders").insert({
        donation_id: donationId,
        user_id: user?.id ?? null,
        template_id: selected.id,
        size,
      });
      if (orderError) {
        toast.error("Your donation was recorded, but the t-shirt order failed", {
          description: `Please contact us with reference ${ref}.`,
          duration: 15000,
        });
        return;
      }
      void queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      void queryClient.invalidateQueries({ queryKey: ["my-donations"] });
      setReference(ref);
      window.scrollTo({ top: 0 });
    } catch {
      toast.error("Connection problem. Check your internet and try again.");
    } finally {
      setProcessing(false);
    }
  }

  if (reference) {
    return (
      <SiteLayout>
        <section className="container-page flex justify-center py-12 sm:py-20">
          <Card className="w-full max-w-lg p-6 text-center sm:p-10">
            <CheckCircle2 className="mx-auto size-14 text-secondary" />
            <h1 className="mt-4 text-2xl font-bold">Order confirmed</h1>
            <p className="mt-2 text-muted-foreground">
              Your {selected?.name} in size {size} is reserved. We'll contact you when it is ready
              for pickup or delivery.
            </p>
            <p className="mt-4 select-all rounded-lg bg-surface px-4 py-3 font-mono text-sm">
              {reference}
            </p>
            {!user && (
              <p className="mt-3 text-xs text-muted-foreground">
                Keep this reference — you ordered as a guest, so it is how we find your order.
              </p>
            )}
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              <Button asChild variant="outline">
                <Link to="/tshirts">Back to designs</Link>
              </Button>
              <Button asChild>
                {user ? (
                  <Link to="/dashboard">View my orders</Link>
                ) : (
                  <Link to="/auth" search={{ mode: "register" }}>
                    Create an account
                  </Link>
                )}
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              This is a demo checkout — no real payment was taken.
            </p>
          </Card>
        </section>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <PageHeader
        eyebrow="Checkout"
        title="Reserve your supporter t-shirt"
        description="Choose a design and size, then confirm your donation. This is a demo checkout — no real payment is processed."
      />

      <section className="container-page grid gap-6 py-10 sm:py-14 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5 sm:p-8">
          <form key={profile?.id ?? "guest"} className="space-y-8" onSubmit={submit}>
            <div className="space-y-3">
              <Label>Design</Label>
              {isLoading ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-40 rounded-xl" />
                  ))}
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-3">
                  {list.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={selected?.id === t.id}
                      onClick={() => setSelectedId(t.id)}
                      className={`overflow-hidden rounded-xl border text-left transition-colors ${
                        selected?.id === t.id
                          ? "border-primary ring-2 ring-primary/30"
                          : "border-border"
                      }`}
                    >
                      <img
                        src={imageFor(t.image_key)}
                        alt={`${t.name} supporter t-shirt`}
                        loading="lazy"
                        className="h-28 w-full object-cover"
                      />
                      <span className="block p-2 text-xs font-medium">{t.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Size</Label>
              <div className="flex flex-wrap gap-2">
                {TSHIRT_SIZES.map((s) => (
                  <Button
                    key={s}
                    type="button"
                    variant={size === s ? "default" : "outline"}
                    aria-pressed={size === s}
                    disabled={soldOut(s)}
                    title={soldOut(s) ? "Sold out" : undefined}
                    className={soldOut(s) ? "line-through" : undefined}
                    onClick={() => setChosenSize(s)}
                  >
                    {s}
                  </Button>
                ))}
              </div>
              {allSoldOut && (
                <p className="text-sm text-destructive">
                  This design is sold out in every size — please pick another design.
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input
                  id="name"
                  name="name"
                  autoComplete="name"
                  defaultValue={profile?.full_name ?? ""}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  defaultValue={profile?.email ?? user?.email ?? ""}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  defaultValue={profile?.phone ?? ""}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input id="city" name="city" defaultValue="Dar es Salaam" required />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="address">Delivery address</Label>
                <Input
                  id="address"
                  name="address"
                  autoComplete="street-address"
                  defaultValue={profile?.address ?? ""}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Payment method</Label>
              <PaymentMethodPicker value={method} onChange={setMethod} />
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={processing || !selected || allSoldOut}
              className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90"
            >
              {processing ? (
                <>
                  <Loader2 className="animate-spin" /> Processing payment…
                </>
              ) : (
                `Pay ${formatTZS(total)}`
              )}
            </Button>
          </form>
        </Card>

        <Card className="h-fit overflow-hidden p-0">
          {selected && (
            <img
              src={imageFor(selected.image_key)}
              alt={`${selected.name} supporter t-shirt`}
              loading="lazy"
              decoding="async"
              className="h-56 w-full object-cover"
            />
          )}
          <div className="space-y-4 p-5">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold">
                  {selected?.name ?? "Select a design"}
                </h2>
                <p className="text-sm text-muted-foreground">Size {size}</p>
              </div>
              <Badge variant="secondary" className="shrink-0">
                {formatTZS(donation)}+
              </Badge>
            </div>
            <div className="space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Donation</span>
                <span>{formatTZS(donation)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery</span>
                <span>{formatTZS(DELIVERY_FEE)}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-semibold">
                <span>Total</span>
                <span>{formatTZS(total)}</span>
              </div>
            </div>
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 shrink-0" /> Demo checkout — no real payment is taken.
            </p>
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Truck className="size-4 shrink-0" /> Delivery within 5–7 working days in Tanzania.
            </p>
          </div>
        </Card>
      </section>
    </SiteLayout>
  );
}
