import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, HeartHandshake, Loader2 } from "lucide-react";
import { SiteLayout, PageHeader } from "@/components/site/SiteLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { PaymentMethodPicker } from "@/components/site/PaymentMethodPicker";
import { ShareButtons } from "@/components/site/ShareButtons";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useCampaigns, useProfile } from "@/hooks/useData";
import { formatTZS, impactFor, makeReference } from "@/lib/format";
import { makeChangeImage } from "@/lib/images";

type DonateSearch = { campaign?: string | undefined; amount?: number | undefined };

const PRESETS = [10000, 25000, 50000, 100000];
const MIN_AMOUNT = 1000;
const MAX_AMOUNT = 1_000_000_000;

export const Route = createFileRoute("/donate")({
  validateSearch: (search: Record<string, unknown>): DonateSearch => ({
    campaign: typeof search["campaign"] === "string" ? (search["campaign"] as string) : undefined,
    amount:
      Number.isFinite(Number(search["amount"])) && Number(search["amount"]) >= MIN_AMOUNT
        ? Math.floor(Number(search["amount"]))
        : undefined,
  }),
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Donate — Theresa Foundation" },
      {
        name: "description",
        content:
          "Make a secure donation to Theresa Foundation with M-Pesa, Airtel Money, Tigo Pesa or card and receive an instant receipt.",
      },
      { property: "og:title", content: "Donate — Theresa Foundation" },
      {
        property: "og:description",
        content: "Support education, healthcare and community projects across Tanzania.",
      },
    ],
  }),
  component: DonatePage,
});

