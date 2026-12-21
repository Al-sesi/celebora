export type OccasionCategorySlug =
  | "weddings"
  | "birthdays"
  | "family"
  | "education"
  | "academic-events"
  | "student-events"
  | "corporate"
  | "other";

export type SubOccasion = { slug: string; name: string };

export type ContentFieldKey =
  | "title"
  | "hostName"
  | "description"
  | "date"
  | "location"
  | "heroImage"
  | "brideName"
  | "groomName"
  | "story"
  | "age"
  | "birthdayMessage"
  | "parentsNames"
  | "babyName"
  | "message"
  | "institution"
  | "course"
  | "achievementMessage"
  | "companyName"
  | "dressCode"
  | "venueName"
  | "venueAddress"
  | "venueUrl"
  | "rsvpNote"
  | "giftInfo"
  | "thankYouMessage"
  | "achievements"
  | "speakers"
  | "sponsors";

export type OccasionCategory = {
  slug: OccasionCategorySlug;
  title: string;
  shortTitle: string;
  description: string;
  image: string;
  subOccasions: SubOccasion[];
  defaultSections: string[];
  contentFields: ContentFieldKey[];
  hostLabel: string;
  dateLabel: string;
};

export type Speaker = { id: string; name: string; role: string; bio: string };

export type SiteContent = {
  title: string;
  hostName: string;
  tagline: string;
  description: string;
  date: string;
  location: string;
  heroImage: string;
  dressCode: string;
  venueName: string;
  venueAddress: string;
  venueUrl: string;
  rsvpNote: string;
  giftInfo: string;
  thankYouMessage: string;
  brideName: string;
  groomName: string;
  story: string;
  age: string;
  birthdayMessage: string;
  parentsNames: string;
  babyName: string;
  message: string;
  institution: string;
  course: string;
  achievementMessage: string;
  companyName: string;
  achievements: string[];
  speakers: Speaker[];
  sponsors: string[];
};

export type ColorSettings = {
  background: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  line: string;
};

export type CustomSection = { id: string; title: string; body: string };

export type RsvpSettings = {
  enabled: boolean;
  requireEmail: boolean;
  allowPlusOnes: boolean;
  maxGuests: number;
  closed: boolean;
};

export type PrivacySettings = {
  siteAccess: "public" | "password";
  sitePasswordHash?: string;
  galleryAccess: "public" | "private";
  galleryPasswordHash?: string;
  downloadsEnabled: boolean;
  guestUploadsEnabled: boolean;
  /** Owner preference for search engine listing of a published, public website. */
  searchIndexing: boolean;
};

export type SiteSettings = {
  fontPair: string;
  colors: ColorSettings;
  backgroundImage: string;
  sectionOrder: string[];
  hiddenSections: string[];
  sectionTitles: Record<string, string>;
  customSections: CustomSection[];
  rsvp: RsvpSettings;
  privacy: PrivacySettings;
};

export type ProjectStatus = "draft" | "published";

export type ProfileRole = "user" | "support" | "moderator" | "admin" | "super_admin";
export type PlanStatus = "none" | "active" | "expired" | "cancelled";

export type Profile = {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  plan: string;
  plan_status: PlanStatus;
  plan_started_at: string | null;
  plan_expires_at: string | null;
  role: ProfileRole;
  suspended_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Project = {
  id: string;
  owner_id: string;
  title: string;
  slug: string | null;
  occasion_category: OccasionCategorySlug;
  occasion_slug: string;
  custom_occasion: string | null;
  template_slug: string;
  status: ProjectStatus;
  /** Publishing lifecycle: draft → awaiting_payment → paid → published, or unpublished. */
  publish_state?: string | null;
  /** Draft deletion deadline (creation + 14 days). Null for published / previously published websites. */
  expires_at?: string | null;
  publish_requested_at?: string | null;
  content: SiteContent;
  settings: SiteSettings;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ProjectEvent = {
  id: string;
  project_id: string;
  name: string;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  venue: string | null;
  address: string | null;
  description: string | null;
  dress_code: string | null;
  image_url: string | null;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
};

export type AlbumVisibility = "public" | "private";

export type Album = {
  id: string;
  project_id: string;
  owner_id: string;
  name: string;
  description: string | null;
  visibility: AlbumVisibility;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
};

export type MediaKind = "image" | "video";
export type MediaStatus = "pending" | "approved" | "rejected";

export type MediaItem = {
  id: string;
  project_id: string;
  owner_id: string;
  album_id: string | null;
  kind: MediaKind;
  storage_path: string;
  thumb_path: string | null;
  caption: string | null;
  description: string | null;
  width: number | null;
  height: number | null;
  size_bytes: number;
  source: "owner" | "guest";
  contributor_name: string | null;
  status: MediaStatus;
  sort_order: number;
  created_at: string;
  updated_at?: string;
};

export type MediaWithUrls = MediaItem & { url: string; thumbUrl: string };
export type AlbumWithMedia = Album & { media: MediaWithUrls[] };

export type Rsvp = {
  id: string;
  project_id: string;
  guest_name: string;
  email: string | null;
  attending: boolean | null;
  party_size: number;
  message: string | null;
  created_at: string;
  updated_at?: string;
};

export type ActivityEntry = {
  id: string;
  owner_id: string;
  project_id: string | null;
  action: string;
  detail: string | null;
  created_at: string;
};

export type AnalyticsEventType =
  | "visit"
  | "gallery_view"
  | "rsvp_submitted"
  | "download"
  | "guest_upload";

export type AnalyticsEvent = {
  id: number;
  project_id: string;
  event_type: AnalyticsEventType;
  visitor_hash: string | null;
  meta: Record<string, unknown>;
  created_at: string;
};

/** Normalised payload rendered by the template engine on every surface. */
export type SiteRenderData = {
  content: SiteContent;
  settings: SiteSettings;
  events: ProjectEvent[];
  albums: AlbumWithMedia[];
  /** Storage-path → signed URL lookup for owner-uploaded media. */
  mediaUrls: Record<string, string>;
  /** Public URL slug (undefined for demos). */
  slug?: string;
  /** Human label of the chosen occasion, e.g. "White Wedding". */
  occasionName?: string;
  /** Occasion category slug used for occasion-aware section titles. */
  categorySlug?: string;
  /** True when the main event date has passed → memories experience. */
  isPastEvent: boolean;
  /** True when the gallery is unlocked for this viewer. */
  galleryUnlocked: boolean;
  /** Preview/demo mode disables real submissions. */
  mode: "preview" | "live";
};
