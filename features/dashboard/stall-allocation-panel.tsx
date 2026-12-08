"use client";

import { Download, Phone } from "lucide-react";

import {
  BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL,
  STALL_SUPPORT_PHONE_DISPLAY,
  STALL_SUPPORT_PHONE_HREF,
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
      <div className="mt-6 max-w-3xl overflow-hidden rounded-[20px] border border-line bg-white px-6 py-6 sm:px-8">
        <p className="text-base font-semibold text-ink-muted">{stallLabel}</p>
        <p className="mt-2 text-sm font-medium text-ink-muted">
          Stall allocation pending — we will update this once your stall is confirmed.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 max-w-3xl overflow-hidden rounded-[20px] border border-line bg-white shadow-card">
      <section className="flex flex-col items-stretch justify-between gap-6 px-6 py-7 sm:flex-row sm:items-center sm:px-8">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold leading-6 text-ink-muted">{stallLabel}</h2>
          <div className="mt-1 flex min-w-0 flex-wrap items-baseline gap-x-6 gap-y-2">
            {stallAllocations.map((stall) => (
              <span
                key={stall.identifierKey}
                className={`break-all font-display text-cu-red ${stallIdentifierTypographyClass(stall.identifier)}`}
              >
                {stall.identifier}
              </span>
            ))}
          </div>
        </div>
        <a
          href={BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL}
          className="cu-btn-primary shrink-0 self-start sm:self-center"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Download className="h-5 w-5 shrink-0" aria-hidden />
          Download Stall Layout
        </a>
      </section>

      <section className="border-t border-line bg-paper-dim px-6 py-6 sm:px-8">
        <div className="flex flex-col gap-5 min-[520px]:flex-row min-[520px]:items-center min-[520px]:justify-between min-[520px]:gap-8">
          <div className="min-w-0 max-w-md">
            <h2 className="text-[17px] font-bold leading-6 text-ink">Need additional support?</h2>
            <p className="mt-1 text-[15px] leading-[1.53] text-ink-soft">
              Fabrication, flex printing or any custom requirements. Charged at actuals.
            </p>
          </div>
          <div className="min-w-0 shrink-0 min-[520px]:text-right">
            <p className="text-[15px] leading-[1.47] text-ink-soft">
              <span className="font-bold text-ink">Mr. Rakesh</span>, FUEL INDIA
            </p>
            <a
              href={STALL_SUPPORT_PHONE_HREF}
              className="mt-1 inline-flex min-h-11 items-center gap-2.5 text-[22px] font-bold leading-none text-cu-red hover:underline min-[520px]:justify-end"
            >
              <Phone className="h-5 w-5 shrink-0" aria-hidden />
              {STALL_SUPPORT_PHONE_DISPLAY}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}