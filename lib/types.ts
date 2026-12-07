export type SponsorshipTier =
  | "Presenting Partner"
  | "Co-Presenting Partner"
  | "University Partner"
  | "Knowledge Partner (Gold)"
  | "Knowledge Partner (Silver)"
  | "Education Partner"
  | "Stall Partner";

export interface PartnerDeliverable {
  id: string;
  key: string;
  label: string;
  included: boolean;
  option?: string;
  isCustom?: boolean;
}

export type StallFabricationWallSpec = {
  label: "Back wall" | "Side wall" | "Side walls";
  widthFt: string;
  heightFt: "8";
  quantity: number;
};

export type StallFabricationSpec = {
  stallSizeOption: string;
  dimensionsLabel: string;
  areaLabel: string;
  backWall: StallFabricationWallSpec;
  sideWall: StallFabricationWallSpec;
};

export interface PartnerStallAllocation {
  identifier: string;
  identifierKey: string;
  stallSizeOption?: string;
  resolvedStallSizeOption?: string;
  sortOrder?: number;
  fabrication?: StallFabricationSpec;
}

export interface PartnerEventPartnership {
  eventId: string;
  sponsorshipTier?: SponsorshipTier;
  deliverables: PartnerDeliverable[];
  seminarSlotCount: number;
  representativeSlotCount?: number;
  stallAllocations?: PartnerStallAllocation[];
}

export interface PartnerSeminarSlotAssignment {
  eventId: string;
  seminarId: string;
  slots: number;
  seminarTitle?: string;
}

export type PartnerPortalDocumentKind =
  | "logo"
  | "banner"
  | "brochure"
  | "agreement"
  | "souvenir_writeup"
  | "ad_creative"
  | "writeup";

export interface PartnerPortalDocument {
  id: string;
  kind: PartnerPortalDocumentKind;
  label: string;
  fileName: string;
  mimeType: string;
  /** Legacy data URL or hosted URL. Empty for Supabase-backed uploads. */
  url: string;
  fileSizeBytes: number;
  uploadedAt: string;
  storageProvider?: "supabase";
  storageBucket?: string;
  storagePath?: string;
}

export interface PartnerSeminarSpeakerDetail {
  /** Stable portal speaker id (UUID). Optional on legacy rows. */
  id?: string;
  name: string;
  designation?: string;
  contact?: string;
  introduction?: string;
  /** Optional LinkedIn profile URL. */
  linkedinProfile?: string;
  /** Legacy headshot data URL or hosted URL. Empty for Storage-backed photos. */
  photoUrl?: string;
  photoStorageProvider?: "supabase";
  photoStorageBucket?: string;
  photoStoragePath?: string;
  photoFileName?: string;
  photoMimeType?: string;
  photoFileSizeBytes?: number;
  photoUploadedAt?: string;
  phone?: string;
  email?: string;
}

export interface PartnerSeminarSpeakerSubmission {
  eventId: string;
  seminarId: string;
  speakers: PartnerSeminarSpeakerDetail[];
  updatedAt: string;
}

/** On-ground team attending Career Uttsav with the partner. */
export interface PartnerRepresentative {
  name: string;
  designation?: string;
  phone: string;
}

export interface PartnerRepresentativesSubmission {
  /** Event (city edition) these on-ground reps are attending. */
  eventId: string;
  count: number;
  representatives: PartnerRepresentative[];
  updatedAt: string;
}

export interface Partner {
  id: string;
  name: string;
  city: string;
  state: string;
  eventIds: string[];
  stage: string;
  sponsorshipTier?: SponsorshipTier;
  eventPartnerships?: PartnerEventPartnership[];
  deliverables?: PartnerDeliverable[];
  seminarSlotAssignments?: PartnerSeminarSlotAssignment[];
  /** Set when seminar topics are confirmed. */
  seminarSlotsConfirmedAt?: string;
  portalLogin?: string;
  /** From Admin API — password exists but the secret is never returned. */
  hasPortalPassword?: boolean;
  portalPasswordChangedAt?: string;
  /** Historical skip timestamp. It does not allow dashboard access. */
  portalPasswordPromptSkippedAt?: string;
  /** Admin-controlled portal switch. */
  portalAccessEnabled?: boolean;
  /** Incremented whenever the portal password changes — invalidates sessions. */
  portalAuthVersion?: number;
  portalInviteEmail?: string;
  portalInviteSentAt?: string;
  portalDocuments?: PartnerPortalDocument[];
  portalFasciaName?: string;
  portalWebsiteUrl?: string;
  portalSmsContent?: string;
  portalSeminarSpeakers?: PartnerSeminarSpeakerSubmission[];
  /** On-ground reps per event/city, with name + phone for each. */
  portalRepresentatives?: PartnerRepresentativesSubmission[];
}

export interface EventSeminar {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  hall: number;
}

export interface Event {
  id: string;
  title: string;
  city: string;
  startDate: string;
  endDate: string;
  seminars: EventSeminar[];
}

export type EventPackageSummary = {
  eventId: string;
  title: string;
  city: string;
  tier: SponsorshipTier | undefined;
  deliverables: Array<{ id: string; label: string; option?: string; key?: string }>;
  stallAllocations?: PartnerStallAllocation[];
  seminars: Array<{
    id: string;
    title: string;
    slots: number;
    date: string;
    startTime: string;
    endTime: string;
    hall: number;
  }>;
  slotBudget: number;
  representativeSlotCount: number;
  seatsAssigned: number;
};

export type PortalSession = {
  partnerId: string;
  login: string;
  mustChangePassword: boolean;
  /** Bumped on password change/reset — stale cookies are rejected. */
  authVersion: number;
};
