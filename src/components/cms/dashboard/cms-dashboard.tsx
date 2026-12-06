import Link from "next/link";
import { cn } from "cn";
import { CmsPageHeader } from "@/components/cms/cms-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  DashboardModel,
  DashboardStation,
} from "@/lib/cms/dashboard-model";
import { rangeLabel, type DashboardRange } from "@/lib/cms/metrics";

const panel = "border-hairline bg-linen rounded-2xl border";

const upcoming = [
  {
    title: "Movies",
    href: "/cms/content?kind=movies",
    detail: "Stand-alone titles on this station.",
  },
  {
    title: "Series",
    href: "/cms/content?kind=series",
    detail: "Shows, with their seasons kept inside the series.",
  },
  {
    title: "Episodes",
    href: "/cms/content?kind=episodes",
    detail: "The episodes that belong to a season.",
  },
];

const financeTools = [
  {
    title: "Orders",
    href: "/cms/orders",
    detail: "Payments, references, and the exceptions that need a person.",
  },
  {
    title: "Subscriptions",
    href: "/cms/subscriptions",
    detail: "Who is active, who lapsed, and which station they belong to.",
  },
  {
    title: "Refunds",
    href: "/cms/refunds",
    detail: "Money returned to a viewer, with a reason on the audit log.",
  },
  {
    title: "Reconciliation",
    href: "/cms/reconciliation",
    detail: "The gateway and the ledger, lined up at the end of the day.",
  },
];

export function CmsDashboard({ model }: { model: DashboardModel }) {
  if (model.kind === "operations") return <OperationsDesk model={model} />;
  if (model.kind === "editorial") return <EditorialDesk model={model} />;
  if (model.kind === "support") return <SupportDesk model={model} />;
  if (model.kind === "finance") return <FinanceDesk model={model} />;
  return (
    <CmsPageHeader
      eyebrow="Overview"
      title={`${model.greeting}, ${model.name}`}
      description="Your tools are in the sidebar. New desks appear here as they open."
    />
  );
}

