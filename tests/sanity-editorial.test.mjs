import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { listArticles, getArticle } from "../lib/articles/catalog.ts";
import { editorialPillars, getEditorialPillar } from "../lib/articles/pillars.ts";
import { golfTools } from "../lib/tools/catalog.ts";
import { schema } from "../sanity/editorial-schema.mjs";
import { starterDocuments } from "../sanity/starter-drafts.mjs";

const cms = {};
new Function("exports", "require", ts.transpileModule(readFileSync("lib/articles/sanity.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText)(cms, name => {
  const deps = { "./catalog": { listArticles, getArticle }, "./pillars": { getEditorialPillar }, "../tools/catalog": { golfTools } };
  assert.ok(deps[name], name);
  return deps[name];
});

const fixture = {
  _id: "published-one", slug: "new-guide", title: "New guide", description: "Summary",
  author: "Ranked Golf editorial", pillar: "practice-drills", updatedAt: "2025-06-01T12:00:00Z",
  sections: [{ heading: "Practice", paragraphs: ["Use a target."] }],
  sources: [{ title: "Unsafe", url: "javascript:alert(1)" }, { title: "Reference", url: "https://example.com/guide" }],
};

test("each editorial pillar has an original starter draft and a matching Studio option", () => {
  const options = schema[0].fields.find(field => field.name === "pillar").options.list;
  assert.deepEqual(options.map(option => option.value), editorialPillars.map(pillar => pillar.slug));
  assert.deepEqual(new Set(starterDocuments.map(doc => doc.content.pillar)), new Set(editorialPillars.map(pillar => pillar.slug)));
  assert.equal(starterDocuments.length, 7);
  for (const doc of starterDocuments) {
    assert.equal(doc.type, "golfArticle");
    assert.ok(doc.content.sections.length >= 3);
    assert.equal(doc.content.publishedAt, undefined);
  }
});

test("CMS validates public article content, tool links and image ownership", () => {
  const article = cms.parsePublishedArticle({ ...fixture, tool: "score-differential-calculator", coverImage: {
    url: "https://cdn.sanity.io/images/vdb96d7b/production/example.png", alt: "Golf course"
  } });
  assert.equal(article.status, "published");
  assert.equal(article.category, "Practice & Drills");
  assert.equal(article.tool.slug, "score-differential-calculator");
  assert.equal(article.coverImage.alt, "Golf course");
  assert.equal(article.sources.length, 1);
  assert.equal(cms.parsePublishedArticle({ ...fixture, tool: "../admin", coverImage: { url: "https://cdn.sanity.io/images/other/production/test.png", alt: "Other" } }).tool, undefined);
  assert.equal(cms.parsePublishedArticle({ ...fixture, coverImage: { url: "https://cdn.sanity.io/images/other/production/test.png", alt: "Other" } }).coverImage, undefined);
});

test("CMS reader rejects drafts, release versions, scheduled dates, malformed content and invalid slugs", () => {
  for (const overrides of [{ _id: "drafts.one" }, { _id: "versions.release.one" }, { publishedAt: "2999-01-01" }, { slug: "../admin" }, { pillar: "unknown" }, { sections: [] }]) {
    assert.equal(cms.parsePublishedArticle({ ...fixture, ...overrides }), undefined);
  }
});

test("public query is pinned to Ranked Golf project and parameters are encoded", () => {
  const url = cms.buildQueryUrl(cms.publishedArticleQuery, { slug: 'x"]' });
  assert.equal(url.origin, "https://vdb96d7b.api.sanity.io");
  assert.match(url.pathname, /\/v2025-02-19\/data\/query\/production$/);
  assert.equal(url.searchParams.get("perspective"), "published");
  assert.equal(url.searchParams.get("$slug"), JSON.stringify('x"]'));
  assert.match(url.searchParams.get("query"), /slug.current == \$slug/);
});

test("feature images use the dedicated Sanity CDN and appropriately sized WebP", () => {
  const image = new URL(cms.editorialImageUrl("https://cdn.sanity.io/images/vdb96d7b/production/example.png", 800));
  assert.equal(image.origin, "https://cdn.sanity.io");
  assert.equal(image.searchParams.get("w"), "800");
  assert.equal(image.searchParams.get("h"), "450");
  assert.equal(image.searchParams.get("fm"), "webp");
});

test("production automatically uses the published CMS without environment setup", (t) => {
  const previousNode = process.env.NODE_ENV;
  const previousFlag = process.env.RANKED_GOLF_SANITY_ENABLED;
  t.after(() => {
    if (previousNode === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNode;
    if (previousFlag === undefined) delete process.env.RANKED_GOLF_SANITY_ENABLED;
    else process.env.RANKED_GOLF_SANITY_ENABLED = previousFlag;
  });
  process.env.NODE_ENV = "production";
  delete process.env.RANKED_GOLF_SANITY_ENABLED;
  assert.equal(cms.editorialCmsEnabled(), true);
  process.env.RANKED_GOLF_SANITY_ENABLED = "false";
  assert.equal(cms.editorialCmsEnabled(), false);
});

test("configured CMS uses newly published articles, never falls back on empty or failed CMS, and excludes duplicate slugs", async (t) => {
  const original = process.env.RANKED_GOLF_SANITY_ENABLED;
  t.after(() => {
    if (original === undefined) delete process.env.RANKED_GOLF_SANITY_ENABLED;
    else process.env.RANKED_GOLF_SANITY_ENABLED = original;
  });
  delete process.env.RANKED_GOLF_SANITY_ENABLED;
  assert.equal((await cms.listPublicArticles())[0].slug, "how-to-break-90-in-golf");
  process.env.RANKED_GOLF_SANITY_ENABLED = "true";
  const fetchMock = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url.searchParams.get("perspective"), "published");
    assert.equal(options.next.revalidate, 60);
    return Response.json({ result: [fixture] });
  });
  assert.equal((await cms.getPublicArticle("new-guide")).title, "New guide");
  assert.equal((await cms.listPublicArticles()).length, 1);
  fetchMock.mock.mockImplementation(async () => Response.json({ result: [] }));
  assert.deepEqual(await cms.listPublicArticles(), []);
  assert.equal(await cms.getPublicArticle("how-to-break-90-in-golf"), undefined);
  fetchMock.mock.mockImplementation(async () => Response.json({ result: [fixture, { ...fixture, _id: "duplicate" }] }));
  assert.deepEqual(await cms.listPublicArticles(), []);
  assert.equal(await cms.getPublicArticle("new-guide"), undefined);
  fetchMock.mock.mockImplementation(async () => new Response("Unavailable", { status: 503 }));
  await assert.rejects(cms.listPublicArticles(), /HTTP 503/);
});
