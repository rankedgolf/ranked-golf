// Server-side, tokenless public-content reader for the dedicated Ranked Golf CMS.
// Do not add a draft/read token, or use a project belonging to another product.
import { getArticle, listArticles, type GolfArticle } from "./catalog";
import { getEditorialPillar } from "./pillars";
import { golfTools } from "../tools/catalog";

export const editorialProjectId = "vdb96d7b";
export const editorialDataset = "production";
const apiVersion = "2025-02-19";

const publishedFilter = '_type == "golfArticle" && !(_id in path("drafts.**")) && !(_id in path("versions.**")) && defined(slug.current) && defined(title) && defined(description) && defined(author) && defined(pillar) && count(sections) > 0 && !(defined(publishedAt) && dateTime(publishedAt) > dateTime(now()))';
const projection = '_id, "slug": slug.current, title, description, pillar, author, "updatedAt": _updatedAt, publishedAt, seoTitle, seoDescription, articleKind, disclosure, "coverImage": coverImage{"url": asset->url, alt}, sections[]{heading, paragraphs, bullets}, sources[]{title,url}, tool';

export const publishedArticlesQuery = `*[${publishedFilter}] | order(coalesce(publishedAt,_createdAt) desc, _id asc){${projection}}`;
export const publishedArticleQuery = `*[${publishedFilter} && slug.current == $slug][0...2]{${projection}}`;

const validSlug = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 96 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const str = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;
const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(str).filter((item): item is string => !!item) : [];
function date(value: unknown): string | undefined {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) return;
  return new Date(value).toISOString();
}
function https(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch { /* Invalid links are omitted. */ }
}

export function parsePublishedArticle(raw: unknown): GolfArticle | undefined {
  if (!record(raw) || typeof raw._id !== "string" || /^(drafts|versions)\./.test(raw._id)) return;
  const { slug } = raw;
  const pillar = getEditorialPillar(raw.pillar);
  const title = str(raw.title), description = str(raw.description), author = str(raw.author);
  const updatedAt = date(raw.updatedAt), publishedAt = date(raw.publishedAt);
  if (!validSlug(slug) || !pillar || !title || !description || !author || !updatedAt) return;
  if (publishedAt && Date.parse(publishedAt) > Date.now()) return;
  const sections = Array.isArray(raw.sections) ? raw.sections.flatMap(section => {
    if (!record(section)) return [];
    const heading = str(section.heading), paragraphs = strings(section.paragraphs), bullets = strings(section.bullets);
    return heading && (paragraphs.length || bullets.length) ? [{ heading, paragraphs, bullets }] : [];
  }) : [];
  if (!sections.length) return;
  const sources = Array.isArray(raw.sources) ? raw.sources.flatMap(source => {
    if (!record(source)) return [];
    const title = str(source.title), url = https(source.url);
    return title && url ? [{ title, url }] : [];
  }) : [];
  const selectedTool = golfTools.find(tool => tool.slug === raw.tool);
  const cover = record(raw.coverImage) ? raw.coverImage : undefined;
  const url = https(cover?.url), alt = str(cover?.alt);
  const coverImage = url && alt && url.startsWith(`https://cdn.sanity.io/images/${editorialProjectId}/${editorialDataset}/`) ? { url, alt } : undefined;
  return {
    slug, title, description, category: pillar.title, pillar: pillar.slug, author,
    updatedAt, publishedAt, status: "published", sections, sources,
    seoTitle: str(raw.seoTitle), seoDescription: str(raw.seoDescription),
    disclosure: str(raw.disclosure), articleKind: str(raw.articleKind), coverImage,
    tool: selectedTool ? { slug: selectedTool.slug, title: selectedTool.title, description: selectedTool.description } : undefined,
  };
}

export function buildQueryUrl(query: string, parameters: Record<string, string> = {}) {
  const url = new URL(`https://${editorialProjectId}.api.sanity.io/v${apiVersion}/data/query/${editorialDataset}`);
  url.searchParams.set("perspective", "published");
  url.searchParams.set("query", query);
  for (const [key, value] of Object.entries(parameters)) url.searchParams.set(`$${key}`, JSON.stringify(value));
  return url;
}

async function queryPublished(query: string, parameters: Record<string, string> = {}) {
  const options: RequestInit & { next: { revalidate: number } } = { next: { revalidate: 60 } };
  const response = await fetch(buildQueryUrl(query, parameters), options);
  if (!response.ok) throw new Error(`Ranked Golf editorial CMS returned HTTP ${response.status}`);
  const payload: unknown = await response.json();
  if (!record(payload) || !Array.isArray(payload.result)) throw new Error("Invalid editorial CMS response");
  return payload.result as unknown[];
}

// The public editorial dataset is ready. Production uses Sanity automatically,
// while local tests can use the offline catalog or explicitly opt into the CMS.
export function editorialCmsEnabled() {
  return process.env.RANKED_GOLF_SANITY_ENABLED === "true" ||
    (process.env.RANKED_GOLF_SANITY_ENABLED !== "false" && process.env.NODE_ENV === "production");
}

// Use Sanity's image CDN for resizing and compression rather than routing
// every blog image through the application's image optimization proxy.
export function editorialImageUrl(source: string, width: 800 | 1200) {
  const url = new URL(source);
  url.searchParams.set("w", String(width));
  url.searchParams.set("h", String(Math.round(width * 9 / 16)));
  url.searchParams.set("fit", "crop");
  url.searchParams.set("fm", "webp");
  url.searchParams.set("q", "85");
  return url.toString();
}

export async function listPublicArticles(): Promise<GolfArticle[]> {
  if (!editorialCmsEnabled()) return listArticles();
  const results = await queryPublished(publishedArticlesQuery);
  const parsed = results.map(parsePublishedArticle).filter((article): article is GolfArticle => !!article);
  // Conflicting slugs aren't routed or indexed until corrected by an editor.
  const counts = new Map<string, number>();
  for (const raw of results) {
    if (record(raw) && validSlug(raw.slug)) counts.set(raw.slug, (counts.get(raw.slug) ?? 0) + 1);
  }
  return parsed.filter(article => counts.get(article.slug) === 1);
}

export async function getPublicArticle(slug: string): Promise<GolfArticle | undefined> {
  if (!validSlug(slug)) return;
  if (!editorialCmsEnabled()) return getArticle(slug);
  const results = await queryPublished(publishedArticleQuery, { slug });
  if (results.length !== 1) return;
  const article = parsePublishedArticle(results[0]);
  return article?.slug === slug ? article : undefined;
}
