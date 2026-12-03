import { adminApiFetch } from "@/lib/admin-api-fetch";
import type { PartnerSeminarTopicCatalog } from "@/lib/seminar-topics";
import type {
  Partner,
  PartnerRepresentative,
  PartnerRepresentativesSubmission,
  SponsorshipTier,
  Event,
} from "@/lib/types";

/** Career Uttsav Admin — not this portal (portal is :3001). */
const ADMIN_API_URL =
  process.env.ADMIN_API_URL ??
  process.env.NEXT_PUBLIC_ADMIN_API_URL ??
  "http://localhost:3002";

const PARTNER_PORTAL_SERVICE_SECRET =
  process.env.PARTNER_PORTAL_SERVICE_SECRET?.trim() ?? "";

function partnerServiceHeaders(): HeadersInit {
  const headers: Record<string, string> = {};
  if (PARTNER_PORTAL_SERVICE_SECRET) {
    headers["x-cu-partner-service-key"] = PARTNER_PORTAL_SERVICE_SECRET;
  }
  return headers;
}

type AdminPartnerRecord = Record<string, unknown>;

function normalizeRepresentativeRows(
  rows: unknown
): PartnerRepresentative[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((row) => {
    const r = row as { name?: unknown; designation?: unknown; phone?: unknown };
    return {
      name: typeof r.name === "string" ? r.name : "",
      designation: typeof r.designation === "string" ? r.designation : "",
      phone: typeof r.phone === "string" ? r.phone : "",
    };
  });
}

/** Accepts new per-event array or legacy single-object shape from Admin. */
export function normalizePortalRepresentatives(
  raw: unknown,
  eventIds: string[] = []
): PartnerRepresentativesSubmission[] | undefined {
  if (raw == null) return undefined;

  if (Array.isArray(raw)) {
    const rows = raw
      .map((item) => {
        const row = item as {
          eventId?: unknown;
          count?: unknown;
          representatives?: unknown;
          updatedAt?: unknown;
        };
        const eventId =
          typeof row.eventId === "string" ? row.eventId : "";
        if (!eventId) return null;
        return {
          eventId,
          count: Math.max(0, Math.floor(Number(row.count) || 0)),
          representatives: normalizeRepresentativeRows(row.representatives),
          updatedAt:
            typeof row.updatedAt === "string"
              ? row.updatedAt
              : new Date().toISOString(),
        } satisfies PartnerRepresentativesSubmission;
      })
      .filter((r): r is PartnerRepresentativesSubmission => r !== null);
    return rows;
  }

  // Legacy partner-level blob — attach to first linked event when possible.
  if (typeof raw === "object") {
    const legacy = raw as {
      count?: unknown;
      representatives?: unknown;
      updatedAt?: unknown;
      eventId?: unknown;
    };
    const eventId =
      typeof legacy.eventId === "string" && legacy.eventId
        ? legacy.eventId
        : eventIds[0] ?? "";
    if (!eventId) return undefined;
    return [
      {
        eventId,
        count: Math.max(0, Math.floor(Number(legacy.count) || 0)),
        representatives: normalizeRepresentativeRows(legacy.representatives),
        updatedAt:
          typeof legacy.updatedAt === "string"
            ? legacy.updatedAt
            : new Date().toISOString(),
      },
    ];
  }

  return undefined;
}