function OperationsDesk({
  model,
}: {
  model: Extract<DashboardModel, { kind: "operations" }>;
}) {
  return (
    <div>
      <CmsPageHeader
        eyebrow="Overview"
        title={`${model.greeting}, ${model.name}`}
        description="Counts from the accounts and the audit log. The catalogue, commerce and reports are in the sidebar; their numbers land here once those records exist."
      />
      <FilterRow model={model} />
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {model.kpis.map((kpi) => (
          <article key={kpi.id} className={cn(panel, "ambient-lift px-4 py-4")}>
            <p className="label-caps text-slate">{kpi.label}</p>
            <p className="font-display text-ink mt-3 text-4xl tracking-tight tabular-nums">
              {kpi.value}
            </p>
            <p className="text-slate mt-3 text-xs leading-relaxed">
              {kpi.hint}
            </p>
            <p className="text-ink/70 mt-1 text-xs">
              {kpi.comparison ?? "Snapshot"}
            </p>
          </article>
        ))}
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
        <div className="order-2 space-y-4 lg:order-1 lg:col-span-2">
          {model.stations ? <StationChart stations={model.stations} /> : null}
          {model.activity ? (
            <section className={panel}>
              <header className="border-hairline flex items-baseline justify-between gap-3 border-b px-4 py-3">
                <h2 className="font-display text-ink text-lg">
                  Recent activity
                </h2>
                <Link
                  href="/cms/audit"
                  className="text-eko text-xs font-medium underline-offset-4 hover:underline"
                >
                  Audit log
                </Link>
              </header>
              {model.activity.length === 0 ? (
                <p className="text-slate px-4 py-8 text-sm">
                  No audit events in this range. Widen the dates if the house
                  has been quiet.
                </p>
              ) : (
                <ul>
                  {model.activity.map((entry) => (
                    <li
                      key={entry.id}
                      className="border-hairline flex items-baseline justify-between gap-4 border-b px-4 py-3 last:border-b-0"
                    >
                      <span className="min-w-0">
                        <span className="text-ink block text-sm font-medium">
                          {entry.title}
                        </span>
                        <span className="text-slate block truncate text-xs">
                          {entry.detail}
                        </span>
                      </span>
                      <span className="text-slate shrink-0 text-xs">
                        {entry.when}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}
        </div>
        <AttentionPanel items={model.attention} />
      </div>
    </div>
  );
}

function FilterRow({
  model,
}: {
  model: Extract<DashboardModel, { kind: "operations" }>;
}) {
  const ranges: DashboardRange[] = ["7d", "30d", "90d"];
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="border-hairline bg-linen inline-flex rounded-full border p-1">
        {ranges.map((range) => {
          const active = model.range === range;
          return (
            <Link
              key={range}
              href={`/cms?range=${range}`}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-full px-3 py-1 text-sm",
                active ? "bg-ink text-linen" : "text-slate hover:text-ink",
              )}
            >
              {rangeLabel(range)}
            </Link>
          );
        })}
      </div>
      <p className="text-slate text-xs">
        Scoped to{" "}
        <span className="text-ink font-medium">{model.brandLabel}</span>
      </p>
    </div>
  );
}

function StationChart({ stations }: { stations: DashboardStation[] }) {
  const max = Math.max(...stations.map((station) => station.count), 1);
  const bar = {
    eko: "bg-eko",
    city: "bg-city",
    platform: "bg-ink",
  } as const;

  return (
    <section className={cn(panel, "px-4 py-4")}>
      <h2 className="font-display text-ink text-lg">Audit events by station</h2>
      <p className="text-slate mt-1 text-xs">
        EKO and City, plus platform actions that belong to neither station.
      </p>
      <ul className="mt-4 space-y-3">
        {stations.map((station) => (
          <li key={station.id}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="text-ink font-medium">{station.label}</span>
              <span className="text-slate tabular-nums">{station.count}</span>
            </div>
            <div className="bg-canvas h-1.5 overflow-hidden rounded-full">
              <div
                className={cn("h-full rounded-full", bar[station.tone])}
                style={{ width: `${Math.round((station.count / max) * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AttentionPanel({
  items,
}: {
  items: Extract<DashboardModel, { kind: "operations" }>["attention"];
}) {
  return (
    <aside className={cn(panel, "order-1 lg:order-2")}>
      <header className="border-hairline flex items-center justify-between border-b px-4 py-3">
        <h2 className="font-display text-ink text-lg">Needs attention</h2>
        <span className="label-caps text-eko">{items.length}</span>
      </header>
      {items.length === 0 ? (
        <p className="text-slate px-4 py-8 text-sm leading-relaxed">
          Nothing is waiting. Failed processing, drafts, payment exceptions and
          rights about to expire will list here once those records exist.
        </p>
      ) : (
        <ul>
          {items.map((item) => {
            const body = (
              <>
                <span className="bg-eko mt-1.5 size-1.5 shrink-0 rounded-full" />
                <span className="min-w-0">
                  <span className="text-ink block text-sm font-medium">
                    {item.title}
                  </span>
                  <span className="text-slate mt-0.5 block text-xs leading-relaxed">
                    {item.detail}
                  </span>
                </span>
              </>
            );
            return (
              <li
                key={item.id}
                className="border-hairline border-b last:border-b-0"
              >
                {item.href ? (
                  <Link
                    href={item.href}
                    className="hover:bg-eko-soft/70 flex gap-3 px-4 py-3"
                  >
                    {body}
                  </Link>
                ) : (
                  <div className="flex gap-3 px-4 py-3">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}

function EditorialDesk({
  model,
}: {
  model: Extract<DashboardModel, { kind: "editorial" }>;
}) {
  return (
    <div>
      <CmsPageHeader
        eyebrow={model.brandLabel}
        title={`${model.greeting}, ${model.name}`}
        description={`Movies, series and episodes for ${model.brandLabel} are in Content. Open a tab to see what is on the shelf.`}
      />
      <div className="grid gap-3 md:grid-cols-3">
        {upcoming.map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className={cn(
              panel,
              "hover:border-eko/30 px-4 py-5 transition-colors",
            )}
          >
            <p className="label-caps text-eko">Catalogue</p>
            <h2 className="font-display text-ink mt-3 text-2xl">
              {card.title}
            </h2>
            <p className="text-slate mt-2 text-sm leading-relaxed">
              {card.detail}
            </p>
          </Link>
        ))}
      </div>
      {model.capabilities.length > 0 ? (
        <section className={cn(panel, "mt-4 px-4 py-4")}>
          <h2 className="font-display text-ink text-lg">What you can do</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {model.capabilities.map((capability) => (
              <li
                key={capability}
                className="bg-canvas text-ink rounded-full px-3 py-1 text-sm"
              >
                {capability}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function SupportDesk({
  model,
}: {
  model: Extract<DashboardModel, { kind: "support" }>;
}) {
  return (
    <div>
      <CmsPageHeader
        eyebrow="Audience"
        title={`${model.greeting}, ${model.name}`}
        description="Look a viewer up by name or email. Orders are in the sidebar, and a payment reference joins search once payments are stored."
      />
      <section className={cn(panel, "ambient-lift px-4 py-5 sm:px-6")}>
        <h2 className="font-display text-ink text-2xl">Find a viewer</h2>
        {model.canLookup ? (
          <form
            action="/cms/users"
            method="get"
            className="mt-4 flex flex-col gap-2 sm:flex-row"
          >
            <Input
              name="q"
              placeholder="Name or email"
              className="border-hairline bg-canvas h-11 sm:max-w-md"
              required
              minLength={2}
            />
            <Button type="submit" className="h-11 px-4">
              Look up
            </Button>
          </form>
        ) : (
          <p className="text-slate mt-3 text-sm">
            Viewer lookup needs the user list. Support cases are in the sidebar.
          </p>
        )}
      </section>
      <section className={cn(panel, "mt-4")}>
        <header className="border-hairline border-b px-4 py-3">
          <h2 className="font-display text-ink text-lg">Newest viewers</h2>
        </header>
        {model.recent.length === 0 ? (
          <p className="text-slate px-4 py-8 text-sm">
            No viewer accounts yet.
          </p>
        ) : (
          <ul>
            {model.recent.map((viewer) => (
              <li
                key={viewer.id}
                className="border-hairline border-b last:border-b-0"
              >
                <Link
                  href={`/cms/users?q=${encodeURIComponent(viewer.email)}`}
                  className="hover:bg-canvas flex items-baseline justify-between gap-4 px-4 py-3"
                >
                  <span className="min-w-0">
                    <span className="text-ink block truncate text-sm font-medium">
                      {viewer.name}
                    </span>
                    <span className="text-slate block truncate text-xs">
                      {viewer.email}
                    </span>
                  </span>
                  <span className="text-slate shrink-0 text-xs">
                    {viewer.when}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function FinanceDesk({
  model,
}: {
  model: Extract<DashboardModel, { kind: "finance" }>;
}) {
  return (
    <div>
      <CmsPageHeader
        eyebrow="Commerce"
        title={`${model.greeting}, ${model.name}`}
        description="Orders, subscriptions, refunds and reconciliation are in the sidebar. Nothing here moves real money until payments are stored."
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {financeTools.map((tool) => (
          <Link
            key={tool.title}
            href={tool.href}
            className={cn(
              panel,
              "hover:border-city/40 px-4 py-5 transition-colors",
            )}
          >
            <p className="label-caps text-city">Commerce</p>
            <h2 className="font-display text-ink mt-3 text-2xl">
              {tool.title}
            </h2>
            <p className="text-slate mt-2 text-sm leading-relaxed">
              {tool.detail}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
