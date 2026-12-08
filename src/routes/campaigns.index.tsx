import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, SearchX } from "lucide-react";
import { SiteLayout, PageHeader } from "@/components/site/SiteLayout";
import { CampaignCard } from "@/components/site/CampaignCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCampaigns } from "@/hooks/useData";
import { loadPublic } from "@/lib/api/load";
import { listCampaigns } from "@/lib/api/public.functions";
import { heroImage } from "@/lib/images";
import { progressPercent } from "@/lib/format";

export const Route = createFileRoute("/campaigns/")({
  head: () => ({
    meta: [
      { property: "og:image", content: heroImage },
      { name: "twitter:image", content: heroImage },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Campaigns — Theresa Foundation" },
      {
        name: "description",
        content:
          "Browse active Theresa Foundation campaigns in education, healthcare, water and emergency relief, and support the cause closest to your heart.",
      },
      { property: "og:title", content: "Campaigns — Theresa Foundation" },
      {
        property: "og:description",
        content: "Active fundraising campaigns supporting communities across Tanzania.",
      },
    ],
  }),
  loader: () => loadPublic(() => listCampaigns({ data: { featuredOnly: false } })),
  component: Campaigns,
});

function Campaigns() {
  const { data, isLoading } = useCampaigns({ initial: Route.useLoaderData() });
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");

  const categories = useMemo(
    () => ["all", ...Array.from(new Set((data ?? []).map((c) => c.category)))],
    [data],
  );

  const [sort, setSort] = useState("featured");
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const rows = (data ?? []).filter(
      (c) =>
        (category === "all" || c.category === category) &&
        (!term || c.title.toLowerCase().includes(term) || c.summary.toLowerCase().includes(term)),
    );
    const pct = (c: (typeof rows)[number]) => progressPercent(c.raised_amount, c.goal_amount);
    const ends = (c: (typeof rows)[number]) =>
      c.end_date ? new Date(c.end_date).getTime() : Number.POSITIVE_INFINITY;
    if (sort === "funded") rows.sort((a, b) => pct(b) - pct(a));
    if (sort === "ending") rows.sort((a, b) => ends(a) - ends(b));
    if (sort === "newest") rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return rows;
  }, [data, category, query, sort]);
  const filtering = category !== "all" || query.trim() !== "";
  const reset = () => {
    setCategory("all");
    setQuery("");
  };
  return (
    <SiteLayout>
      <PageHeader
        eyebrow="Campaigns"
        title="Choose a cause to support"
        description="Every campaign shows live progress toward its goal, so you always know where your donation lands."
        background={heroImage}
      />

      <section className="container-page py-12">
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter by category"
        >
          {categories.map((c) => (
            <Button
              key={c}
              size="sm"
              variant={category === c ? "default" : "outline"}
              aria-pressed={category === c}
              className="rounded-full capitalize"
              onClick={() => setCategory(c)}
            >
              {c}
            </Button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search campaigns"
              placeholder="Search campaigns…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-muted-foreground sm:ml-auto">
            Sort by
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            >
              <option value="featured">Featured</option>
              <option value="funded">Most funded</option>
              <option value="ending">Ending soon</option>
              <option value="newest">Newest</option>
            </select>
          </label>
        </div>
        {!isLoading && (
          <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? "campaign" : "campaigns"}
            {filtering && (
              <>
                {" · "}
                <button type="button" className="text-primary hover:underline" onClick={reset}>
                  Clear filters
                </button>
              </>
            )}
          </p>
        )}
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-96 rounded-xl" />
              ))
            : filtered.map((c) => <CampaignCard key={c.slug} campaign={c} />)}
        </div>

        {!isLoading && filtered.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <SearchX className="size-10 text-muted-foreground" />
            <p className="font-medium">No campaigns match your filters</p>
            <p className="text-sm text-muted-foreground">
              Try a different category or search term.
            </p>
            {filtering && (
              <Button variant="outline" onClick={reset}>
                Clear filters
              </Button>
            )}
          </div>
        )}
      </section>
    </SiteLayout>
  );
}
