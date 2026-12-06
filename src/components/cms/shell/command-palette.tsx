"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "cn";
import { searchCms, type CmsSearchGroup } from "@/app/(cms)/cms/actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { CmsShellModel } from "@/lib/cms/shell-model";

type Hit = {
  id: string;
  title: string;
  detail: string;
  href: string;
  badge: string;
};

const emptyRemote: CmsSearchGroup = { viewers: [], staff: [] };

export function CmsCommandPalette({
  shell,
  open,
  onOpenChange,
}: {
  shell: CmsShellModel;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [remote, setRemote] = useState<CmsSearchGroup>(emptyRemote);
  const [active, setActive] = useState(0);
  const request = useRef(0);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const id = ++request.current;
    const handle = window.setTimeout(async () => {
      try {
        const result = await searchCms(q);
        if (request.current === id) setRemote(result);
      } catch {
        if (request.current === id) setRemote(emptyRemote);
      }
    }, 180);
    return () => window.clearTimeout(handle);
  }, [query]);

  const pages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shell.nav
      .flatMap((group) => group.items)
      .filter((item) => {
        if (!q) return true;
        const haystack = [item.label, ...item.keywords].join(" ").toLowerCase();
        return haystack.includes(q);
      })
      .map((item) => ({
        id: item.href,
        title: item.label,
        detail: "Page",
        href: item.href,
        badge: "Page",
      }));
  }, [query, shell.nav]);

  const hits: Hit[] = [
    ...pages,
    ...(query.trim().length < 2 ? emptyRemote.viewers : remote.viewers).map(
      (hit) => ({ ...hit, badge: "Viewer" }),
    ),
    ...(query.trim().length < 2 ? emptyRemote.staff : remote.staff).map(
      (hit) => ({ ...hit, badge: "Staff" }),
    ),
  ];
  const current = hits.length === 0 ? 0 : Math.min(active, hits.length - 1);

  function go(hit: Hit | undefined) {
    if (!hit) return;
    onOpenChange(false);
    router.push(hit.href);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setQuery("");
          setRemote(emptyRemote);
          setActive(0);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="border-hairline bg-linen gap-0 p-0 sm:max-w-xl"
      >
        <DialogHeader className="border-hairline border-b px-4 pt-4 pb-3">
          <DialogTitle className="font-display text-ink text-xl">
            Search the house
          </DialogTitle>
          <DialogDescription className="text-slate text-xs">
            Viewers by email, staff by name, and every page you can open.
          </DialogDescription>
          <div className="relative mt-2">
            <Search className="text-slate pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(event) => {
                const value = event.target.value;
                setQuery(value);
                setActive(0);
                if (value.trim().length < 2) setRemote(emptyRemote);
              }}
              placeholder="Try a name, an email, or Audit"
              className="border-hairline bg-canvas h-11 pl-9 text-sm"
              autoFocus
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActive((index) => Math.min(index + 1, hits.length - 1));
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActive((index) => Math.max(index - 1, 0));
                } else if (event.key === "Enter") {
                  event.preventDefault();
                  go(hits[current]);
                }
              }}
            />
          </div>
        </DialogHeader>
        <div className="max-h-[50vh] overflow-y-auto p-2">
          {hits.length === 0 ? (
            <p className="text-slate px-3 py-8 text-center text-sm">
              Nothing matched “{query.trim()}”.
            </p>
          ) : (
            <ul>
              {hits.map((hit, index) => (
                <li key={`${hit.badge}-${hit.id}`}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(index)}
                    onClick={() => go(hit)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left",
                      index === current ? "bg-eko-soft" : "hover:bg-canvas",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="text-ink block truncate text-sm font-medium">
                        {hit.title}
                      </span>
                      <span className="text-slate block truncate text-xs">
                        {hit.detail}
                      </span>
                    </span>
                    <span className="label-caps border-hairline bg-canvas text-slate shrink-0 rounded-full border px-2 py-0.5">
                      {hit.badge}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