export function mapAdminPartnerToPortal(raw: AdminPartnerRecord): Partner | null {
  if (typeof raw.id !== "string" || typeof raw.name !== "string") return null;

  const eventIds = Array.isArray(raw.eventIds)
    ? raw.eventIds.filter((id): id is string => typeof id === "string")
    : [];

  return {
    id: raw.id,
    name: raw.name,
    city: typeof raw.city === "string" ? raw.city : "",
    state: typeof raw.state === "string" ? raw.state : "",
    eventIds,
    stage: typeof raw.stage === "string" ? raw.stage : "Confirmed",
    sponsorshipTier: raw.sponsorshipTier as SponsorshipTier | undefined,
    eventPartnerships: raw.eventPartnerships as Partner["eventPartnerships"],
    deliverables: raw.deliverables as Partner["deliverables"],
    seminarSlotAssignments:
      raw.seminarSlotAssignments as Partner["seminarSlotAssignments"],
    seminarSlotsConfirmedAt:
      typeof raw.seminarSlotsConfirmedAt === "string"
        ? raw.seminarSlotsConfirmedAt
        : undefined,
    portalLogin:
      typeof raw.portalLogin === "string" ? raw.portalLogin : undefined,
    portalAccessEnabled: raw.portalAccessEnabled === true,
    hasPortalPassword:
      typeof raw.hasPortalPassword === "boolean"
        ? raw.hasPortalPassword
        : undefined,
    portalPasswordChangedAt:
      typeof raw.portalPasswordChangedAt === "string"
        ? raw.portalPasswordChangedAt
        : undefined,
    portalPasswordPromptSkippedAt:
      typeof raw.portalPasswordPromptSkippedAt === "string"
        ? raw.portalPasswordPromptSkippedAt
        : undefined,
    portalAuthVersion:
      typeof raw.portalAuthVersion === "number"
        ? raw.portalAuthVersion
        : undefined,
    portalInviteEmail:
      typeof raw.portalInviteEmail === "string"
        ? raw.portalInviteEmail
        : undefined,
    portalInviteSentAt:
      typeof raw.portalInviteSentAt === "string"
        ? raw.portalInviteSentAt
        : undefined,
    portalDocuments: raw.portalDocuments as Partner["portalDocuments"],
    portalFasciaName:
      typeof raw.portalFasciaName === "string" ? raw.portalFasciaName : undefined,
    portalWebsiteUrl:
      typeof raw.portalWebsiteUrl === "string" ? raw.portalWebsiteUrl : undefined,
    portalSmsContent:
      typeof raw.portalSmsContent === "string" ? raw.portalSmsContent : undefined,
    portalSeminarSpeakers:
      raw.portalSeminarSpeakers as Partner["portalSeminarSpeakers"],
    portalRepresentatives: normalizePortalRepresentatives(
      raw.portalRepresentatives,
      eventIds
    ),
  };
}

export async function fetchAdminPartners(): Promise<Partner[]> {
  try {
    const res = await adminApiFetch(`${ADMIN_API_URL}/api/partner-portal/partners`, {
      cache: "no-store",
      headers: partnerServiceHeaders(),
    });
    if (!res.ok) {
      console.error(
        `[admin-api] GET /api/partner-portal/partners failed (${res.status}) from ${ADMIN_API_URL}`
      );
      return [];
    }
    const raw = (await res.json()) as AdminPartnerRecord[];
    return raw
      .map(mapAdminPartnerToPortal)
      .filter((partner): partner is Partner => {
        if (!partner) return false;
        // Activated once invite was sent OR credentials were issued in Admin.
        return partner.portalAccessEnabled === true;
      });
  } catch (error) {
    console.error(
      `[admin-api] Could not reach Admin at ${ADMIN_API_URL}/api/partner-portal/partners`,
      error
    );
    return [];
  }
}

export async function fetchAdminPartnerById(partnerId: string): Promise<Partner | null> {
  try {
    const res = await adminApiFetch(
      `${ADMIN_API_URL}/api/partner-portal/partners/${encodeURIComponent(partnerId)}`,
      {
        cache: "no-store",
        headers: partnerServiceHeaders(),
      }
    );
    if (!res.ok) {
      if (res.status !== 404) {
        console.error(
          `[admin-api] GET /api/partner-portal/partners/${partnerId} failed (${res.status})`
        );
      }
      return null;
    }
    const raw = (await res.json()) as AdminPartnerRecord;
    return mapAdminPartnerToPortal(raw);
  } catch (error) {
    console.error(
      `[admin-api] Could not fetch partner ${partnerId} from Admin`,
      error
    );
    return null;
  }
}

export type AdminLoginPartner = {
  id: string;
  name: string;
  portalLogin?: string;
  portalInviteEmail?: string;
  portalInviteSentAt?: string;
  portalPasswordChangedAt?: string;
  portalAuthVersion?: number;
};

export type AdminLoginResult =
  | {
      ok: true;
      mustChangePassword: boolean;
      partner: AdminLoginPartner;
    }
  | {
      ok: false;
      status: number;
      error: string;
      code?: string;
      unreachable?: boolean;
    };

