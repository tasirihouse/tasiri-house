"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { CmsSidebar } from "@/components/cms/shell/cms-sidebar";
import { CmsTopbar } from "@/components/cms/shell/cms-topbar";
import { CMS_SIDEBAR_COOKIE } from "@/lib/cms/cookies";
import type { CmsShellModel } from "@/lib/cms/shell-model";

const CmsCommandPalette = dynamic(
  () =>
    import("@/components/cms/shell/command-palette").then(
      (mod) => mod.CmsCommandPalette,
    ),
  { ssr: false },
);

export function CmsShell({
  shell,
  children,
}: {
  shell: CmsShellModel;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(shell.sidebarCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);
  const [searchOpen, setSearchOpen] = useState(false);
  const drawerOpen = mobileOpen && menuPath === pathname;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function toggleCollapsed() {
    setCollapsed((current) => {
      const next = !current;
      document.cookie = `${CMS_SIDEBAR_COOKIE}=${next ? "1" : "0"}; Path=/; Max-Age=31536000; SameSite=Lax`;
      return next;
    });
  }

  return (
    <div
      className={cn(
        "bg-canvas text-ink min-h-dvh",
        drawerOpen && "overflow-hidden",
      )}
    >
      {drawerOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="bg-ink/30 fixed inset-0 z-30 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}
      <CmsSidebar
        shell={shell}
        collapsed={collapsed}
        mobileOpen={drawerOpen}
        onToggle={toggleCollapsed}
        onNavigate={() => setMobileOpen(false)}
      />
      <div
        className={cn(
          "flex min-h-dvh min-w-0 flex-col transition-[padding] duration-200 md:pl-60",
          collapsed && "md:pl-[4.5rem]",
        )}
      >
        <CmsTopbar
          shell={shell}
          mobileOpen={drawerOpen}
          onMenu={() => {
            setMenuPath(pathname);
            setMobileOpen(true);
          }}
          onSearch={() => setSearchOpen(true)}
        />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
      {searchOpen ? (
        <CmsCommandPalette
          shell={shell}
          open={searchOpen}
          onOpenChange={setSearchOpen}
        />
      ) : null}
    </div>
  );
}
