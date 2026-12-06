import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/cms/slug";

describe("slugify", () => {
  it("strips accents and spaces", () => {
    expect(slugify("Sàáré")).toBe("saare");
    expect(slugify("The Port")).toBe("the-port");
  });

  it("drops punctuation", () => {
    expect(slugify("AJÉ!")).toBe("aje");
  });
});