/** Authenticate against Admin partners store (Chapter 8 credentials). */
export async function loginAgainstAdmin(input: {
  login: string;
  password: string;
  clientIp?: string;
}): Promise<AdminLoginResult> {
  try {
    const res = await adminApiFetch(`${ADMIN_API_URL}/api/partner-portal/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": input.clientIp?.trim() || "unknown",
      },
      body: JSON.stringify({
        login: input.login,
        password: input.password,
      }),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      code?: string;
      mustChangePassword?: boolean;
      partner?: AdminLoginPartner;
    };

    if (!res.ok || !data.ok || !data.partner) {
      return {
        ok: false,
        status: res.status || 401,
        error: "Invalid login or password.",
      };
    }

    return {
      ok: true,
      mustChangePassword: Boolean(data.mustChangePassword),
      partner: data.partner,
    };
  } catch (error) {
    console.error(
      `[admin-api] Could not reach Admin login at ${ADMIN_API_URL}`,
      error
    );
    return {
      ok: false,
      status: 503,
      error:
        "Could not reach Admin to verify partner credentials. Is Career Uttsav Admin running?",
      unreachable: true,
    };
  }
}

export async function fetchAdminSeminarTopics(
  partnerId: string
): Promise<PartnerSeminarTopicCatalog | null> {
  try {
    const res = await adminApiFetch(
      `${ADMIN_API_URL}/api/partner-portal/partners/${partnerId}/seminar-topics`,
      { cache: "no-store", headers: partnerServiceHeaders() }
    );
    if (!res.ok) return null;
    return (await res.json()) as PartnerSeminarTopicCatalog;
  } catch {
    return null;
  }
}

export async function saveAdminSeminarTopics(
  partnerId: string,
  body: {
    topics: Array<{ eventId: string; seminarId: string }>;
    confirm: boolean;
  }
): Promise<
  | { ok: true; catalog: PartnerSeminarTopicCatalog }
  | { ok: false; status: number; error: string }
> {
  try {
    const res = await adminApiFetch(
      `${ADMIN_API_URL}/api/partner-portal/partners/${partnerId}/seminar-topics`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...partnerServiceHeaders(),
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );
    const payload = (await res.json().catch(() => null)) as
      | (PartnerSeminarTopicCatalog & { error?: string })
      | null;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: payload?.error || "Could not save seminar topics.",
      };
    }
    if (!payload || !Array.isArray(payload.events)) {
      return { ok: false, status: 502, error: "Could not save seminar topics." };
    }
    return { ok: true, catalog: payload };
  } catch {
    return {
      ok: false,
      status: 503,
      error: "Could not save seminar topics. Please try again.",
    };
  }
}

export async function fetchAdminEvents(): Promise<Event[]> {
  try {
    const res = await adminApiFetch(`${ADMIN_API_URL}/api/partner-portal/events`, {
      cache: "no-store",
      headers: partnerServiceHeaders(),
    });
    if (!res.ok) return [];
    const raw = (await res.json()) as Event[];
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

/** Fields written by the partner portal — synced back to Admin after each save.
 * Never include credentials (hash/temp password) or portalAuthVersion — Admin
 * treats a different hash as a credential change and bumps authVersion, which
 * invalidates the current session cookie.
 */
export function pickPortalSyncPatch(partner: Partner): Partial<Partner> {
  return {
    portalDocuments: partner.portalDocuments,
    portalFasciaName: partner.portalFasciaName,
    portalWebsiteUrl: partner.portalWebsiteUrl,
    portalSmsContent: partner.portalSmsContent,
    portalSeminarSpeakers: partner.portalSeminarSpeakers,
    portalRepresentatives: partner.portalRepresentatives,
  };
}

export type AdCreativeUploadIntentDto = {
  bucket: string;
  path: string;
  token: string;
  tusEndpoint: string;
};

export async function fetchAdminAdCreativeUploadIntent(
  partnerId: string,
  body: {
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
  }
): Promise<
  | { ok: true; intent: AdCreativeUploadIntentDto }
  | { ok: false; status: number; error: string }
> {
  try {
    const res = await adminApiFetch(
      `${ADMIN_API_URL}/api/partner-portal/partners/${partnerId}/ad-creative/upload-intent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...partnerServiceHeaders(),
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );
    const payload = (await res.json().catch(() => null)) as
      | (AdCreativeUploadIntentDto & { error?: string })
      | null;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: payload?.error ?? "Could not start upload.",
      };
    }
    if (!payload?.bucket || !payload.path || !payload.token || !payload.tusEndpoint) {
      return { ok: false, status: 502, error: "Could not start upload." };
    }
    return { ok: true, intent: payload };
  } catch {
    return { ok: false, status: 503, error: "Could not start upload." };
  }
}

