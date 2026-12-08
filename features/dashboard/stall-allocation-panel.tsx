"use client";

import { Download } from "lucide-react";

import {
  BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL,
  STALL_SUPPORT_PHONE_DISPLAY,
  STALL_SUPPORT_PHONE_HREF,
  stallIdentifierTileMinHeight,
  stallIdentifierTypographyClass,
} from "@/lib/stall-allocation-display";
import type { PartnerStallAllocation } from "@/lib/types";

export function StallAllocationPanel({
  stallAllocations,
  stallLabel,
}: {
  stallAllocations: PartnerStallAllocation[];
  stallLabel: string;
}) {
  if (stallAllocations.length === 0) {
    return (
      <div className="mt-6 max-w-3xl rounded-2xl border border-line bg-white p-4 sm:p-5">
        <p className="text-xs font-extrabold uppercase tracking-wide text-ink-muted">
          {stallLabel}
        </p>
        <p className="mt-2 text-sm font-medium text-ink-muted">
          Stall allocation pending — we will update this once your stall is confirmed.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 max-w-3xl rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:gap-6 md:divide-x md:divide-line">
        <div className="md:pr-5">
          <p className="text-xs font-extrabold uppercase tracking-wide text-ink-muted">
            {stallLabel}
          </p>
          <div
            className={
              stallAllocations.length === 1
                ? "mt-3 grid max-w-[11rem] grid-cols-1 gap-3"
                : "mt-3 grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))] sm:max-w-md"
            }
          >
            {stallAllocations.map((stall) => (
              <div
                key={stall.identifierKey}
                className={`grid ${stallIdentifierTileMinHeight(stall.identifier)} w-full max-w-[11rem] place-items-center rounded-2xl border border-line bg-paper px-2 py-2 text-center shadow-sm`}
              >
                <span
                  className={`break-all font-display font-bold text-cu-red ${stallIdentifierTypographyClass(stall.identifier)}`}
                >
                  {stall.identifier}
                </span>
              </div>
            ))}
          </div>
          <a
            href={BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-cu-red hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Download className="h-4 w-4 shrink-0" />
            Download Stall Layout
          </a>
        </div>

        <div className="md:pl-5">
          <p className="text-xs font-extrabold uppercase tracking-wide text-ink-muted">
            Need Additional Support?
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            For fabrication, flex printing, or any custom requirements (charged at actuals),
            connect with:
          </p>
          <p className="mt-3 text-sm font-bold text-ink">FUEL INDIA – Mr. Rakesh</p>
          <a
            href={STALL_SUPPORT_PHONE_HREF}
            className="mt-1 inline-block text-lg font-bold text-cu-red hover:underline"
          >
            {STALL_SUPPORT_PHONE_DISPLAY}
          </a>
        </div>
      </div>
    </div>
  );
}