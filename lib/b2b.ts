/** « Rencontres B2B » (backend b2b.schemas.ts): shared by the pages and the tRPC router. */
export const B2B_PARTNERSHIP_TYPES = [
  "COMMERCIAL",
  "TECHNICAL",
  "FINANCIAL",
  "PUBLIC_PRIVATE",
  "OTHER",
] as const;
export type B2bPartnershipType = (typeof B2B_PARTNERSHIP_TYPES)[number];
export const B2B_PROFILE_STATUSES = [
  "PENDING",
  "PUBLISHED",
  "REJECTED",
  "SUSPENDED",
] as const;
export type B2bProfileStatus = (typeof B2B_PROFILE_STATUSES)[number];
export const B2B_MEETING_STATUSES = [
  "REQUESTED",
  "CONFIRMED",
  "DECLINED",
  "CANCELLED",
  "EXPIRED",
] as const;
export type B2bMeetingStatus = (typeof B2B_MEETING_STATUSES)[number];
export const B2B_MEETING_SCOPES = ["all", "upcoming", "past"] as const;
export type B2bMeetingScope = (typeof B2B_MEETING_SCOPES)[number];

/** A cooperation profile as staff see it (adminB2bProfileSchema). */
export type B2bProfile = {
  id: string;
  businessId: string | null;
  businessName: string | null;
  businessLogoUrl: string | null;
  companyName: string;
  representativeName: string;
  countryCode: string;
  city: string | null;
  sector: string;
  categories: { id: string; name: string }[];
  partnershipTypes: B2bPartnershipType[];
  partnershipOther: string | null;
  offer: string;
  request: string;
  status: B2bProfileStatus;
  publishedAt: string | null;
  freeSlotsCount: number;
  contact: {
    address: string | null;
    poBox: string | null;
    phone: string | null;
    email: string | null;
  } | null;
  moderationReason: string | null;
  createdAt: string;
  updatedAt: string;
  userId: string;
  userName: string;
  userEmail: string | null;
  meetingsCount: number;
};

type B2bParty = {
  profileId: string;
  companyName: string;
  representativeName: string;
  countryCode: string;
  businessLogoUrl: string | null;
};

/** A bilateral meeting (b2bMeetingSchema). */
export type B2bMeeting = {
  id: string;
  status: B2bMeetingStatus;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  partnershipType: B2bPartnershipType;
  message: string;
  responseMessage: string | null;
  meetingUrl: string | null;
  cancellationReason: string | null;
  requester: B2bParty;
  invitee: B2bParty;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type B2bStats = {
  profiles: Record<B2bProfileStatus, number>;
  meetings: Record<B2bMeetingStatus, number>;
  /** Confirmed out of answered requests, in percent; null before any answer. */
  confirmationRate: number | null;
  upcomingConfirmed: number;
  openSlots: number;
  byPartnershipType: Record<B2bPartnershipType, number>;
};