export async function commitAdminAdCreativeUpload(
  partnerId: string,
  body: {
    label: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    storageBucket: string;
    storagePath: string;
    ifMatchToken?: string;
  }
): Promise<
  | { ok: true; partner: Partner }
  | { ok: false; status: number; error: string; partner?: Partner }
> {
  try {
    const res = await adminApiFetch(
      `${ADMIN_API_URL}/api/partner-portal/partners/${partnerId}/ad-creative/commit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...partnerServiceHeaders(),
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );
    const payload = (await res.json().catch(() => null)) as
      | (Record<string, unknown> & { error?: string })
      | null;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: payload?.error ?? "Could not save upload.",
        partner: mapAdminPartnerToPortal(payload ?? {}) ?? undefined,
      };
    }
    const partner = mapAdminPartnerToPortal(payload ?? {});
    if (!partner) {
      return { ok: false, status: 502, error: "Could not save upload." };
    }
    return { ok: true, partner };
  } catch {
    return { ok: false, status: 503, error: "Could not save upload." };
  }
}

export async function fetchAdminPortalDocumentUploadIntent(
  partnerId: string,
  kind: "logo" | "souvenir_writeup",
  body: {
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
  }
): Promise<
  | { ok: true; intent: AdCreativeUploadIntentDto }
  | { ok: false; status: number; error: string }
> {
  try {
    const res = await adminApiFetch(
      `${ADMIN_API_URL}/api/partner-portal/partners/${partnerId}/portal-documents/${encodeURIComponent(kind)}/upload-intent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...partnerServiceHeaders(),
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );
    const payload = (await res.json().catch(() => null)) as
      | (AdCreativeUploadIntentDto & { error?: string })
      | null;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: payload?.error ?? "Could not start upload.",
      };
    }
    if (!payload?.bucket || !payload.path || !payload.token || !payload.tusEndpoint) {
      return { ok: false, status: 502, error: "Could not start upload." };
    }
    return { ok: true, intent: payload };
  } catch {
    return { ok: false, status: 503, error: "Could not start upload." };
  }
}

export async function commitAdminPortalDocumentUpload(
  partnerId: string,
  kind: "logo" | "souvenir_writeup",
  body: {
    label: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    storageBucket: string;
    storagePath: string;
    ifMatchToken?: string;
  }
): Promise<
  | { ok: true; partner: Partner }
  | { ok: false; status: number; error: string; partner?: Partner }
> {
  try {
    const res = await adminApiFetch(
      `${ADMIN_API_URL}/api/partner-portal/partners/${partnerId}/portal-documents/${encodeURIComponent(kind)}/commit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...partnerServiceHeaders(),
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );
    const payload = (await res.json().catch(() => null)) as
      | (Record<string, unknown> & { error?: string })
      | null;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: payload?.error ?? "Could not save upload.",
        partner: mapAdminPartnerToPortal(payload ?? {}) ?? undefined,
      };
    }
    const partner = mapAdminPartnerToPortal(payload ?? {});
    if (!partner) {
      return { ok: false, status: 502, error: "Could not save upload." };
    }
    return { ok: true, partner };
  } catch {
    return { ok: false, status: 503, error: "Could not save upload." };
  }
}

export async function fetchAdminSpeakerPhotoUploadIntent(
  partnerId: string,
  body: {
    eventId: string;
    seminarId: string;
    speakerId?: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
  }
): Promise<
  | { ok: true; intent: AdCreativeUploadIntentDto & { speakerId: string } }
  | { ok: false; status: number; error: string }
> {
  try {
    const res = await adminApiFetch(
      `${ADMIN_API_URL}/api/partner-portal/partners/${partnerId}/speaker-photo/upload-intent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...partnerServiceHeaders(),
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );
    const payload = (await res.json().catch(() => null)) as
      | (AdCreativeUploadIntentDto & { speakerId?: string; error?: string })
      | null;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: payload?.error ?? "Could not start upload.",
      };
    }
    if (
      !payload?.bucket ||
      !payload.path ||
      !payload.token ||
      !payload.tusEndpoint ||
      !payload.speakerId
    ) {
      return { ok: false, status: 502, error: "Could not start upload." };
    }
    return { ok: true, intent: { ...payload, speakerId: payload.speakerId } };
  } catch {
    return { ok: false, status: 503, error: "Could not start upload." };
  }
}

