import { generateId } from "@/lib/utils";
import {
  fetchAdminEvents,
  fetchAdminPartnerById,
  fetchAdminPartners,
} from "@/lib/admin-api";
import { logPortalPerf } from "@/lib/portal-perf-log";
import { seedPartners, mockEvents } from "@/lib/seed-data";
import type {
  Partner,
  PartnerPortalDocument,
  PartnerRepresentative,
  PartnerRepresentativesSubmission,
  PartnerSeminarSpeakerSubmission,
  Event,
} from "@/lib/types";

/**
 * Keep the in-memory store on globalThis so Turbopack/HMR does not create
 * separate empty copies per route bundle in dev.
 */
const globalStore = globalThis as unknown as {
  __cuPartners?: Partner[];
  __cuEvents?: Event[];
};

function withoutLocalSecrets(partner: Partner): Partner {
  const {
    portalTempPassword: _temp,
    portalPasswordHash: _hash,
    ...rest
  } = partner as Partner & {
    portalTempPassword?: string;
    portalPasswordHash?: string;
  };
  return rest;
}

function partners(): Partner[] {
  if (!globalStore.__cuPartners) {
    globalStore.__cuPartners = structuredClone(seedPartners).map(withoutLocalSecrets);
  }
  return globalStore.__cuPartners;
}

function events(): Event[] {
  if (!globalStore.__cuEvents) {
    globalStore.__cuEvents = structuredClone(mockEvents);
  }
  return globalStore.__cuEvents;
}

export function upsertPartnerFromAdminDto(adminPartner: Partner): Partner {
  const store = partners();
  const login = adminPartner.portalLogin?.toLowerCase();
  const idx = store.findIndex(
    (p) =>
      p.id === adminPartner.id ||
      (login && p.portalLogin?.toLowerCase() === login)
  );
  const merged = withoutLocalSecrets(
    idx >= 0
      ? {
          ...store[idx],
          ...adminPartner,
          id: adminPartner.id,
          portalLogin: adminPartner.portalLogin ?? store[idx].portalLogin,
          portalInviteEmail:
            adminPartner.portalInviteEmail ?? store[idx].portalInviteEmail,
          portalInviteSentAt:
            adminPartner.portalInviteSentAt ?? store[idx].portalInviteSentAt,
          portalPasswordChangedAt:
            adminPartner.portalPasswordChangedAt ??
            store[idx].portalPasswordChangedAt,
          portalPasswordPromptSkippedAt:
            adminPartner.portalPasswordPromptSkippedAt ??
            store[idx].portalPasswordPromptSkippedAt,
          portalAuthVersion:
            adminPartner.portalAuthVersion ?? store[idx].portalAuthVersion,
          portalDocuments: adminPartner.portalDocuments ?? store[idx].portalDocuments,
          portalFasciaName:
            adminPartner.portalFasciaName ?? store[idx].portalFasciaName,
          portalWebsiteUrl:
            adminPartner.portalWebsiteUrl ?? store[idx].portalWebsiteUrl,
          portalSmsContent:
            adminPartner.portalSmsContent ?? store[idx].portalSmsContent,
          portalSeminarSpeakers:
            adminPartner.portalSeminarSpeakers ?? store[idx].portalSeminarSpeakers,
          portalRepresentatives:
            adminPartner.portalRepresentatives ?? store[idx].portalRepresentatives,
          eventPartnerships:
            adminPartner.eventPartnerships ?? store[idx].eventPartnerships,
          seminarSlotAssignments:
            adminPartner.seminarSlotAssignments ?? store[idx].seminarSlotAssignments,
          seminarSlotsConfirmedAt:
            adminPartner.seminarSlotsConfirmedAt ?? store[idx].seminarSlotsConfirmedAt,
        }
      : withoutLocalSecrets(adminPartner)
  );
  if (idx >= 0) store[idx] = merged;
  else store.push(merged);
  return merged;
}

/** Scoped sync for authenticated requests — replaces full-list merge on hot paths. */
export async function syncPartnerFromAdmin(partnerId: string): Promise<Partner | null> {
  const startedAt = performance.now();
  const [fetched, events] = await Promise.all([
    fetchAdminPartnerById(partnerId),
    fetchAdminEvents(),
  ]);
  if (events.length > 0) {
    globalStore.__cuEvents = events;
  }
  if (!fetched) {
    logPortalPerf("sync-partner-miss", startedAt, { partnerId });
    return getPartnerById(partnerId);
  }
  const partner = upsertPartnerFromAdminDto(fetched);
  logPortalPerf("sync-partner", startedAt, { partnerId });
  return partner;
}