function DonatePage() {
  const search = Route.useSearch();
  const { user } = useAuth();
  const { data: profile } = useProfile(user?.id);
  const { data: campaigns } = useCampaigns();
  // Kept as text so the field can be cleared while typing.
  const [amountText, setAmountText] = useState<string>(String(search.amount ?? 25000));
  const [campaignSlug, setCampaignSlug] = useState<string>(search.campaign ?? "");
  const [frequency, setFrequency] = useState<"one_time" | "monthly">("one_time");
  const [anonymous, setAnonymous] = useState(false);
  const [method, setMethod] = useState<string>("mpesa");
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState<{ reference: string; amount: number } | null>(null);

  // Follow the URL when arriving from another campaign's "Donate" button.
  useEffect(() => setCampaignSlug(search.campaign ?? ""), [search.campaign]);

  const amount = Number(amountText);
  const amountValid = Number.isFinite(amount) && amount >= MIN_AMOUNT && amount <= MAX_AMOUNT;
  const selected = campaigns?.find((c) => c.slug === campaignSlug);
  const impact = amountValid ? impactFor(amount) : null;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (processing) return;
    if (!amountValid) {
      toast.error(`Please enter an amount of at least ${formatTZS(MIN_AMOUNT)}.`);
      return;
    }
    const fd = new FormData(e.currentTarget);
    const reference = makeReference();
    setProcessing(true);
    try {
      await new Promise((r) => setTimeout(r, 1500));
      // No .select(): guests are not allowed to read donations back, which
      // made the whole insert fail. The reference is generated above instead.
      const { error } = await supabase.from("donations").insert({
        reference,
        user_id: user?.id ?? null,
        donor_name: String(fd.get("donor_name") ?? "").trim(),
        donor_email: String(fd.get("donor_email") ?? "").trim(),
        donor_phone: String(fd.get("donor_phone") ?? "").trim() || null,
        amount: Math.round(amount),
        frequency,
        anonymous,
        campaign_id: selected?.id ?? null,
        payment_method: method,
        status: "completed",
      });
      if (error) {
        toast.error("We couldn't record your donation", { description: error.message });
        return;
      }
      setReceipt({ reference, amount: Math.round(amount) });
      window.scrollTo({ top: 0 });
      toast.success("Thank you for your donation!");
    } catch {
      toast.error("Connection problem. Check your internet and try again.");
    } finally {
      setProcessing(false);
    }
  }

  if (receipt) {
    return (
      <SiteLayout>
        <section className="container-page flex justify-center py-12 sm:py-20">
          <Card className="w-full max-w-lg p-6 text-center sm:p-10">
            <CheckCircle2 className="mx-auto size-14 text-secondary" />
            <h1 className="mt-4 text-2xl font-bold">Donation successful</h1>
            <p className="mt-2 text-muted-foreground">
              Your {frequency === "monthly" ? "monthly " : ""}donation of{" "}
              {formatTZS(receipt.amount)}
              {selected ? ` to ${selected.title}` : ""} has been received.
            </p>
            <p className="mt-4 text-xs uppercase tracking-wide text-muted-foreground">
              Your reference
            </p>
            <p className="mt-1 select-all rounded-lg bg-surface px-4 py-3 font-mono text-sm">
              {receipt.reference}
            </p>
            <div className="mt-6 space-y-3 border-t border-border pt-6">
              <p className="text-sm font-medium">Double your impact — invite a friend to give</p>
              <div className="flex justify-center">
                <ShareButtons
                  title="Mama Thereza Karungi Foundation"
                  text={
                    selected
                      ? `I just supported "${selected.title}". Join me:`
                      : "I just donated to community projects in Tanzania. Join me:"
                  }
                  path={selected ? `/campaigns/${selected.slug}` : "/donate"}
                />
              </div>
            </div>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              <Button variant="outline" onClick={() => setReceipt(null)}>
                Make another donation
              </Button>
              <Button asChild>
                {user ? (
                  <Link to="/dashboard">View my donations</Link>
                ) : (
                  <Link to="/campaigns">Explore campaigns</Link>
                )}
              </Button>
            </div>
          </Card>
        </section>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <PageHeader
        eyebrow="Give today"
        title="Make a donation"
        description="Every contribution funds education, healthcare and community programs in Tanzania."
        background={makeChangeImage}
      />
      <section className="container-page py-10 sm:py-12">
        <Card className="mx-auto max-w-2xl p-5 sm:p-8">
          {/* Remount once the profile arrives so signed-in donors get prefilled fields. */}
          <form key={profile?.id ?? "guest"} className="space-y-6" onSubmit={submit}>
            <div className="space-y-2">
              <Label>Giving frequency</Label>
              <div
                role="radiogroup"
                aria-label="Giving frequency"
                className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
              >
                {(
                  [
                    { id: "one_time", label: "Give once" },
                    { id: "monthly", label: "Monthly" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={frequency === f.id}
                    onClick={() => setFrequency(f.id)}
                    className={`rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      frequency === f.id
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount (TZS)</Label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {PRESETS.map((p) => (
                  <Button
                    key={p}
                    type="button"
                    variant={amount === p ? "default" : "outline"}
                    aria-pressed={amount === p}
                    onClick={() => setAmountText(String(p))}
                  >
                    {formatTZS(p)}
                  </Button>
                ))}
              </div>
              <Input
                id="amount"
                type="number"
                inputMode="numeric"
                min={MIN_AMOUNT}
                max={MAX_AMOUNT}
                step={1}
                required
                placeholder="Other amount"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
                aria-describedby="amount-help"
              />
              <p
                id="amount-help"
                className="min-h-5 text-sm text-muted-foreground"
                aria-live="polite"
              >
                {impact ? (
                  <span className="flex items-start gap-2">
                    <HeartHandshake className="mt-0.5 size-4 shrink-0 text-secondary" />
                    <span>
                      <span className="font-medium text-foreground">{formatTZS(amount)}</span>{" "}
                      {frequency === "monthly" ? "a month " : ""}
                      {impact}.
                    </span>
                  </span>
                ) : (
                  `Minimum donation is ${formatTZS(MIN_AMOUNT)}.`
                )}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="donor_name">Full name</Label>
                <Input
                  id="donor_name"
                  name="donor_name"
                  autoComplete="name"
                  defaultValue={profile?.full_name ?? ""}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="donor_email">Email</Label>
                <Input
                  id="donor_email"
                  name="donor_email"
                  type="email"
                  autoComplete="email"
                  defaultValue={profile?.email ?? user?.email ?? ""}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="donor_phone">Phone (optional)</Label>
                <Input
                  id="donor_phone"
                  name="donor_phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+255…"
                  defaultValue={profile?.phone ?? ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="campaign">Campaign</Label>
                <select
                  id="campaign"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={campaignSlug}
                  onChange={(e) => setCampaignSlug(e.target.value)}
                >
                  <option value="">General fund</option>
                  {campaigns?.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="flex items-start gap-3 text-sm">
              <Checkbox
                className="mt-0.5"
                checked={anonymous}
                onCheckedChange={(v) => setAnonymous(v === true)}
              />
              <span>
                Give anonymously
                <span className="block text-xs text-muted-foreground">
                  Your name won't be shown publicly.
                </span>
              </span>
            </label>

            <div className="space-y-2">
              <Label>Payment method</Label>
              <PaymentMethodPicker value={method} onChange={setMethod} />
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={processing}
              className="h-12 w-full bg-secondary text-base text-secondary-foreground hover:bg-secondary/90"
            >
              {processing ? (
                <>
                  <Loader2 className="animate-spin" /> Processing payment…
                </>
              ) : amountValid ? (
                `Donate ${formatTZS(amount)}${frequency === "monthly" ? " / month" : ""}`
              ) : (
                "Donate"
              )}
            </Button>
          </form>
        </Card>
      </section>
    </SiteLayout>
  );
}
