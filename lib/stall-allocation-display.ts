import { BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL } from "@/lib/stall-layout-download";

export const STALL_SUPPORT_PHONE_DISPLAY = "70220 43091";
export const STALL_SUPPORT_PHONE_HREF = "tel:+917022043091";

/**
 * Length-aware typography for stall identifiers (no truncation).
 */
export function stallIdentifierTypographyClass(identifier: string): string {
  const len = identifier.trim().length;
  if (len <= 5) {
    return "text-[2rem] sm:text-[2.5rem] leading-none tracking-tight";
  }
  if (len <= 8) {
    return "text-[1.75rem] sm:text-[2.125rem] leading-none tracking-tight";
  }
  if (len <= 12) {
    return "text-xl sm:text-2xl leading-tight tracking-tight";
  }
  if (len <= 18) {
    return "text-lg sm:text-xl leading-tight";
  }
  return "text-base sm:text-lg leading-snug";
}

export function stallIdentifierTileMinHeight(identifier: string): string {
  const len = identifier.trim().length;
  if (len <= 12) return "min-h-[5.5rem]";
  return "min-h-[6.5rem]";
}

export { BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL };