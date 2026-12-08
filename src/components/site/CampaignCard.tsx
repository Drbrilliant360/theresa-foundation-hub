import { Link } from "@tanstack/react-router";
import { Users, CalendarClock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { imageFor } from "@/lib/images";
import { formatTZS, progressPercent, daysLeftLabel } from "@/lib/format";

type Campaign = {
  slug: string;
  title: string;
  summary: string;
  category: string;
  image_key: string;
  raised_amount: number;
  goal_amount: number;
  donor_count: number;
  end_date: string | null;
};

export function CampaignCard({ campaign }: { campaign: Campaign }) {
  const pct = progressPercent(campaign.raised_amount, campaign.goal_amount);
  const daysLabel = daysLeftLabel(campaign.end_date);
  const funded = pct >= 100;

  return (
    <Card className="flex flex-col group h-full gap-0 overflow-hidden p-0 shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)] motion-reduce:hover:translate-y-0">
      <div className="relative h-48 overflow-hidden">
        <img
          src={imageFor(campaign.image_key)}
          alt={campaign.title}
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <Badge className="absolute left-3 top-3 bg-accent text-accent-foreground capitalize">
          {campaign.category}
        </Badge>
        {funded && (
          <Badge className="absolute right-3 top-3 bg-secondary text-secondary-foreground">
            Fully funded
          </Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex-1">
          <h3 className="font-display text-lg font-semibold text-foreground">
            <Link
              to="/campaigns/$slug"
              params={{ slug: campaign.slug }}
              className="hover:text-primary hover:underline"
            >
              {campaign.title}
            </Link>
          </h3>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{campaign.summary}</p>
        </div>
        <div className="space-y-2">
          <Progress value={pct} className="h-2" aria-label={`${pct}% funded`} />
          <div className="flex justify-between text-sm">
            <span className="font-semibold text-secondary">
              {formatTZS(campaign.raised_amount)}
            </span>
            <span className="text-muted-foreground">
              {pct}% of {formatTZS(campaign.goal_amount)}
            </span>
          </div>
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="size-3.5" /> {campaign.donor_count}{" "}
            {campaign.donor_count === 1 ? "donor" : "donors"}
          </span>
          {daysLabel && (
            <span className="flex items-center gap-1">
              <CalendarClock className="size-3.5" /> {daysLabel}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" className="flex-1">
            <Link to="/campaigns/$slug" params={{ slug: campaign.slug }}>
              Details
            </Link>
          </Button>
          <Button
            asChild
            className="flex-1 bg-secondary text-secondary-foreground hover:bg-secondary/90"
          >
            <Link to="/donate" search={{ campaign: campaign.slug }}>
              Donate
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
