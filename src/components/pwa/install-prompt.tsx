"use client";

import { useEffect, useSyncExternalStore } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Share, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PWA_ENGAGED_MS,
  PWA_INSTALLED_KEY,
  PWA_SEEN_KEY,
  PWA_SNOOZE_KEY,
  PWA_SNOOZE_MS,
  PWA_VISITS_KEY,
  canOfferInstall,
  isCmsPath,
  isInstallSnoozed,
  readSeenPaths,
  recordPageView,
} from "@/lib/pwa";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

declare global {
  interface Window {
    __tasiriInstallPrompt?: BeforeInstallPromptEvent;
  }
}

function isIosDevice() {
  const ua = window.navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua)) return true;
  return (
    window.navigator.platform === "MacIntel" &&
    window.navigator.maxTouchPoints > 1
  );
}

function isRunningInstalled() {
  if (window.localStorage.getItem(PWA_INSTALLED_KEY) === "1") return true;
  return window.matchMedia("(display-mode: standalone)").matches;
}

function readVisits() {
  const visits = Number(window.localStorage.getItem(PWA_VISITS_KEY) ?? "0");
  return Number.isFinite(visits) ? visits : 0;
}

const DWELL_START_KEY = "tasiri-pwa-dwell-start";
const CHANGE_EVENT = "tasiri-pwa-change";

type InstallSnapshot = {
  visits: number;
  dwellReached: boolean;
  snoozed: boolean;
  installed: boolean;
  ios: boolean;
  hasPrompt: boolean;
};

const CLOSED_SNAPSHOT: InstallSnapshot = {
  visits: 0,
  dwellReached: false,
  snoozed: true,
  installed: true,
  ios: false,
  hasPrompt: false,
};

let snapshot = CLOSED_SNAPSHOT;

function notifyInstallStore() {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function readDwellReached() {
  const started = Number(window.sessionStorage.getItem(DWELL_START_KEY) ?? "0");
  return started > 0 && Date.now() - started >= PWA_ENGAGED_MS;
}

function readSnapshot() {
  const next: InstallSnapshot = {
    visits: readVisits(),
    dwellReached: readDwellReached(),
    snoozed: isInstallSnoozed(
      Number(window.localStorage.getItem(PWA_SNOOZE_KEY) ?? "0"),
      Date.now(),
    ),
    installed: isRunningInstalled(),
    ios: isIosDevice(),
    hasPrompt: Boolean(window.__tasiriInstallPrompt),
  };
  if (
    snapshot.visits === next.visits &&
    snapshot.dwellReached === next.dwellReached &&
    snapshot.snoozed === next.snoozed &&
    snapshot.installed === next.installed &&
    snapshot.ios === next.ios &&
    snapshot.hasPrompt === next.hasPrompt
  ) {
    return snapshot;
  }
  snapshot = next;
  return snapshot;
}

function subscribe(onChange: () => void) {
  const onInstallPrompt = (event: Event) => {
    event.preventDefault();
    window.__tasiriInstallPrompt = event as BeforeInstallPromptEvent;
    onChange();
  };
  const onInstalled = () => {
    window.localStorage.setItem(PWA_INSTALLED_KEY, "1");
    window.__tasiriInstallPrompt = undefined;
    onChange();
  };

  window.addEventListener("beforeinstallprompt", onInstallPrompt);
  window.addEventListener("appinstalled", onInstalled);
  window.addEventListener("tasiri-install-ready", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("beforeinstallprompt", onInstallPrompt);
    window.removeEventListener("appinstalled", onInstalled);
    window.removeEventListener("tasiri-install-ready", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function InstallPrompt() {
  const pathname = usePathname();
  const { visits, dwellReached, snoozed, installed, ios, hasPrompt } =
    useSyncExternalStore(subscribe, readSnapshot, () => CLOSED_SNAPSHOT);

  useEffect(() => {
    if (isCmsPath(pathname)) return;

    const recorded = recordPageView({
      pathname,
      seenPaths: readSeenPaths(window.sessionStorage.getItem(PWA_SEEN_KEY)),
      visits: readVisits(),
    });
    if (!recorded.counted) return;

    window.sessionStorage.setItem(
      PWA_SEEN_KEY,
      JSON.stringify(recorded.seenPaths),
    );
    window.localStorage.setItem(PWA_VISITS_KEY, String(recorded.visits));
    notifyInstallStore();
  }, [pathname]);

  useEffect(() => {
    if (isCmsPath(pathname)) return;

    const existing = Number(
      window.sessionStorage.getItem(DWELL_START_KEY) ?? "0",
    );
    const started = existing || Date.now();
    if (!existing) {
      window.sessionStorage.setItem(DWELL_START_KEY, String(started));
    }

    const remaining = Math.max(0, PWA_ENGAGED_MS - (Date.now() - started));
    const timeout = window.setTimeout(notifyInstallStore, remaining);
    return () => window.clearTimeout(timeout);
  }, [pathname]);

  function snooze() {
    window.localStorage.setItem(
      PWA_SNOOZE_KEY,
      String(Date.now() + PWA_SNOOZE_MS),
    );
    notifyInstallStore();
  }

  async function install() {
    const event = window.__tasiriInstallPrompt;
    if (!event) return;
    window.__tasiriInstallPrompt = undefined;
    notifyInstallStore();
    await event.prompt();
    const choice = await event.userChoice;
    if (choice.outcome === "accepted") {
      window.localStorage.setItem(PWA_INSTALLED_KEY, "1");
      notifyInstallStore();
      return;
    }
    snooze();
  }

  const open = canOfferInstall({
    visits,
    dwellReached,
    snoozed,
    installed,
    cms: isCmsPath(pathname),
    hasPrompt,
    ios,
  });

  if (!open) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4">
      <div
        role="dialog"
        aria-labelledby="pwa-install-title"
        className="border-hairline bg-linen pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border p-3 shadow-[0_12px_40px_rgba(39,39,42,0.14)]"
      >
        <Image
          src="/icons/icon-192.png"
          alt=""
          width={48}
          height={48}
          className="size-12 shrink-0 rounded-xl"
        />
        <div className="min-w-0 flex-1">
          <p id="pwa-install-title" className="text-ink text-sm font-semibold">
            {ios ? "Add Tasiri House" : "Install Tasiri House"}
          </p>
          <p className="text-slate mt-0.5 text-xs leading-snug">
            {ios ? (
              <>
                Tap{" "}
                <Share
                  className="inline size-3 align-[-1px]"
                  aria-hidden="true"
                />{" "}
                Share, then Add to Home Screen.
              </>
            ) : (
              "Open it from your home screen, like an app."
            )}
          </p>
        </div>
        {hasPrompt ? (
          <Button type="button" size="sm" onClick={() => void install()}>
            Install
          </Button>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Not now"
          onClick={snooze}
        >
          <X />
        </Button>
      </div>
    </div>
  );
}