export async function mergeAdminPartners() {
  const fromAdmin = await fetchAdminPartners();
  const store = partners();
  for (const adminPartner of fromAdmin) {
    const login = adminPartner.portalLogin?.toLowerCase();
    const idx = store.findIndex(
      (p) =>
        p.id === adminPartner.id ||
        (login && p.portalLogin?.toLowerCase() === login)
    );
    if (idx >= 0) {
      const existing = store[idx];
      store[idx] = withoutLocalSecrets({
        ...existing,
        ...adminPartner,
        id: adminPartner.id,
        portalLogin: adminPartner.portalLogin ?? existing.portalLogin,
        portalInviteEmail:
          adminPartner.portalInviteEmail ?? existing.portalInviteEmail,
        portalInviteSentAt:
          adminPartner.portalInviteSentAt ?? existing.portalInviteSentAt,
        portalPasswordChangedAt:
          adminPartner.portalPasswordChangedAt ??
          existing.portalPasswordChangedAt,
        portalPasswordPromptSkippedAt:
          adminPartner.portalPasswordPromptSkippedAt ??
          existing.portalPasswordPromptSkippedAt,
        portalAuthVersion:
          adminPartner.portalAuthVersion ?? existing.portalAuthVersion,
        // Current Admin submission state replaces the local copy, including an
        // empty list after the partner removes a submission.
        portalDocuments: adminPartner.portalDocuments ?? existing.portalDocuments,
        portalFasciaName:
          adminPartner.portalFasciaName ?? existing.portalFasciaName,
        portalWebsiteUrl:
          adminPartner.portalWebsiteUrl ?? existing.portalWebsiteUrl,
        portalSmsContent:
          adminPartner.portalSmsContent ?? existing.portalSmsContent,
        portalSeminarSpeakers:
          adminPartner.portalSeminarSpeakers ?? existing.portalSeminarSpeakers,
        portalRepresentatives:
          adminPartner.portalRepresentatives ?? existing.portalRepresentatives,
      });
    } else {
      store.push(withoutLocalSecrets(adminPartner));
    }
  }

  const fromAdminEvents = await fetchAdminEvents();
  if (fromAdminEvents.length > 0) {
    globalStore.__cuEvents = fromAdminEvents;
  }
}

export function reloadPartnerStoreFromSeed() {
  globalStore.__cuPartners = structuredClone(seedPartners).map(withoutLocalSecrets);
  globalStore.__cuEvents = structuredClone(mockEvents);
}

export function getAllPartners() {
  return [...partners()];
}

export function getPartnerById(id: string) {
  if (!id) return null;
  return partners().find((p) => p.id === id) ?? null;
}

export function getPartnerByLogin(login: string) {
  if (!login?.trim()) return null;
  const normalized = login.trim().toLowerCase();
  return (
    partners().find((p) => p.portalLogin?.toLowerCase() === normalized) ?? null
  );
}

/** True only when the session login still belongs to this exact partner. */
export function partnerOwnsLogin(partner: Partner, login: string) {
  const normalized = login.trim().toLowerCase();
  if (!normalized) return false;
  return partner.portalLogin?.toLowerCase() === normalized;
}

/**
 * Resolve the partner for a session. Never fall back to another partner by
 * login alone — that could open the wrong portal after an id remap/delete.
 */
export function getPartnerForSession(session: {
  partnerId: string;
  login: string;
}) {
  const partner = getPartnerById(session.partnerId);
  if (!partner) return null;
  if (!partnerOwnsLogin(partner, session.login)) return null;
  return partner;
}

export function bumpPartnerAuthVersion(id: string) {
  const partner = getPartnerById(id);
  if (!partner) return null;
  const next = (partner.portalAuthVersion ?? 0) + 1;
  return updatePartner(id, { portalAuthVersion: next });
}

export function updatePartner(id: string, patch: Partial<Partner>) {
  const store = partners();
  const idx = store.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  const updated = { ...store[idx], ...patch };
  store[idx] = updated;
  return updated;
}

