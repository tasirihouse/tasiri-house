import { describe, expect, it } from "vitest";
import { can, canAnywhere, type Principal } from "@/server/auth/rbac";

function principal(
  overrides: Partial<Principal> & Pick<Principal, "grants">,
): Principal {
  return {
    userId: "user_1",
    status: "ACTIVE",
    ...overrides,
  };
}

describe("can()", () => {
  it("allows a global grant for any brand", () => {
    const p = principal({
      grants: [{ permission: "content.read", brandId: null }],
    });

    expect(can(p, "content.read", "brand_eko")).toBe(true);
    expect(can(p, "content.read", "brand_city")).toBe(true);
  });

  it("allows a brand-scoped grant only for its own brand", () => {
    const p = principal({
      grants: [{ permission: "content.update", brandId: "brand_eko" }],
    });

    expect(can(p, "content.update", "brand_eko")).toBe(true);
    expect(can(p, "content.update", "brand_city")).toBe(false);
  });

  it("refuses an EKO editor acting on City content", () => {
    const p = principal({
      grants: [
        { permission: "content.create", brandId: "brand_eko" },
        { permission: "content.update", brandId: "brand_eko" },
        { permission: "homepage.manage", brandId: "brand_eko" },
      ],
    });

    expect(can(p, "content.create", "brand_city")).toBe(false);
    expect(can(p, "homepage.manage", "brand_city")).toBe(false);
  });

  it("refuses a global-only permission when it only comes from a brand-scoped role", () => {
    const p = principal({
      grants: [{ permission: "role.assign", brandId: "brand_eko" }],
    });

    expect(can(p, "role.assign", "brand_eko")).toBe(false);
    expect(can(p, "role.assign")).toBe(false);
  });

  it("refuses a check with no brand when the user only has brand-scoped grants", () => {
    const p = principal({
      grants: [{ permission: "content.read", brandId: "brand_eko" }],
    });

    expect(can(p, "content.read")).toBe(false);
    expect(can(p, "content.read", null)).toBe(false);
  });

  it("treats a brand-scoped grant as enough to show a tool, and still refuses a global-only one", () => {
    const editor = principal({
      grants: [{ permission: "content.read", brandId: "brand_eko" }],
    });
    expect(can(editor, "content.read")).toBe(false);
    expect(canAnywhere(editor, "content.read")).toBe(true);

    const scopedAdmin = principal({
      grants: [{ permission: "role.assign", brandId: "brand_eko" }],
    });
    expect(canAnywhere(scopedAdmin, "role.assign")).toBe(false);
  });

  it("always refuses a suspended user", () => {
    const p = principal({
      status: "SUSPENDED",
      grants: [{ permission: "content.read", brandId: null }],
    });

    expect(can(p, "content.read", "brand_eko")).toBe(false);
    expect(can(p, "content.read")).toBe(false);
    expect(canAnywhere(p, "content.read")).toBe(false);
  });
});
