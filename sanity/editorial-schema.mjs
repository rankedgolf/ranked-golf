// Schema source snapshot for the hosted Ranked Golf Editorial Studio.
// Hosted Studio is the deployed source of truth; update it via Studio schema tools.
// Keep this snapshot synchronized with every approved hosted schema change.
const list = (values) => values.map(([title, value]) => ({ title, value }));
const field = (name, type, title, extra = {}) => ({ name, type, title, ...extra });
export const schema = [{
  name: "golfArticle",
  title: "Golf article",
  type: "document",
  fields: [
    field("title", "string", "Article title"),
    field("slug", "slug", "URL slug", { options: { source: "title", maxLength: 96 }, description: "Keep the slug stable after publication." }),
    field("pillar", "string", "Editorial pillar", { options: { list: list([
      ["Scoring & Improvement", "scoring-improvement"],
      ["Handicaps & Ratings", "handicaps-ratings"],
      ["Practice & Drills", "practice-drills"],
      ["Simulator Golf", "simulator-golf"],
      ["Equipment & Gear", "equipment-gear"],
      ["Courses & Travel", "courses-travel"],
      ["Career & Competitive Golf", "career-competition"],
    ]) } }),
    field("description", "text", "Summary", { rows: 3, description: "Article summary and default search description." }),
    field("author", "string", "Author / byline"),
    field("articleKind", "string", "Editorial format", { options: { list: list([
      ["Educational guide", "educational-guide"], ["Buying guide (researched)", "buying-guide"], ["Hands-on review", "hands-on-review"],
      ["Course or destination guide", "course-guide"], ["Ranked Golf product guide", "product-guide"]
    ]) }, description: "Do not label a guide as a hands-on review unless the writer has actually tested the product." }),
    field("seoTitle", "string", "Optional SEO title"),
    field("seoDescription", "text", "Optional SEO description", { rows: 2 }),
    field("publishedAt", "datetime", "Publication date", { description: "Set to the actual date of publication, not an invented earlier date. Optional." }),
    field("reviewedAt", "date", "Editorial review date", { description: "Set only when an editor has checked the article and its sources." }),
    field("coverImage", "image", "Cover image", { options: { hotspot: true }, fields: [field("alt", "string", "Image description")] }),
    field("sections", "array", "Article sections", { of: [{
      type: "object", name: "articleSection", title: "Section", fields: [
        field("heading", "string", "Section heading"),
        field("paragraphs", "array", "Paragraphs", { of: [{ type: "text" }] }),
        field("bullets", "array", "Optional bullet points", { of: [{ type: "string" }] }),
      ]
    }] }),
    field("disclosure", "text", "Commercial / editorial disclosure", { rows: 3, description: "Required editorially for affiliate links, sponsorship, gifted gear and other material relationships." }),
    field("sources", "array", "Sources", { of: [{
      type: "object", name: "articleSource", title: "Source", fields: [
        field("title", "string", "Source name"), field("url", "url", "HTTPS source URL")
      ],
    }] }),
    field("tool", "string", "Related Ranked Golf calculator (optional)", { options: { list: list([
      ["Break 90 Score Planner", "break-90-score-planner"],
      ["Score Differential Calculator", "score-differential-calculator"],
      ["Course Handicap Calculator", "course-handicap-calculator"],
    ]) } }),
  ],
}];
