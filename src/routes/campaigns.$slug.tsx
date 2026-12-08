import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { CalendarClock, ChevronLeft, Users, Target } from "lucide-react";
import { ShareButtons } from "@/components/site/ShareButtons";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { imageFor } from "@/lib/images";
import { formatTZS, progressPercent, daysLeftLabel, formatDate } from "@/lib/format";
import { useCampaign } from "@/hooks/useData";

export const Route = createFileRoute("/campaigns/$slug")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Campaign — Theresa Foundation" },
      {
        name: "description",
        content: "Campaign details, fundraising progress and donation options.",
      },
      { property: "og:title", content: "Campaign — Theresa Foundation" },
      {
        property: "og:description",
        content: "Campaign details, fundraising progress and donation options.",
      },
    ],
  }),
  component: CampaignDetail,
});

function CampaignDetail() {
  const { slug } = Route.useParams();
  const { data: campaign, isLoading } = useCampaign(slug);

  // The route head is static, so name the campaign in the tab once it loads.
  useEffect(() => {
    if (campaign?.title) document.title = `${campaign.title} — Theresa Foundation`;
  }, [campaign?.title]);

  if (isLoading) {
    return (
      <SiteLayout>
        <div className="container-page grid gap-10 py-12 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Skeleton className="h-80 w-full rounded-3xl" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-24 w-full" />
          </div>
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      </SiteLayout>
    );
  }

  if (!campaign) {
    return (
      <SiteLayout>
        <div className="container-page py-24 text-center">
          <h1 className="text-2xl font-bold">Campaign not found</h1>
          <p className="mt-2 text-muted-foreground">
            It may have ended or the link may be incorrect.
          </p>
          <Button asChild className="mt-6">
            <Link to="/campaigns">Back to campaigns</Link>
          </Button>
        </div>
      </SiteLayout>
    );
  }

  const pct = progressPercent(campaign.raised_amount, campaign.goal_amount);
  const daysLabel = daysLeftLabel(campaign.end_date);
  const remaining = Math.max(0, Number(campaign.goal_amount) - Number(campaign.raised_amount));

  return (
    <SiteLayout>
      <div className="container-page pt-6">
        <Link
          to="/campaigns"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" /> All campaigns
        </Link>
      </div>
      <div className="container-page grid gap-10 pb-12 pt-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <img
            src={imageFor(campaign.image_key)}
            alt={campaign.title}
            fetchPriority="high"
            className="h-56 w-full rounded-3xl object-cover sm:h-80"
          />
          <Badge className="mt-6 bg-accent capitalize text-accent-foreground">
            {campaign.category}
          </Badge>
          <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{campaign.title}</h1>
          <p className="mt-3 text-muted-foreground">{campaign.summary}</p>
          <div className="mt-6 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
            {campaign.description}
          </div>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Card className="flex flex-col gap-4 p-6 shadow-[var(--shadow-card)]">
            <div>
              <span className="font-display text-3xl font-bold text-secondary">
                {formatTZS(campaign.raised_amount)}
              </span>
              <p className="text-sm text-muted-foreground">
                raised of {formatTZS(campaign.goal_amount)} goal
              </p>
            </div>
            <Progress value={pct} className="h-2.5" aria-label={`${pct}% funded`} />
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Users className="size-4" /> {campaign.donor_count}{" "}
                {campaign.donor_count === 1 ? "donor" : "donors"}
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Target className="size-4" /> {pct}% funded
              </div>
              {daysLabel && (
                <div className="col-span-2 flex items-center gap-2 text-muted-foreground">
                  <CalendarClock className="size-4" /> {daysLabel} · {formatDate(campaign.end_date)}
                </div>
              )}
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Quick give
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[10000, 25000, 50000].map((a) => (
                  <Button key={a} asChild variant="outline" size="sm">
                    <Link to="/donate" search={{ campaign: campaign.slug, amount: a }}>
                      {a / 1000}K
                    </Link>
                  </Button>
                ))}
              </div>
            </div>
            <Button
              asChild
              size="lg"
              className="bg-secondary text-secondary-foreground hover:bg-secondary/90"
            >
              <Link to="/donate" search={{ campaign: campaign.slug }}>
                Donate to this campaign
              </Link>
            </Button>
            {remaining > 0 && (
              <p className="text-center text-xs text-muted-foreground">
                {formatTZS(remaining)} still needed to reach the goal
              </p>
            )}
          </Card>
          <Card className="flex flex-col gap-3 p-6">
            <p className="text-sm font-semibold">Spread the word</p>
            <p className="text-sm text-muted-foreground">
              Sharing can raise as much as giving. Send this campaign to someone who cares.
            </p>
            <ShareButtons
              title={campaign.title}
              text={`Support "${campaign.title}" with the Mama Thereza Karungi Foundation:`}
              path={`/campaigns/${campaign.slug}`}
            />
          </Card>
        </aside>
      </div>

      {/* Phones: keep the donate action within thumb reach while reading. */}
      <div
        className="sticky-donate-bar sticky bottom-0 z-20 border-t border-border bg-background/95 backdrop-blur lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="container-page flex items-center gap-3 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {formatTZS(campaign.raised_amount)} raised
            </p>
            <p className="text-xs text-muted-foreground">{pct}% of goal</p>
          </div>
          <Button
            asChild
            className="shrink-0 bg-secondary text-secondary-foreground hover:bg-secondary/90"
          >
            <Link to="/donate" search={{ campaign: campaign.slug }}>
              Donate
            </Link>
          </Button>
        </div>
      </div>
    </SiteLayout>
  );
}
