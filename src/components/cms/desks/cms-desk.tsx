import Link from "next/link";
import { cn } from "cn";
import { CmsPageHeader } from "@/components/cms/cms-page-header";
import { Table, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const panel = "border-hairline bg-linen overflow-hidden rounded-2xl border";

export function isCmsDesk(section: string) {
  return (
    section === "content" ||
    section === "homepage" ||
    section === "system" ||
    section in desks
  );
}

export function CmsDesk({
  section,
  brandLabel,
  brandSlug,
  kind,
}: {
  section: string;
  brandLabel: string;
  brandSlug: string;
  kind: string;
}) {
  if (section === "content") {
    return <ContentDesk brandLabel={brandLabel} kind={kind} />;
  }
  if (section === "homepage") {
    return <HomepageDesk brandLabel={brandLabel} brandSlug={brandSlug} />;
  }
  if (section === "system") {
    return <SystemDesk />;
  }

  const desk = desks[section];
  if (!desk) return null;

  return (
    <div>
      <CmsPageHeader
        eyebrow={desk.eyebrow}
        title={desk.title}
        description={`${desk.description} Scoped to ${brandLabel}.`}
      />
      <EmptyTable columns={desk.columns} message={desk.empty} />
    </div>
  );
}

const contentKinds = [
  { id: "movies", label: "Movies" },
  { id: "series", label: "Series" },
  { id: "episodes", label: "Episodes" },
] as const;

function ContentDesk({
  brandLabel,
  kind,
}: {
  brandLabel: string;
  kind: string;
}) {
  const current = contentKinds.some((item) => item.id === kind)
    ? kind
    : "movies";
  const label =
    contentKinds.find((item) => item.id === current)?.label ?? "Movies";

  return (
    <div>
      <CmsPageHeader
        eyebrow="Content"
        title="Content"
        description={`Movies, series and episodes for ${brandLabel}. Seasons sit inside a series.`}
      />
      <div className="border-hairline bg-linen mb-4 inline-flex rounded-full border p-1">
        {contentKinds.map((item) => {
          const active = item.id === current;
          return (
            <Link
              key={item.id}
              href={`/cms/content?kind=${item.id}`}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-full px-3 py-1 text-sm",
                active ? "bg-ink text-linen" : "text-slate hover:text-ink",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
      <EmptyTable
        columns={["Title", "Status", "Station", "Updated"]}
        message={`No ${label.toLowerCase()} for ${brandLabel} yet.`}
      />
    </div>
  );
}

function HomepageDesk({
  brandLabel,
  brandSlug,
}: {
  brandLabel: string;
  brandSlug: string;
}) {
  const slots = ["Hero", "Continue watching", "Trending", "Live channels"];

  return (
    <div>
      <CmsPageHeader
        eyebrow="Content"
        title="Homepage"
        description={
          brandSlug === "all"
            ? "A homepage belongs to one station. Choose EKO TV or The City TV in the top bar."
            : `The rails viewers see first on ${brandLabel}.`
        }
      />
      {brandSlug === "all" ? (
        <p className={cn(panel, "text-slate px-5 py-10 text-sm")}>
          All brands is the whole house. Pick a station to arrange its homepage.
        </p>
      ) : (
        <ol className="grid gap-3 sm:grid-cols-2">
          {slots.map((slot, index) => (
            <li key={slot} className={cn(panel, "px-4 py-4")}>
              <p className="label-caps text-slate">Rail {index + 1}</p>
              <h2 className="font-display text-ink mt-2 text-2xl">{slot}</h2>
              <p className="text-slate mt-2 text-sm">
                Nothing is pinned on {brandLabel} yet.
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function SystemDesk() {
  const signals = [
    { label: "Uptime", detail: "The public site and the CMS." },
    { label: "Error rate", detail: "Failed requests across both stations." },
    { label: "Storage", detail: "Media kept for EKO TV and The City TV." },
    { label: "Video cost", detail: "Encoding and delivery for the month." },
  ];

  return (
    <div>
      <CmsPageHeader
        eyebrow="Platform"
        title="System"
        description="Health for the whole house. These stay blank until the monitors are connected, so the page never invents an uptime."
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {signals.map((signal) => (
          <li key={signal.label} className={cn(panel, "px-4 py-4")}>
            <p className="label-caps text-slate">{signal.label}</p>
            <p className="font-display text-ink mt-3 text-3xl tracking-tight">
              —
            </p>
            <p className="text-slate mt-2 text-sm">{signal.detail}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

const desks: Record<
  string,
  {
    eyebrow: string;
    title: string;
    description: string;
    columns: string[];
    empty: string;
  }
> = {
  media: {
    eyebrow: "Content",
    title: "Media",
    description: "Uploads and the files attached to a title.",
    columns: ["File", "Kind", "Station", "Status"],
    empty: "No uploads yet.",
  },
  categories: {
    eyebrow: "Content",
    title: "Categories",
    description: "Categories and tags used to shelve titles.",
    columns: ["Name", "Kind", "Titles"],
    empty: "No categories yet.",
  },
  rights: {
    eyebrow: "Content",
    title: "Rights",
    description: "Licence windows, and the titles that expire inside 30 days.",
    columns: ["Title", "Window", "Expires", "Station"],
    empty: "No rights windows yet.",
  },
  orders: {
    eyebrow: "Commerce",
    title: "Orders",
    description: "Payments and their references.",
    columns: ["Reference", "Viewer", "Amount", "Status"],
    empty: "No orders yet.",
  },
  subscriptions: {
    eyebrow: "Commerce",
    title: "Subscriptions",
    description: "Who is active, who lapsed, and which station they pay.",
    columns: ["Viewer", "Plan", "Status", "Renews"],
    empty: "No subscriptions yet.",
  },
  plans: {
    eyebrow: "Commerce",
    title: "Plans",
    description:
      "Prices for the house. Plans are platform-wide, not one station.",
    columns: ["Plan", "Price", "Interval", "Status"],
    empty: "No plans yet.",
  },
  refunds: {
    eyebrow: "Commerce",
    title: "Refunds",
    description:
      "Money returned to a viewer, with a reason kept on the audit log.",
    columns: ["Order", "Amount", "Reason", "Status"],
    empty: "No refunds yet.",
  },
  reconciliation: {
    eyebrow: "Commerce",
    title: "Reconciliation",
    description: "The payment gateway lined up against the ledger.",
    columns: ["Day", "Gateway", "Ledger", "Difference"],
    empty: "Nothing to reconcile yet.",
  },
  support: {
    eyebrow: "Audience",
    title: "Support",
    description: "Viewer lookup, access grants, and the cases in front of you.",
    columns: ["Viewer", "Case", "Station", "Opened"],
    empty: "No support cases yet. Viewer lookup lives on Users.",
  },
  reports: {
    eyebrow: "Insights",
    title: "Reports",
    description:
      "Sales, subscribers, playback and exports for the selected range.",
    columns: ["Report", "Range", "Rows"],
    empty:
      "No report rows yet. Exports stay quiet until the range has records.",
  },
};

function EmptyTable({
  columns,
  message,
}: {
  columns: string[];
  message: string;
}) {
  return (
    <section className={panel}>
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column}>{column}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
      </Table>
      <p className="text-slate px-4 py-10 text-sm">{message}</p>
    </section>
  );
}
