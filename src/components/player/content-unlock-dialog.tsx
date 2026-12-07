"use client";

import { MediaImage } from "@/components/media-image";
import { useState, type CSSProperties } from "react";
import {
  Check,
  Coins,
  CreditCard,
  Crown,
  Hash,
  Landmark,
  Play,
  Sparkles,
  Tv,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { brandThemes } from "@/lib/brands";
import {
  coinPacks,
  formatNaira,
  paymentMethods,
  unlockEpisodeCostCoins,
  vipPlans,
} from "@/lib/unlock-plans";
import { cn } from "@/lib/utils";

export type ContentUnlockDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  poster?: string;
  contentTitle: string;
  stationName: string;
  episodeNumber?: number;
  freeThrough?: number;
  description?: string;
  balanceCoins?: number;
  onConfirm?: () => void;
  onDismiss?: () => void;
};

type Selection = { kind: "vip"; id: string } | { kind: "coins"; id: string };

const paymentIcons: Record<string, typeof CreditCard> = {
  card: CreditCard,
  transfer: Landmark,
  ussd: Hash,
  wallet: Wallet,
};

function resolveStationStyle(stationName: string): {
  mode: "light" | "dark";
  style: CSSProperties;
} {
  const lower = stationName.toLowerCase();
  const theme = lower.includes("city")
    ? brandThemes.city
    : lower.includes("eko")
      ? brandThemes.eko
      : null;

  if (!theme) {
    return {
      mode: "light",
      style: {
        "--brand-primary": "#9a4a2e",
        "--brand-secondary": "#3b5b78",
        "--brand-soft": "#f4ece8",
        "--brand-canvas": "#f7f6f3",
        "--brand-card": "#fcfbf9",
        "--brand-card-alt": "#f1eee8",
        "--brand-ink": "#27272a",
        "--brand-muted": "#6b6b70",
        "--brand-border": "#e6e4df",
        "--brand-cta-bg": "#9a4a2e",
        "--brand-cta-ink": "#ffffff",
      } as CSSProperties,
    };
  }

  return {
    mode: theme.mode,
    style: {
      "--brand-primary": theme.primary,
      "--brand-secondary": theme.secondary,
      "--brand-soft": theme.soft,
      "--brand-canvas": theme.canvas,
      "--brand-card": theme.card,
      "--brand-card-alt": theme.cardAlt,
      "--brand-ink": theme.ink,
      "--brand-muted": theme.muted,
      "--brand-border": theme.border,
      "--brand-cta-bg": theme.ctaBg,
      "--brand-cta-ink": theme.ctaInk,
    } as CSSProperties,
  };
}

/**
 * Unlock checkout combining VIP passes, coin packs, and local payment rails
 * in a compact, brand-adaptive modal.
 */
