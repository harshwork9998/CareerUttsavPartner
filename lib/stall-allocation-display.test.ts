import { describe, expect, it } from "vitest";

import {
  BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL,
  STALL_SUPPORT_PHONE_HREF,
  formatFabricationWallDimension,
  formatStallSizeLine,
  stallIdentifierTypographyClass,
} from "@/lib/stall-allocation-display";
import type { StallFabricationSpec } from "@/lib/types";

const sampleFab: StallFabricationSpec = {
  stallSizeOption: "6 (3x2)",
  dimensionsLabel: "3 × 2 m",
  areaLabel: "6 m²",
  backWall: { label: "Back wall", widthFt: "10", heightFt: "8", quantity: 1 },
  sideWall: { label: "Side wall", widthFt: "6.5", heightFt: "8", quantity: 1 },
};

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

  it("formats stall size and wall lines for the metadata block", () => {
    expect(formatStallSizeLine(sampleFab)).toBe("6 (3x2) · 3 × 2 m (6 m²)");
    expect(formatFabricationWallDimension(sampleFab.backWall)).toBe("10 ft × 8 ft");
    expect(
      formatFabricationWallDimension({
        label: "Side walls",
        widthFt: "12.5",
        heightFt: "8",
        quantity: 2,
      })
    ).toBe("12.5 ft × 8 ft (2 walls)");
  });
});