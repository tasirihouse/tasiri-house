import { describe, expect, it } from "vitest";
import { dashboardKind } from "@/lib/cms/dashboard-kind";
import type { PermissionKey } from "@/server/auth/permissions";

function has(permissions: PermissionKey[]) {
  return (permission: PermissionKey) => permissions.includes(permission);
}

describe("dashboardKind()", () => {
  it("puts a super admin on the operations desk", () => {
    expect(dashboardKind(() => true)).toBe("operations");
  });

  it("puts a platform admin on operations without role assignment", () => {
    expect(dashboardKind((permission) => permission !== "role.assign")).toBe(
      "operations",
    );
  });

  it("puts an editor on the catalogue desk even if they can view reports", () => {
    expect(
      dashboardKind(has(["content.update", "media.upload", "report.view"])),
    ).toBe("editorial");
  });

  it("puts support on viewer lookup ahead of orders", () => {
    expect(
      dashboardKind(has(["user.view", "support.view", "order.view"])),
    ).toBe("support");
  });

  it("puts finance on the commerce desk", () => {
    expect(
      dashboardKind(
        has(["order.view", "refund.issue", "report.view", "report.export"]),
      ),
    ).toBe("finance");
  });
});
