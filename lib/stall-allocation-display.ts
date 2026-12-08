import { BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL } from "@/lib/stall-layout-download";
import type { StallFabricationSpec, StallFabricationWallSpec } from "@/lib/types";

export const STALL_SUPPORT_PHONE_DISPLAY = "70220 43091";
export const STALL_SUPPORT_PHONE_HREF = "tel:+917022043091";

/** Size modifier for `.cu-stall-id` (see `app/globals.css`). */
export type StallIdentifierSizeClass =
  | "cu-stall-id--short"
  | "cu-stall-id--compact"
  | "cu-stall-id--moderate"
  | "cu-stall-id--long"
  | "cu-stall-id--extended";

/**
 * Length-aware size modifier for prominent stall identifiers (no truncation).
 * Short labels such as "SP 15": 48px mobile, 60px from sm breakpoint.
 */
export function stallIdentifierTypographyClass(identifier: string): StallIdentifierSizeClass {
  const len = identifier.trim().length;
  if (len <= 5) return "cu-stall-id--short";
  if (len <= 8) return "cu-stall-id--compact";
  if (len <= 12) return "cu-stall-id--moderate";
  if (len <= 18) return "cu-stall-id--long";
  return "cu-stall-id--extended";
}

export function formatStallSizeLine(spec: StallFabricationSpec): string {
  return `${spec.stallSizeOption} · ${spec.dimensionsLabel} (${spec.areaLabel})`;
}

export function formatFabricationWallDimension(wall: StallFabricationWallSpec): string {
  const dims = `${wall.widthFt} ft × ${wall.heightFt} ft`;
  if (wall.quantity > 1) {
    return `${dims} (${wall.quantity} walls)`;
  }
  return dims;
}

export { BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL };