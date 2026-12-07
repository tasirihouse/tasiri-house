/**
 * Shared public segment wrapper only.
 * House chrome (session + catalogue search) lives in `(house)/layout.tsx`.
 * Brand chrome lives in `[brand]/layout.tsx` so brand routes do not pay for
 * a second session/search round-trip on every render/HMR refresh.
 */
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-full flex-1 flex-col">{children}</div>
  );
}
