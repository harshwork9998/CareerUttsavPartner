import { buildEventPackageSummaries, enrichSeminarSlotAssignments, resolveEventPartnerships } from "@/lib/partner-event-config";
import { getPartnerPortalUploadStatus } from "@/lib/partner-portal-docs";
import type { PartnerSeminarTopicCatalog } from "@/lib/seminar-topics";
import type { Event, Partner } from "@/lib/types";

export type PartnerDashboardPayload = {
  partner: Partner;
  packages: ReturnType<typeof buildEventPackageSummaries>;
  events: Event[];
  seminarTopics: PartnerSeminarTopicCatalog | null;
  uploadStatus: ReturnType<typeof getPartnerPortalUploadStatus>;
  mustChangePassword: boolean;
};

export function buildPartnerDashboardPayload(input: {
  partner: Partner;
  events: Event[];
  seminarTopics: PartnerSeminarTopicCatalog | null;
  mustChangePassword: boolean;
}): PartnerDashboardPayload {
  const partnerships = resolveEventPartnerships(input.partner);
  const slotAssignments = enrichSeminarSlotAssignments(
    input.partner.seminarSlotAssignments ?? [],
    input.events
  );
  const packages = buildEventPackageSummaries(
    partnerships,
    slotAssignments,
    input.events
  );
  return {
    partner: input.partner,
    packages,
    events: input.events,
    seminarTopics: input.seminarTopics,
    uploadStatus: getPartnerPortalUploadStatus(input.partner),
    mustChangePassword: input.mustChangePassword,
  };
}