/** Insert/update a minimal partner after Admin login succeeds. */
export function upsertPartnerFromAdminAuth(input: {
  id: string;
  name: string;
  portalLogin?: string;
  portalInviteEmail?: string;
  portalInviteSentAt?: string;
  portalPasswordChangedAt?: string;
  portalAuthVersion?: number;
  portalAccessEnabled?: boolean;
}): Partner {
  const store = partners();
  const idx = store.findIndex(
    (p) =>
      p.id === input.id ||
      (input.portalLogin &&
        p.portalLogin?.toLowerCase() === input.portalLogin.toLowerCase())
  );
  const base: Partner =
    idx >= 0
      ? store[idx]
      : {
          id: input.id,
          name: input.name,
          city: "",
          state: "",
          eventIds: [],
          stage: "Confirmed",
          portalDocuments: [],
          portalSeminarSpeakers: [],
        };

  const updated: Partner = withoutLocalSecrets({
    ...base,
    id: input.id,
    name: input.name || base.name,
    portalLogin: input.portalLogin ?? base.portalLogin,
    portalInviteEmail: input.portalInviteEmail ?? base.portalInviteEmail,
    portalInviteSentAt:
      input.portalInviteSentAt ??
      base.portalInviteSentAt ??
      new Date().toISOString(),
    portalPasswordChangedAt:
      input.portalPasswordChangedAt ?? base.portalPasswordChangedAt,
    portalAuthVersion: input.portalAuthVersion ?? base.portalAuthVersion ?? 0,
    portalAccessEnabled: input.portalAccessEnabled ?? base.portalAccessEnabled,
  });

  if (idx >= 0) store[idx] = updated;
  else store.push(updated);
  return updated;
}

export function upsertPortalDocument(
  partnerId: string,
  doc: Omit<PartnerPortalDocument, "id" | "uploadedAt"> & {
    id?: string;
    storageProvider?: PartnerPortalDocument["storageProvider"];
    storageBucket?: string;
    storagePath?: string;
  }
) {
  const partner = getPartnerById(partnerId);
  if (!partner) return null;
  const docs = [...(partner.portalDocuments ?? [])];
  const idx = docs.findIndex((d) => d.kind === doc.kind);
  const next: PartnerPortalDocument = {
    id: doc.id ?? generateId(),
    kind: doc.kind,
    label: doc.label,
    fileName: doc.fileName,
    mimeType: doc.mimeType,
    url: doc.url,
    fileSizeBytes: doc.fileSizeBytes,
    uploadedAt: new Date().toISOString(),
    storageProvider: doc.storageProvider,
    storageBucket: doc.storageBucket,
    storagePath: doc.storagePath,
  };
  if (idx >= 0) docs[idx] = next;
  else docs.push(next);
  return updatePartner(partnerId, { portalDocuments: docs });
}

export function removePortalDocument(
  partnerId: string,
  kind: PartnerPortalDocument["kind"]
) {
  const partner = getPartnerById(partnerId);
  if (!partner) return null;
  const docs = (partner.portalDocuments ?? []).filter((d) => d.kind !== kind);
  return updatePartner(partnerId, { portalDocuments: docs });
}

export function setSeminarSpeakers(
  partnerId: string,
  eventId: string,
  seminarId: string,
  speakers: PartnerSeminarSpeakerSubmission["speakers"]
) {
  const partner = getPartnerById(partnerId);
  if (!partner) return null;
  const rows = [...(partner.portalSeminarSpeakers ?? [])];
  const idx = rows.findIndex(
    (r) => r.eventId === eventId && r.seminarId === seminarId
  );
  const row: PartnerSeminarSpeakerSubmission = {
    eventId,
    seminarId,
    speakers,
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) rows[idx] = row;
  else rows.push(row);
  return updatePartner(partnerId, { portalSeminarSpeakers: rows });
}

export function setRepresentatives(
  partnerId: string,
  eventId: string,
  count: number,
  representatives: PartnerRepresentative[]
) {
  const partner = getPartnerById(partnerId);
  if (!partner) return null;
  const rows = [...(partner.portalRepresentatives ?? [])];
  const idx = rows.findIndex((r) => r.eventId === eventId);
  const row: PartnerRepresentativesSubmission = {
    eventId,
    count,
    representatives,
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) rows[idx] = row;
  else rows.push(row);
  return updatePartner(partnerId, { portalRepresentatives: rows });
}

export function getEvents() {
  return [...events()];
}

/** Reset store to seed (dev helper) */
export function resetPartnerStore() {
  reloadPartnerStoreFromSeed();
}