export function ContentUnlockDialog({
  open,
  onOpenChange,
  poster,
  contentTitle,
  stationName,
  episodeNumber,
  freeThrough,
  description,
  balanceCoins = 0,
  onConfirm,
  onDismiss,
}: ContentUnlockDialogProps) {
  const [selection, setSelection] = useState<Selection>({
    kind: "vip",
    id: vipPlans[1]?.id ?? vipPlans[0]!.id,
  });
  const [selectedPay, setSelectedPay] = useState(paymentMethods[0]!.id);

  const { mode, style: brandVars } = resolveStationStyle(stationName);
  const isDark = mode === "dark";

  const heading =
    episodeNumber != null
      ? `Unlock Episode ${episodeNumber}`
      : `Unlock ${contentTitle}`;

  const body =
    description ??
    (episodeNumber != null && freeThrough != null
      ? `${contentTitle} · First ${freeThrough} episodes free on ${stationName}`
      : `${contentTitle} · Stream in full on ${stationName}`);

  const activeVip =
    selection.kind === "vip"
      ? (vipPlans.find((plan) => plan.id === selection.id) ?? vipPlans[0]!)
      : null;
  const activePack =
    selection.kind === "coins"
      ? (coinPacks.find((pack) => pack.id === selection.id) ?? coinPacks[0]!)
      : null;

  const payAmount = activeVip
    ? formatNaira(activeVip.priceNaira)
    : formatNaira(activePack!.priceNaira);

  const ctaLabel = activeVip
    ? `Get ${activeVip.name} · ${payAmount}`
    : `Top Up ${activePack!.coins + (activePack!.bonusCoins ?? 0)} Coins · ${payAmount}`;

  function close() {
    onDismiss?.();
    onOpenChange(false);
  }

  function complete() {
    if (activeVip) {
      toast.success(
        `${activeVip.name} selected · ${formatNaira(activeVip.priceNaira)}`,
      );
    } else if (activePack) {
      const total = activePack.coins + (activePack.bonusCoins ?? 0);
      toast.success(`${total} coins · ${formatNaira(activePack.priceNaira)}`);
    }
    onConfirm?.();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        overlayClassName="bg-black/60 supports-backdrop-filter:backdrop-blur-sm"
        className="max-h-[min(92dvh,800px)] gap-0 overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-card)] p-0 text-[var(--brand-ink)] shadow-[0_28px_70px_-24px_rgba(0,0,0,0.5)] ring-0 sm:max-w-[640px] [&_[data-slot=dialog-close]]:top-3.5 [&_[data-slot=dialog-close]]:right-3.5 [&_[data-slot=dialog-close]]:rounded-full [&_[data-slot=dialog-close]]:text-[var(--brand-muted)] hover:[&_[data-slot=dialog-close]]:bg-[var(--brand-card-alt)] hover:[&_[data-slot=dialog-close]]:text-[var(--brand-ink)]"
        style={brandVars}
      >
        {/* Top Context & Coin Balance Strip */}
        <div
          className="relative border-b border-[var(--brand-border)] px-5 py-4 sm:px-6"
          style={{
            background: isDark
              ? "radial-gradient(ellipse 85% 90% at 15% 0%, color-mix(in oklab, var(--brand-primary) 16%, transparent), transparent 65%), var(--brand-card)"
              : "radial-gradient(ellipse 85% 90% at 15% 0%, color-mix(in oklab, var(--brand-primary) 10%, transparent), transparent 65%), var(--brand-soft)",
          }}
        >
          <div className="flex items-center gap-3.5 pr-8">
            {poster ? (
              <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-[var(--brand-border)] bg-black shadow-xs">
                <MediaImage
                  src={poster}
                  alt={contentTitle}
                  fill
                  className="object-cover"
                  sizes="48px"
                />
              </div>
            ) : null}

            <div className="min-w-0 flex-1">
              <DialogHeader className="gap-0.5 text-left">
                <DialogTitle className="font-display truncate text-xl font-bold tracking-tight text-[var(--brand-ink)] sm:text-2xl">
                  {heading}
                </DialogTitle>
                <DialogDescription className="truncate text-xs text-[var(--brand-muted)]">
                  {body}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-border)] bg-[var(--brand-card)] px-2.5 py-0.5 font-medium text-[var(--brand-muted)]">
                  Price:
                  <span className="inline-block size-2 rounded-full bg-[var(--brand-secondary)]" />
                  <strong className="font-semibold text-[var(--brand-ink)]">
                    {unlockEpisodeCostCoins} coins
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-border)] bg-[var(--brand-card)] px-2.5 py-0.5 font-medium text-[var(--brand-muted)]">
                  Balance:
                  <span className="inline-block size-2 rounded-full bg-[var(--brand-primary)]" />
                  <strong className="font-semibold text-[var(--brand-ink)]">
                    {balanceCoins} coins
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="space-y-5 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {/* 1. VIP Pass Section */}
          <section className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Crown
                  className="size-4 text-[var(--brand-secondary)]"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-bold tracking-tight text-[var(--brand-ink)]">
                  VIP Unlimited Access
                </h3>
              </div>
              <p className="text-[11px] text-[var(--brand-muted)]">
                Auto-renew · Cancel anytime
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {vipPlans.map((plan, index) => {
                const active =
                  selection.kind === "vip" && selection.id === plan.id;
                const featured = index === 1;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelection({ kind: "vip", id: plan.id })}
                    className={cn(
                      "group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-3.5 text-left transition duration-200",
                      active
                        ? "border-[var(--brand-primary)] shadow-md ring-2 ring-[var(--brand-primary)]/25"
                        : "border-[var(--brand-border)] hover:-translate-y-0.5 hover:border-[var(--brand-primary)]/50",
                    )}
                    style={{
                      background: isDark
                        ? featured || active
                          ? "linear-gradient(145deg, color-mix(in oklab, var(--brand-secondary) 18%, var(--brand-card-alt)) 0%, var(--brand-card) 65%, color-mix(in oklab, var(--brand-primary) 14%, var(--brand-card)) 100%)"
                          : "linear-gradient(145deg, var(--brand-card-alt) 0%, var(--brand-card) 100%)"
                        : featured || active
                          ? "linear-gradient(145deg, color-mix(in oklab, var(--brand-secondary) 16%, #ffffff) 0%, var(--brand-soft) 65%, #ffffff 100%)"
                          : "linear-gradient(145deg, var(--brand-card-alt) 0%, #ffffff 100%)",
                    }}
                  >
                    {/* Subtle watermark */}
                    <Crown
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-2 -bottom-2 size-12 text-[var(--brand-secondary)] opacity-10 transition-transform duration-300 group-hover:scale-110"
                    />

                    {/* Top row: Active check + Plan name + discount pill */}
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span
                          className={cn(
                            "inline-flex size-4 shrink-0 items-center justify-center rounded-full border transition",
                            active
                              ? "border-transparent"
                              : "border-[var(--brand-border)] bg-[var(--brand-card)]",
                          )}
                          style={
                            active
                              ? {
                                  backgroundColor: "var(--brand-primary)",
                                  color: "var(--brand-cta-ink)",
                                }
                              : undefined
                          }
                          aria-hidden="true"
                        >
                          {active ? (
                            <Check className="size-2.5 stroke-[3]" />
                          ) : null}
                        </span>
                        <p className="truncate text-xs font-bold text-[var(--brand-ink)]">
                          {plan.name}
                        </p>
                      </div>
                      {plan.discountLabel ? (
                        <span
                          className="shrink-0 rounded-full px-2 py-0.5 text-[9px] font-extrabold tracking-wide uppercase"
                          style={
                            featured
                              ? {
                                  backgroundColor: "var(--brand-secondary)",
                                  color: "#141413",
                                }
                              : {
                                  backgroundColor: "var(--brand-primary)",
                                  color: "var(--brand-cta-ink)",
                                }
                          }
                        >
                          {plan.discountLabel}
                        </span>
                      ) : null}
                    </div>

                    {/* Price */}
                    <div className="mt-2.5 flex items-baseline gap-1.5">
                      <span className="font-display text-2xl leading-none font-bold tracking-tight text-[var(--brand-ink)]">
                        {formatNaira(plan.priceNaira)}
                      </span>
                      {plan.originalNaira ? (
                        <span className="text-[11px] text-[var(--brand-muted)] line-through">
                          {formatNaira(plan.originalNaira)}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--brand-muted)]">
                      {plan.period}
                    </p>

                    {/* Bottom perks */}
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--brand-border)]/70 pt-2 text-[10px] font-medium text-[var(--brand-muted)]">
                      <span className="inline-flex items-center gap-1 truncate">
                        <Sparkles className="size-3 shrink-0 text-[var(--brand-secondary)]" />
                        <span className="truncate">{plan.perks[0]}</span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1">
                        <Tv className="size-3 text-[var(--brand-primary)]" />
                        {plan.perks[1] ?? "HD"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Top Up Coins Section */}
          <section className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Coins
                  className="size-4 text-[var(--brand-secondary)]"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-bold tracking-tight text-[var(--brand-ink)]">
                  Top Up Coins
                </h3>
              </div>
              <p className="text-[11px] text-[var(--brand-muted)]">
                {unlockEpisodeCostCoins} coins per episode
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {coinPacks.map((pack) => {
                const active =
                  selection.kind === "coins" && selection.id === pack.id;
                const total = pack.coins + (pack.bonusCoins ?? 0);
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => setSelection({ kind: "coins", id: pack.id })}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition duration-150",
                      active
                        ? "border-[var(--brand-primary)] bg-[var(--brand-soft)] ring-1 ring-[var(--brand-primary)]/30"
                        : "border-[var(--brand-border)] bg-[var(--brand-card-alt)]/60 hover:border-[var(--brand-primary)]/45 hover:bg-[var(--brand-card-alt)]",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={cn(
                          "inline-flex size-8 shrink-0 items-center justify-center rounded-full border transition",
                          active
                            ? "border-[var(--brand-primary)]/30 bg-[var(--brand-card)] text-[var(--brand-secondary)]"
                            : "border-[var(--brand-border)] bg-[var(--brand-card)] text-[var(--brand-secondary)]",
                        )}
                      >
                        <Coins className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold tracking-tight text-[var(--brand-ink)]">
                            {total.toLocaleString()} coins
                          </span>
                          {pack.bonusLabel ? (
                            <span
                              className="rounded-full px-1.5 py-0.5 text-[9px] font-bold"
                              style={{
                                backgroundColor: "var(--brand-secondary)",
                                color: "#141413",
                              }}
                            >
                              {pack.bonusLabel}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[11px] text-[var(--brand-muted)]">
                          {pack.bonusCoins
                            ? `${pack.coins.toLocaleString()} + ${pack.bonusCoins.toLocaleString()} bonus`
                            : "Standard pack"}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-display text-base font-bold tracking-tight text-[var(--brand-ink)]">
                        {formatNaira(pack.priceNaira)}
                      </span>
                      <span
                        className={cn(
                          "inline-flex size-4 items-center justify-center rounded-full border transition",
                          active
                            ? "border-transparent"
                            : "border-[var(--brand-border)] bg-[var(--brand-card)]",
                        )}
                        style={
                          active
                            ? {
                                backgroundColor: "var(--brand-primary)",
                                color: "var(--brand-cta-ink)",
                              }
                            : undefined
                        }
                        aria-hidden="true"
                      >
                        {active ? (
                          <Check className="size-2.5 stroke-[3]" />
                        ) : null}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Payment Methods */}
          <section className="space-y-2">
            <p className="text-xs font-semibold text-[var(--brand-ink)]">
              Payment Method
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {paymentMethods.map((method) => {
                const active = method.id === selectedPay;
                const Icon = paymentIcons[method.id] ?? CreditCard;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setSelectedPay(method.id)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition",
                      active
                        ? "border-[var(--brand-primary)] bg-[var(--brand-soft)] text-[var(--brand-ink)] ring-1 ring-[var(--brand-primary)]/30"
                        : "border-[var(--brand-border)] bg-[var(--brand-card)] text-[var(--brand-muted)] hover:border-[var(--brand-primary)]/40 hover:text-[var(--brand-ink)]",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        active
                          ? "text-[var(--brand-primary)]"
                          : "text-[var(--brand-muted)]",
                      )}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--brand-ink)]">
                        {method.label}
                      </p>
                      <p className="truncate text-[10px] text-[var(--brand-muted)]">
                        {method.hint}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Action Footer */}
          <div className="space-y-2 pt-0.5">
            <button
              type="button"
              onClick={complete}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full text-sm font-bold tracking-wide shadow-md transition hover:opacity-92 active:scale-[0.99]"
              style={{
                backgroundColor: "var(--brand-cta-bg)",
                color: "var(--brand-cta-ink)",
              }}
            >
              <Play className="size-3.5 fill-current" />
              {ctaLabel}
            </button>
            <button
              type="button"
              onClick={close}
              className="w-full py-1 text-center text-xs font-medium text-[var(--brand-muted)] transition hover:text-[var(--brand-ink)]"
            >
              Maybe later
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
