import { describe, expect, it } from "vitest";

import { mergeDashboardPayload } from "@/lib/portal-dashboard-merge";
import { shouldApplyPatchResult } from "@/lib/portal-patch-sequence";
import type { Partner } from "@/lib/types";

function fasciaPartner(name: string): Partner {
  return {
    id: "partner-1",
    name: "University",
    city: "Bengaluru",
    state: "Karnataka",
    eventIds: ["evt-1"],
    stage: "confirmed",
    portalFasciaName: name,
    portalDocuments: [],
  } as Partner;
}

describe("dashboard concurrency", () => {
  it("rejects an older PATCH sequence after a newer save completed", () => {
    let applied = 0;
    expect(shouldApplyPatchResult(applied, 1)).toBe(true);
    applied = 1;
    expect(shouldApplyPatchResult(applied, 2)).toBe(true);
    applied = 2;
    expect(shouldApplyPatchResult(applied, 1)).toBe(false);
  });

  it("merge alone is last-writer-wins; clients must gate by patch sequence", () => {
    const baseline = {
      partner: fasciaPartner("Old Fascia"),
      packages: [],
      mustChangePassword: false,
    };
    const afterFast = mergeDashboardPayload(baseline, {
      ...baseline,
      partner: fasciaPartner("Fast Fascia"),
    });
    const afterSlow = mergeDashboardPayload(afterFast, {
      ...baseline,
      partner: fasciaPartner("Slow Fascia"),
    });
    expect(afterSlow.partner.portalFasciaName).toBe("Slow Fascia");
  });

  it("applies independent fields from sequential successful responses", () => {
    const baseline = {
      partner: fasciaPartner(""),
      packages: [],
      mustChangePassword: false,
    };
    const withFascia = mergeDashboardPayload(baseline, {
      ...baseline,
      partner: {
        ...baseline.partner,
        portalFasciaName: "Fascia A",
        portalWebsiteUrl: "",
      },
    });
    const withWebsite = mergeDashboardPayload(withFascia, {
      ...baseline,
      partner: {
        ...baseline.partner,
        portalFasciaName: "Fascia A",
        portalWebsiteUrl: "https://example.edu",
      },
    });
    expect(withWebsite.partner.portalFasciaName).toBe("Fascia A");
    expect(withWebsite.partner.portalWebsiteUrl).toBe("https://example.edu");
  });
});