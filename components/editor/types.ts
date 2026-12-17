import type { AlbumWithMedia, OccasionCategorySlug, SiteContent, SiteSettings } from "@/lib/types";

export type EditorEvent = {
  key: string;
  id?: string;
  name: string;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  venue: string | null;
  address: string | null;
  description: string | null;
  dress_code: string | null;
  image_url: string | null;
};

export type EditorProject = {
  id: string;
  title: string;
  slug: string | null;
  status: "draft" | "published";
  publishState?: string | null;
  publishedAt?: string | null;
  expiresAt?: string | null;
  updatedAt?: string | null;
  categorySlug: OccasionCategorySlug;
  occasionLabel: string;
  templateSlug: string;
  content: SiteContent;
  settings: SiteSettings;
  events: EditorEvent[];
  albums: AlbumWithMedia[];
  /** Storage-path → signed URL map for covers / backgrounds / event photos. */
  assetUrls: Record<string, string>;
};