export async function commitAdminSpeakerPhotoUpload(
  partnerId: string,
  body: {
    eventId: string;
    seminarId: string;
    speakerId: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    storageBucket: string;
    storagePath: string;
    ifMatchToken?: string;
  }
): Promise<
  | {
      ok: true;
      partner: Partner;
      persisted: boolean;
      speakerId: string;
      storageBucket: string;
      storagePath: string;
      mimeType: string;
      fileSizeBytes: number;
      fileName: string;
    }
  | { ok: false; status: number; error: string; partner?: Partner }
> {
  try {
    const res = await adminApiFetch(
      `${ADMIN_API_URL}/api/partner-portal/partners/${partnerId}/speaker-photo/commit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...partnerServiceHeaders(),
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );
    const payload = (await res.json().catch(() => null)) as
      | (Record<string, unknown> & {
          error?: string;
          persisted?: boolean;
          speakerId?: string;
          storageBucket?: string;
          storagePath?: string;
          mimeType?: string;
          fileSizeBytes?: number;
          fileName?: string;
        })
      | null;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: payload?.error ?? "Could not save upload.",
        partner: mapAdminPartnerToPortal(payload ?? {}) ?? undefined,
      };
    }
    const partner = mapAdminPartnerToPortal(payload ?? {});
    if (
      !payload?.speakerId ||
      !payload.storageBucket ||
      !payload.storagePath
    ) {
      return { ok: false, status: 502, error: "Could not save upload." };
    }
    return {
      ok: true,
      partner: partner ?? ({ id: partnerId } as Partner),
      persisted: payload.persisted === true,
      speakerId: payload.speakerId,
      storageBucket: payload.storageBucket,
      storagePath: payload.storagePath,
      mimeType: payload.mimeType || body.mimeType,
      fileSizeBytes: Number(payload.fileSizeBytes) || body.fileSizeBytes,
      fileName: payload.fileName || body.fileName,
    };
  } catch {
    return { ok: false, status: 503, error: "Could not save upload." };
  }
}

export async function fetchAdminSpeakerPhotoAccessUrl(
  partnerId: string,
  query: { eventId: string; seminarId: string; speakerId: string }
): Promise<
  | { ok: true; url: string }
  | { ok: false; status: number; error: string }
> {
  try {
    const params = new URLSearchParams(query);
    const res = await adminApiFetch(
      `${ADMIN_API_URL}/api/partner-portal/partners/${partnerId}/speaker-photo/access-url?${params}`,
      {
        cache: "no-store",
        headers: partnerServiceHeaders(),
      }
    );
    const payload = (await res.json().catch(() => null)) as
      | { url?: string; error?: string }
      | null;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: payload?.error ?? "Could not open file.",
      };
    }
    if (!payload?.url) {
      return { ok: false, status: 502, error: "Could not open file." };
    }
    return { ok: true, url: payload.url };
  } catch {
    return { ok: false, status: 503, error: "Could not open file." };
  }
}

export async function fetchAdminPortalDocumentAccessUrl(
  partnerId: string,
  kind: string
): Promise<
  | { ok: true; url: string }
  | { ok: false; status: number; error: string }
> {
  try {
    const res = await adminApiFetch(
      `${ADMIN_API_URL}/api/partner-portal/partners/${partnerId}/portal-documents/${encodeURIComponent(kind)}/access-url`,
      {
        cache: "no-store",
        headers: partnerServiceHeaders(),
      }
    );
    const payload = (await res.json().catch(() => null)) as
      | { url?: string; error?: string }
      | null;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: payload?.error ?? "Could not open file.",
      };
    }
    if (!payload?.url) {
      return { ok: false, status: 502, error: "Could not open file." };
    }
    return { ok: true, url: payload.url };
  } catch {
    return { ok: false, status: 503, error: "Could not open file." };
  }
}

export async function postAdminPortalSubmission(
  partnerId: string,
  body: Record<string, unknown>
): Promise<
  { ok: true; partner: Partner } | { ok: false; status: number; error: string }
> {
  try {
    const res = await adminApiFetch(
      `${ADMIN_API_URL}/api/partner-portal/partners/${partnerId}/submissions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...partnerServiceHeaders(),
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );
    const payload = (await res.json().catch(() => null)) as
      | (AdminPartnerRecord & { error?: string })
      | null;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status || 502,
        error: payload?.error ?? "Could not save this update. Please try again.",
      };
    }
    const partner = mapAdminPartnerToPortal(payload ?? {});
    if (!partner) {
      return {
        ok: false,
        status: 502,
        error: "Could not save this update. Please try again.",
      };
    }
    return { ok: true, partner };
  } catch {
    return {
      ok: false,
      status: 503,
      error: "Could not save this update. Please try again.",
    };
  }
}

