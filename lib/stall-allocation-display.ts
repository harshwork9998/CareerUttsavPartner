import { BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL } from "@/lib/stall-layout-download";

export const STALL_SUPPORT_PHONE_DISPLAY = "70220 43091";
export const STALL_SUPPORT_PHONE_HREF = "tel:+917022043091";

/**
 * Length-aware typography for prominent stall identifiers (no truncation, no tiles).
 * Targets ~48–60px for short labels such as "SP 15" on wide containers.
 */
export function stallIdentifierTypographyClass(identifier: string): string {
  const len = identifier.trim().length;
  if (len <= 5) {
    return "text-5xl sm:text-[3.75rem] font-extrabold leading-[1.13] tracking-[-0.02em]";
  }
  if (len <= 8) {
    return "text-4xl sm:text-5xl font-extrabold leading-[1.15] tracking-[-0.02em]";
  }
  if (len <= 12) {
    return "text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight";
  }
  if (len <= 18) {
    return "text-2xl sm:text-3xl font-bold leading-tight";
  }
  return "text-xl sm:text-2xl font-bold leading-snug";
}

export { BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL };