import type { MetadataRoute } from "next";
import { golfTools } from "@/lib/tools/catalog";
import { siteOrigin } from "@/lib/tools/site";
import { articlePath } from "@/lib/articles/catalog";
import { listPublicArticles } from "@/lib/articles/sanity";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = ["", "/tools", "/blog", "/how-it-works", "/ranking-system",
    "/leaderboard", "/xp-leaderboard", "/xp-rules", "/events", "/courses", "/players", "/pricing",
    ...golfTools.map(tool => `/tools/${tool.slug}`)];
  const articles = await listPublicArticles().catch((error: unknown) => {
    console.error("Ranked Golf sitemap: editorial CMS unavailable", error);
    return [];
  });
  return [
    ...paths.map(path => ({ url: siteOrigin + path })),
    ...articles.map(article => ({
      url: siteOrigin + articlePath(article.slug),
      lastModified: article.updatedAt,
    })),
  ];
}