export async function patchAdminPartner(
  id: string,
  patch: Partial<Partner>
): Promise<boolean> {
  try {
    const res = await adminApiFetch(`${ADMIN_API_URL}/api/partner-portal/partners/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...partnerServiceHeaders(),
      },
      body: JSON.stringify(patch),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export type AdminAuthState = {
  partnerId: string;
  name: string;
  portalLogin: string;
  portalAccessEnabled: boolean;
  portalAuthVersion: number;
  portalPasswordChangedAt: string | null;
  hasPortalPassword: boolean;
};

export async function fetchAdminAuthState(
  partnerId: string
): Promise<{ ok: true; state: AdminAuthState } | { ok: false; unreachable?: boolean }> {
  try {
    const res = await adminApiFetch(`${ADMIN_API_URL}/api/partner-portal/auth-state`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...partnerServiceHeaders(),
      },
      body: JSON.stringify({ partnerId }),
      cache: "no-store",
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as AdminAuthState & { ok?: boolean };
    if (!data.partnerId) return { ok: false };
    return { ok: true, state: data };
  } catch {
    return { ok: false, unreachable: true };
  }
}

export async function requestAdminPasswordReset(login: string): Promise<boolean> {
  try {
    const res = await adminApiFetch(`${ADMIN_API_URL}/api/partner-portal/forgot-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...partnerServiceHeaders(),
      },
      body: JSON.stringify({ login }),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function previewAdminPasswordReset(token: string): Promise<boolean> {
  try {
    const res = await adminApiFetch(`${ADMIN_API_URL}/api/partner-portal/reset-password/preview`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...partnerServiceHeaders(),
      },
      body: JSON.stringify({ token }),
      cache: "no-store",
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { valid?: boolean };
    return data.valid === true;
  } catch {
    return false;
  }
}

export async function completeAdminPasswordReset(input: {
  token: string;
  password: string;
}): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  try {
    const res = await adminApiFetch(`${ADMIN_API_URL}/api/partner-portal/reset-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...partnerServiceHeaders(),
      },
      body: JSON.stringify(input),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: typeof data.error === "string" ? data.error : "Could not reset the password.",
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, status: 503, error: "Could not reset the password." };
  }
}

export async function changeAdminPartnerPassword(input: {
  partnerId: string;
  password: string;
}): Promise<
  | { ok: true; portalAuthVersion: number; portalPasswordChangedAt: string }
  | { ok: false; status: number; error: string }
> {
  try {
    const res = await adminApiFetch(`${ADMIN_API_URL}/api/partner-portal/change-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...partnerServiceHeaders(),
      },
      body: JSON.stringify(input),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      portalAuthVersion?: number;
      portalPasswordChangedAt?: string;
    };
    if (!res.ok || typeof data.portalAuthVersion !== "number") {
      return {
        ok: false,
        status: res.status || 502,
        error: typeof data.error === "string" ? data.error : "Could not update password",
      };
    }
    return {
      ok: true,
      portalAuthVersion: data.portalAuthVersion,
      portalPasswordChangedAt: data.portalPasswordChangedAt ?? new Date().toISOString(),
    };
  } catch {
    return { ok: false, status: 503, error: "Could not update password" };
  }
}
