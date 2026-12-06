import { describe, expect, it } from "vitest";
import { navigationFor } from "@/lib/cms/navigation";
import type { PermissionKey } from "@/server/auth/permissions";

function labels(canSee: (permission: PermissionKey) => boolean) {
  return navigationFor(canSee).flatMap((group) =>
    group.items.map((item) => item.label),
  );
}

describe("navigationFor()", () => {
  it("shows a super admin every desk", () => {
    expect(labels(() => true)).toEqual([
      "Dashboard",
      "Content",
      "Media",
      "Homepage",
      "Categories",
      "Rights",
      "Orders",
      "Subscriptions",
      "Plans",
      "Refunds",
      "Reconciliation",
      "Users",
      "Support",
      "Reports",
      "Roles",
      "Audit log",
      "Settings",
      "System",
    ]);
  });

  it("gives an editor the catalogue and hides empty commerce", () => {
    const visible = labels(
      (permission) =>
        permission === "content.read" ||
        permission === "content.update" ||
        permission === "media.upload" ||
        permission === "homepage.manage" ||
        permission === "category.manage",
    );
    expect(visible).toEqual([
      "Dashboard",
      "Content",
      "Media",
      "Homepage",
      "Categories",
      "Rights",
    ]);
  });

  it("gives support users, support tools, and orders", () => {
    const visible = labels(
      (permission) =>
        permission === "user.view" ||
        permission === "support.view" ||
        permission === "order.view",
    );
    expect(visible).toEqual([
      "Dashboard",
      "Orders",
      "Subscriptions",
      "Users",
      "Support",
    ]);
  });

  it("withholds role assignment from a platform admin", () => {
    const visible = labels((permission) => permission !== "role.assign");
    expect(visible).toContain("Audit log");
    expect(visible).toContain("Settings");
    expect(visible).not.toContain("Roles");
  });
});
