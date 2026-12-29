/** Offline release-candidate catalog. Once Sanity is enabled, its published content is authoritative. */
import type { PillarSlug } from "./pillars";
export type GolfArticle = {
  slug: string;
  title: string;
  description: string;
  category: string;
  pillar: PillarSlug;
  seoTitle?: string;
  seoDescription?: string;
  publishedAt?: string;
  coverImage?: { url: string; alt: string };
  disclosure?: string;
  articleKind?: string;
  author: string;
  updatedAt: string;
  status: "draft" | "release-candidate" | "published";
  sections: readonly {
    heading: string;
    paragraphs: readonly string[];
    bullets?: readonly string[];
  }[];
  tool?: { slug: string; title: string; description: string };
  sources: readonly { title: string; url: string }[];
};

const articles: readonly GolfArticle[] = [
  {
    slug: "how-to-break-90-in-golf",
    title: "How to break 90 in golf: a practical scoring plan",
    description: "Build an 18-hole scoring budget, avoid expensive mistakes and use your own round history to plan your first score in the 80s.",
    category: "Scoring & Improvement",
    pillar: "scoring-improvement",
    author: "Ranked Golf editorial",
    updatedAt: "2026-12-28",
    status: "release-candidate",
    sections: [
      {
        heading: "Start with a score of 89, not a perfect round",
        paragraphs: [
          "Breaking 90 means finishing 18 holes in 89 strokes or fewer. On a par-72 course, that gives you 17 strokes above par. One par and 17 bogeys adds up to exactly 89. You don't need a birdie to get there.",
          "Think of each hole as part of a budget rather than an isolated win or loss. On a par-70 layout your budget is 19 over par; on a par-73 layout it is 16. Check the scorecard first and use the actual par of the tees you intend to play.",
          "A bogey-friendly plan is a starting point, not a rule that every hole must be played in the same way. It should fit your own distances, misses and course difficulty.",
        ],
      },
      {
        heading: "Make room for the holes that get away",
        paragraphs: [
          "If you expect several doubles, plan how pars elsewhere might offset them. Here are three example scorecards on a par-72 course, with no birdies needed. Each totals 18 holes and 17 strokes above par.",
        ],
        bullets: [
          "1 par, 17 bogeys, 0 doubles = 89.",
          "4 pars, 11 bogeys, 3 doubles = 89.",
          "6 pars, 7 bogeys, 5 doubles = 89.",
        ],
      },
      {
        heading: "Choose the next shot, not just the lowest possible score",
        paragraphs: [
          "Before a tee shot, choose a target that leaves room for your usual miss. If getting to the green in regulation would require a shot you rarely execute, consider a safer position that leaves a comfortable next shot.",
          "After finding trouble, separate the recovery shot from the scoring plan. If the direct line is blocked, getting back into a playable position may be a better option than trying to recover every lost stroke at once. Make that decision using the actual hazards and your ability, rather than following a blanket rule about club selection.",
          "If you have already spent more of your budget than planned, keep making the most useful next decision. A big number on one hole does not require an aggressive response on the next.",
        ],
      },
      {
        heading: "Track what cost you strokes after the round",
        paragraphs: [
          "Your total score tells you whether you achieved the goal. A few extra notes can tell you what to work on. Review your own last three cards and identify a recurring problem rather than assuming every part of your game needs the same amount of practice.",
        ],
        bullets: [
          "Record penalty strokes and holes with a double bogey or worse.",
          "Note which approach distances and short-game situations felt uncomfortable.",
          "Record putts if you have reliable counts; look at the preceding shots as well.",
          "Pick one specific focus for the next practice session and one for the next round.",
        ],
      },
      {
        heading: "Build a repeatable plan",
        paragraphs: [
          "Before playing again, enter the course par and target score in the free scoring planner below. Choose an example budget that includes room for a few mistakes. After the round, compare the actual card with your plan. If you saved two strokes but still shot 91, you have progress worth recording.",
          "When comparing scores across different courses or tees, look beyond gross score alone. Keep your tee information with each round. The score planner is simply an arithmetic planning tool; it does not predict what you will shoot or issue a handicap.",
          "Keep the plan realistic, play by the rules and count your actual strokes. The goal is to build a repeatable scoring process, not to guarantee that the next scorecard will be under 90.",
        ],
      },
    ],
    tool: {
      slug: "break-90-score-planner",
      title: "Try the free score planner",
      description: "Set your course par and score target. Compare pars, bogeys and doubles before your next round.",
    },
    sources: [],
  },
];

export function listArticles() {
  return articles.filter(article => article.status === "release-candidate")
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.slug.localeCompare(b.slug));
}

export function getArticle(slug: string) {
  return listArticles().find(article => article.slug === slug);
}

export function articlePath(slug: string) {
  return `/blog/${slug}`;
}
