import { describe, expect, it } from "vitest";

import {
  BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL,
  STALL_SUPPORT_PHONE_HREF,
  stallIdentifierTypographyClass,
} from "@/lib/stall-allocation-display";

describe("stall allocation display", () => {
  it("uses the canonical public PDF URL", () => {
    expect(BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL).toBe(
      "https://careeruttsav.in/downloads/Career-Uttsav-Bengaluru-2026-Stall-Layout.pdf"
    );
  });

  it("uses the FUEL INDIA telephone link", () => {
    expect(STALL_SUPPORT_PHONE_HREF).toBe("tel:+917022043091");
  });

  it("uses large dominant typography for short identifiers (Option B proportions)", () => {
    expect(stallIdentifierTypographyClass("SP 15")).toContain("text-5xl");
    expect(stallIdentifierTypographyClass("SP 15")).toContain("sm:text-[3.75rem]");
    expect(stallIdentifierTypographyClass("UP/PP 1")).toContain("text-4xl");
    expect(stallIdentifierTypographyClass("VERY-LONG-CUSTOM-ID-123")).toContain("text-xl");
  });
});