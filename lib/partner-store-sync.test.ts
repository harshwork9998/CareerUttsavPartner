import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchAdminPartnerById = vi.fn();
const fetchAdminEvents = vi.fn();

vi.mock("@/lib/admin-api", () => ({
  fetchAdminPartnerById: (...args: unknown[]) => fetchAdminPartnerById(...args),
  fetchAdminEvents: (...args: unknown[]) => fetchAdminEvents(...args),
}));

vi.mock("@/lib/portal-perf-log", () => ({
  logPortalPerf: vi.fn(),
}));

import {
  reloadPartnerStoreFromSeed,
  syncPartnerFromAdmin,
} from "@/lib/partner-store";

describe("syncPartnerFromAdmin", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    reloadPartnerStoreFromSeed();
    fetchAdminEvents.mockResolvedValue([
      {
        id: "evt-001",
        name: "Career Uttsav Bangalore",
        city: "Bangalore",
        seminars: [],
      },
    ]);
  });

  it("upserts only the requested partner from Admin", async () => {
    fetchAdminPartnerById.mockResolvedValue({
      id: "partner-seed-1",
      name: "Synced Partner",
      portalLogin: "sync@test.edu",
      portalAuthVersion: 2,
      eventIds: ["evt-001"],
      eventPartnerships: [],
      seminarSlotAssignments: [],
      portalDocuments: [],
    });

    const partner = await syncPartnerFromAdmin("partner-seed-1");
    expect(partner?.name).toBe("Synced Partner");
    expect(fetchAdminPartnerById).toHaveBeenCalledWith("partner-seed-1");
    expect(fetchAdminPartnerById).toHaveBeenCalledTimes(1);
  });

  it("does not call full partner list endpoint", async () => {
    fetchAdminPartnerById.mockResolvedValue(null);
    await syncPartnerFromAdmin("missing-partner");
    expect(fetchAdminPartnerById).toHaveBeenCalledWith("missing-partner");
  });
});