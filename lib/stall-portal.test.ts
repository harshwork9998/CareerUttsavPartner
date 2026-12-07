import { describe, expect, it } from "vitest";

import { buildEventPackageSummaries } from "@/lib/partner-event-config";
import { BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL } from "@/lib/stall-layout-download";
import type { Partner } from "@/lib/types";

describe("partner portal stall sync", () => {
  it("exposes stall allocations on package summaries and canonical PDF URL", () => {
    const partner: Partner = {
      id: "p1",
      name: "Demo",
      city: "Bangalore",
      state: "KA",
      eventIds: ["evt-001"],
      stage: "Confirmed",
      eventPartnerships: [
        {
          eventId: "evt-001",
          deliverables: [
            {
              id: "d1",
              key: "stallSize",
              label: "Stall",
              included: true,
              option: "6 (3x2)",
            },
          ],
          seminarSlotCount: 0,
          stallAllocations: [
            {
              identifier: "EP5",
              identifierKey: "ep5",
              resolvedStallSizeOption: "6 (3x2)",
            },
          ],
        },
      ],
    };
    const packages = buildEventPackageSummaries(
      partner.eventPartnerships ?? [],
      [],
      [
        {
          id: "evt-001",
          title: "Bengaluru",
          city: "Bangalore",
          startDate: "2026-12-19",
          endDate: "2026-12-20",
          seminars: [],
        },
      ]
    );
    expect(packages[0].stallAllocations?.[0].identifier).toBe("EP5");
    expect(BENGALURU_2026_STALL_LAYOUT_DOWNLOAD_URL).toContain(
      "Career-Uttsav-Bengaluru-2026-Stall-Layout.pdf"
    );
  });

  it("handles older API responses without stallAllocations", () => {
    const packages = buildEventPackageSummaries(
      [
        {
          eventId: "evt-001",
          deliverables: [
            {
              id: "d1",
              key: "stallSize",
              label: "Stall",
              included: true,
              option: "6 (3x2)",
            },
          ],
          seminarSlotCount: 0,
        },
      ],
      [],
      [
        {
          id: "evt-001",
          title: "Bengaluru",
          city: "Bangalore",
          startDate: "2026-12-19",
          endDate: "2026-12-20",
          seminars: [],
        },
      ]
    );
    expect(packages[0].stallAllocations).toBeUndefined();
    expect(packages[0].deliverables[0].option).toBe("6 (3x2)");
  });
});