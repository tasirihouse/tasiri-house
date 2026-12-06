export function CmsPageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <p className="label-caps text-slate">{eyebrow}</p>
        <h1 className="font-display text-ink mt-1 text-[2rem] leading-none tracking-tight">
          {title}
        </h1>
        {description ? (
          <p className="text-slate mt-3 text-sm leading-relaxed">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </div>
  );
}

export function CmsStatus({ status }: { status: string }) {
  const tone =
    status === "ACTIVE" || status === "PUBLISHED"
      ? "bg-eko-soft text-eko"
      : status === "SUSPENDED" || status === "IN_REVIEW"
        ? "bg-amber-100 text-amber-950"
        : status === "SCHEDULED"
          ? "bg-city-soft text-city"
          : status === "ARCHIVED" || status === "DELETED"
            ? "bg-canvas text-slate"
            : "bg-canvas text-slate";
  return (
    <span className={`label-caps rounded-full px-2 py-0.5 ${tone}`}>
      {status.toLowerCase()}
    </span>
  );
}
