import { describe, expect, it } from "vitest";
import {
  canOfferInstall,
  isCmsPath,
  isInstallSnoozed,
  readSeenPaths,
  recordPageView,
} from "@/lib/pwa";

describe("install prompt eligibility", () => {
  it("skips the CMS", () => {
    expect(isCmsPath("/cms")).toBe(true);
    expect(isCmsPath("/cms/staff")).toBe(true);
    expect(isCmsPath("/")).toBe(false);
    expect(isCmsPath("/eko")).toBe(false);
  });

  it("counts a public page once per session and ignores CMS routes", () => {
    const first = recordPageView({ pathname: "/", seenPaths: [], visits: 0 });
    expect(first).toEqual({ seenPaths: ["/"], visits: 1, counted: true });

    const again = recordPageView({
      pathname: "/",
      seenPaths: first.seenPaths,
      visits: first.visits,
    });
    expect(again.counted).toBe(false);
    expect(again.visits).toBe(1);

    const cms = recordPageView({
      pathname: "/cms/staff",
      seenPaths: first.seenPaths,
      visits: first.visits,
    });
    expect(cms.counted).toBe(false);
  });

  it("offers install after a second page view, a 30s dwell, and not while snoozed", () => {
    const base = {
      visits: 1,
      dwellReached: false,
      snoozed: false,
      installed: false,
      cms: false,
      hasPrompt: true,
      ios: false,
    };

    expect(canOfferInstall(base)).toBe(false);
    expect(canOfferInstall({ ...base, visits: 2 })).toBe(true);
    expect(canOfferInstall({ ...base, dwellReached: true })).toBe(true);
    expect(canOfferInstall({ ...base, visits: 2, snoozed: true })).toBe(false);
    expect(canOfferInstall({ ...base, visits: 2, cms: true })).toBe(false);
    expect(canOfferInstall({ ...base, visits: 2, installed: true })).toBe(
      false,
    );
    expect(
      canOfferInstall({ ...base, dwellReached: true, hasPrompt: false }),
    ).toBe(false);
    expect(
      canOfferInstall({
        ...base,
        dwellReached: true,
        hasPrompt: false,
        ios: true,
      }),
    ).toBe(true);
  });

  it("treats a future snooze timestamp as hidden", () => {
    expect(isInstallSnoozed(2_000, 1_000)).toBe(true);
    expect(isInstallSnoozed(1_000, 2_000)).toBe(false);
    expect(isInstallSnoozed(Number.NaN, 1_000)).toBe(false);
  });

  it("ignores corrupt seen-path storage", () => {
    expect(readSeenPaths(null)).toEqual([]);
    expect(readSeenPaths("not-json")).toEqual([]);
    expect(readSeenPaths('["/","/eko",1]')).toEqual(["/", "/eko"]);
  });
});
