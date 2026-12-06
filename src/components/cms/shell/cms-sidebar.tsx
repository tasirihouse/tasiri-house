"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeft } from "lucide-react";
import { cn } from "cn";
import { CmsIcon } from "@/components/cms/shell/cms-icon";
import type { CmsShellModel } from "@/lib/cms/shell-model";

export function CmsSidebar({
  shell,
  collapsed,
  mobileOpen,
  onToggle,
  onNavigate,
}: {
  shell: CmsShellModel;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  const pathname = usePathname();

  return (
    <aside
      id="cms-sidebar"
      className={cn(
        "border-hairline bg-linen fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r transition-transform duration-200 md:translate-x-0 md:transition-[width]",
        mobileOpen ? "translate-x-0" : "-translate-x-full max-md:invisible",
        collapsed ? "md:w-[4.5rem]" : "md:w-60",
      )}
    >
      <div className="border-hairline flex h-14 items-center gap-2.5 border-b px-3">
        <Link
          href="/cms"
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-2.5"
        >
          <span className="bg-eko text-linen font-display flex size-8 shrink-0 items-center justify-center rounded-lg text-sm">
            T
          </span>
          <span className={cn("min-w-0", collapsed && "md:hidden")}>
            <span className="font-display text-ink block text-[1.05rem] leading-none">
              Tasiri
            </span>
            <span className="label-caps text-slate mt-1 block">House CMS</span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {shell.nav.map((group) => (
          <div key={group.id}>
            {group.showLabel ? (
              <p
                className={cn(
                  "label-caps text-slate px-2.5 pb-1.5",
                  collapsed && "md:sr-only",
                )}
              >
                {group.label}
              </p>
            ) : null}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = item.exact
                  ? pathname === item.href
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={item.label}
                      aria-current={active ? "page" : undefined}
                      onClick={onNavigate}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
                        collapsed && "md:justify-center md:px-0",
                        active
                          ? "bg-eko-soft text-eko font-medium"
                          : "text-ink/80 hover:bg-canvas hover:text-ink",
                      )}
                    >
                      <CmsIcon name={item.icon} className="size-4 shrink-0" />
                      <span
                        className={cn("truncate", collapsed && "md:sr-only")}
                      >
                        {item.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-hairline border-t p-2.5">
        <button
          type="button"
          onClick={onToggle}
          className="text-slate hover:bg-canvas hover:text-ink hidden w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm md:flex"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <PanelLeft
            className={cn("size-4 shrink-0", collapsed && "rotate-180")}
          />
          <span className={cn(collapsed && "md:sr-only")}>Collapse</span>
        </button>
      </div>
    </aside>
  );
}
