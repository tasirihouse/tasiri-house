import { describe, expect, it } from "vitest";
import { isTitleStatus, permissionForStatus } from "@/lib/cms/title-status";

describe("title status", () => {
  it("gates publish and archive separately from edits", () => {
    expect(permissionForStatus("DRAFT")).toBe("content.update");
    expect(permissionForStatus("IN_REVIEW")).toBe("content.update");
    expect(permissionForStatus("SCHEDULED")).toBe("content.publish");
    expect(permissionForStatus("PUBLISHED")).toBe("content.publish");
    expect(permissionForStatus("ARCHIVED")).toBe("content.archive");
  });

  it("rejects unknown statuses", () => {
    expect(isTitleStatus("PUBLISHED")).toBe(true);
    expect(isTitleStatus("LIVE")).toBe(false);
  });
});
