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

  it("maps identifier length to explicit cu-stall-id size modifiers", () => {
    expect(stallIdentifierTypographyClass("SP 15")).toBe("cu-stall-id--short");
    expect(stallIdentifierTypographyClass("UP/PP 1")).toBe("cu-stall-id--compact");
    expect(stallIdentifierTypographyClass("VERY-LONG-CUSTOM-ID-123")).toBe("cu-stall-id--extended");
  });
});