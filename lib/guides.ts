import { cache } from "react";
import { api, ApiError } from "@/lib/backend";

export type Guide = {
  id: string; slug: string; title: string; seo_title: string | null; description: string | null; excerpt: string | null; body_md?: string;
  cover_url: string | null; cover_alt: string | null; author_name: string; category: string; tags: string[];
  publish_at: string; published_at: string | null; updated_at: string; noindex: boolean; canonical_url: string | null; related_paths: string[];
};

/** Published guides (Admin → SEO → Guides). Empty when the API is down or migration 067 hasn't run. */
export const getGuides = cache(async (): Promise<Guide[]> => {
  try { return (await api<{ articles: Guide[] }>("/seo/articles", { revalidate: 120 })).articles ?? []; } catch { return []; }
});
export const getGuide = cache(async (slug: string): Promise<Guide | null> => {
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  try { return (await api<{ article: Guide }>(`/seo/articles/${slug}`, { revalidate: 120 })).article; }
  catch (e) { if (e instanceof ApiError && e.status === 404) return null; throw e; }
});
