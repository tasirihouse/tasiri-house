import { describe, expect, it } from "vitest";
import { brandAccess } from "@/lib/cms/brand-access";

const brands = [
  { id: "eko", slug: "eko", name: "EKO TV" },
  { id: "city", slug: "city", name: "The City TV" },
];

describe("brandAccess()", () => {
  it("lets a global grant see every station and defaults to all", () => {
    const access = brandAccess([{ brandId: null }], brands);
    expect(access.locked).toBe(false);
    expect(access.defaultScope).toBe("all");
    expect(access.options.map((option) => option.slug)).toEqual([
      "all",
      "eko",
      "city",
    ]);
  });

  it("locks an editor to their station", () => {
    const access = brandAccess([{ brandId: "eko" }], brands);
    expect(access.locked).toBe(true);
    expect(access.defaultScope).toBe("eko");
    expect(access.options).toEqual([{ slug: "eko", label: "EKO TV" }]);
  });

  it("lets a dual-station grant switch stations without All", () => {
    const access = brandAccess(
      [{ brandId: "eko" }, { brandId: "city" }],
      brands,
    );
    expect(access.locked).toBe(false);
    expect(access.options.map((option) => option.slug)).toEqual([
      "eko",
      "city",
    ]);
  });
});
