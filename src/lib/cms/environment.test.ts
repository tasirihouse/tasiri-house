import { describe, expect, it } from "vitest";
import { cmsEnvironment, environmentLabel } from "@/lib/cms/environment";

describe("cmsEnvironment()", () => {
  it("labels localhost as local even when node is in production", () => {
    expect(
      cmsEnvironment({
        appUrl: "http://localhost:3008",
        nodeEnv: "production",
      }),
    ).toBe("local");
  });

  it("treats a Vercel preview as staging", () => {
    expect(
      cmsEnvironment({
        vercelEnv: "preview",
        appUrl: "https://tasiri.vercel.app",
        nodeEnv: "production",
      }),
    ).toBe("staging");
  });

  it("keeps a production deploy loud and short", () => {
    expect(
      environmentLabel(
        cmsEnvironment({
          vercelEnv: "production",
          appUrl: "https://tasiri.house",
          nodeEnv: "production",
        }),
      ),
    ).toBe("PRODUCTION");
  });
});
