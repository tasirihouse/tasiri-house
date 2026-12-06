import { PublicShell } from "@/components/public-shell";
import { getCatalogueSearch } from "@/server/catalogue/read";
import { getSession } from "@/server/auth/session";

export const instant = false;

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, searchHits] = await Promise.all([
    getSession(),
    getCatalogueSearch(),
  ]);

  return (
    <div className="relative flex min-h-full flex-1 flex-col">
      <PublicShell
        searchHits={searchHits}
        user={
          session
            ? { name: session.user.name, email: session.user.email }
            : null
        }
      >
        {children}
      </PublicShell>
    </div>
  );
}
