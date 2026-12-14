"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Bell, Check, ChevronDown, Lock, Menu, Search } from "lucide-react";
import { cn } from "cn";
import { setCmsBrandAction } from "@/app/(cms)/cms/actions";
import { cmsAuthClient } from "@/lib/cms-auth-client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CmsShellModel } from "@/lib/cms/shell-model";

function brandDot(slug: string) {
  if (slug === "eko") return "bg-eko";
  if (slug === "city") return "bg-city";
  if (slug === "all") return "bg-ink";
  return "bg-slate";
}

const environmentClass = {
  local: "bg-city-soft text-city",
  staging: "bg-amber-100 text-amber-950 ring-1 ring-amber-300",
  production: "bg-ink text-linen",
} as const;

export function CmsTopbar({
  shell,
  mobileOpen,
  onMenu,
  onSearch,
}: {
  shell: CmsShellModel;
  mobileOpen: boolean;
  onMenu: () => void;
  onSearch: () => void;
}) {
  return (
    <header className="border-hairline bg-canvas/85 sticky top-0 z-30 flex h-14 items-center gap-2 border-b px-3 backdrop-blur-md md:gap-3 md:px-5">
      <button
        type="button"
        className="text-ink hover:bg-linen inline-flex size-8 items-center justify-center rounded-lg md:hidden"
        aria-label="Open navigation"
        aria-expanded={mobileOpen}
        aria-controls="cms-sidebar"
        onClick={onMenu}
      >
        <Menu className="size-4" />
      </button>

      <BrandSwitcher shell={shell} />

      <button
        type="button"
        onClick={onSearch}
        className="border-hairline text-slate hover:border-eko/30 hover:text-ink bg-linen hidden h-8 min-w-0 flex-1 items-center gap-2 rounded-full border px-3 text-left text-sm sm:flex md:max-w-md"
      >
        <Search className="size-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate">
          Search viewers, staff, pages
        </span>
        <kbd className="text-slate border-hairline hidden rounded-md border px-1.5 py-0.5 font-sans text-[10px] font-medium lg:inline">
          Ctrl K
        </kbd>
      </button>
      <button
        type="button"
        onClick={onSearch}
        className="text-ink hover:bg-linen inline-flex size-8 items-center justify-center rounded-lg sm:hidden"
        aria-label="Search"
      >
        <Search className="size-4" />
      </button>

      <div className="ml-auto flex items-center gap-1.5 md:gap-2">
        <span
          title={shell.environmentHint}
          className={cn(
            "label-caps rounded-full px-2 py-1",
            environmentClass[shell.environment],
          )}
        >
          {shell.environmentLabel}
        </span>
        <AlertsMenu shell={shell} />
        <UserMenu shell={shell} />
      </div>
    </header>
  );
}

function BrandSwitcher({ shell }: { shell: CmsShellModel }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const face = (
    <>
      <span
        className={cn(
          "size-2 shrink-0 rounded-full",
          brandDot(shell.brand.scope),
        )}
      />
      <span className="truncate">{shell.brand.label}</span>
    </>
  );

  if (shell.brand.locked) {
    return (
      <span
        title={`Your access is limited to ${shell.brand.label}`}
        className="border-hairline text-ink bg-linen inline-flex h-8 max-w-[9.5rem] items-center gap-2 rounded-full border px-2.5 text-sm md:max-w-none"
      >
        {face}
        <Lock className="text-slate size-3 shrink-0" />
      </span>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            disabled={pending}
            className="border-hairline text-ink hover:border-eko/30 bg-linen inline-flex h-8 max-w-[9.5rem] items-center gap-2 rounded-full border px-2.5 text-sm md:max-w-none"
          />
        }
      >
        {face}
        <ChevronDown className="text-slate size-3.5 shrink-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="border-hairline bg-linen w-52 rounded-xl border p-1.5"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="label-caps px-2 py-1.5">
            Station
          </DropdownMenuLabel>
          {shell.brand.options.map((option) => {
            const selected = option.slug === shell.brand.scope;
            return (
              <DropdownMenuItem
                key={option.slug}
                className="cursor-pointer rounded-lg px-2 py-1.5"
                onClick={() => {
                  startTransition(async () => {
                    await setCmsBrandAction(option.slug);
                    router.refresh();
                  });
                }}
              >
                <span
                  className={cn("size-2 rounded-full", brandDot(option.slug))}
                />
                <span className="flex-1">{option.label}</span>
                {selected ? <Check className="text-eko size-3.5" /> : null}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AlertsMenu({ shell }: { shell: CmsShellModel }) {
  const count = shell.alerts.length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="text-ink hover:bg-linen relative inline-flex size-8 items-center justify-center rounded-lg"
            aria-label={
              count === 0 ? "Alerts, all clear" : `Alerts, ${count} waiting`
            }
          />
        }
      >
        <Bell className="size-4" />
        {count > 0 ? (
          <span className="bg-eko text-linen absolute top-1 right-1 flex size-3.5 items-center justify-center rounded-full text-[9px] font-semibold">
            {count > 9 ? "9" : count}
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="border-hairline bg-linen w-80 rounded-xl border p-1.5"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1.5">
            <span className="font-display text-ink text-base font-medium normal-case">
              Needs attention
            </span>
          </DropdownMenuLabel>
          {shell.alerts.length === 0 ? (
            <p className="text-slate px-2 py-4 text-sm">
              Nothing is waiting on you.
            </p>
          ) : (
            shell.alerts.map((alert) => (
              <DropdownMenuItem
                key={alert.id}
                className="cursor-pointer rounded-lg p-0"
              >
                <Link href={alert.href} className="block w-full px-2 py-2">
                  <span className="text-ink block text-sm font-medium">
                    {alert.title}
                  </span>
                  <span className="text-slate mt-0.5 block text-xs">
                    {alert.detail}
                  </span>
                </Link>
              </DropdownMenuItem>
            ))
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu({ shell }: { shell: CmsShellModel }) {
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="bg-eko-soft text-eko font-display inline-flex size-8 items-center justify-center rounded-full text-xs"
            aria-label="Account menu"
          />
        }
      >
        {shell.user.initials}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="border-hairline bg-linen w-64 rounded-xl border p-1.5"
      >
        <div className="px-2 py-2">
          <p className="text-ink truncate text-sm font-medium">
            {shell.user.name}
          </p>
          <p className="text-slate truncate text-xs">{shell.user.email}</p>
          <p className="text-slate mt-1 truncate text-xs">
            {shell.user.roleLine}
          </p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="cursor-pointer rounded-lg p-0">
          <Link href="/cms/account" className="block w-full px-2 py-1.5">
            Profile, two-factor and sessions
          </Link>
        </DropdownMenuItem>
        {shell.settingsHref ? (
          <DropdownMenuItem className="cursor-pointer rounded-lg p-0">
            <Link
              href={shell.settingsHref}
              className="block w-full px-2 py-1.5"
            >
              Settings
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer rounded-lg px-2 py-1.5"
          variant="destructive"
          onClick={async () => {
            await cmsAuthClient.signOut();
            router.push("/cms/sign-in");
            router.refresh();
          }}
        >
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
