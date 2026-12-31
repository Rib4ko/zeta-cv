import type { MetadataRoute } from "next";
import { GUIDES, inEachLanguage } from "@/lib/guides";
import { HOMES, SITE_URL } from "@/lib/site";

const full = (paths: Record<string, string>) =>
  Object.fromEntries(Object.entries(paths).map(([lang, path]) => [lang, SITE_URL + path]));

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...Object.values(HOMES).map((path) => ({ url: SITE_URL + path, alternates: { languages: full(HOMES) } })),
    ...GUIDES.map((guide) => ({
      url: SITE_URL + guide.path,
      lastModified: guide.updated,
      ...(guide.twin && { alternates: { languages: full(inEachLanguage(guide)) } }),
    })),
  ];
}
