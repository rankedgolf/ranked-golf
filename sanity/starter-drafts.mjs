// Original editorial drafts. Nothing here is automatically published.
// Copy the existing scoring-plan article rather than rewriting it.
import { listArticles } from "../lib/articles/catalog.ts";

const section = (heading, paragraphs, bullets) => ({ heading, paragraphs, ...(bullets ? { bullets } : {}) });
const existing = listArticles()[0];
const articles = [
  { ...existing, articleKind: "educational-guide", tool: existing.tool.slug },
  {
    slug: "what-is-a-golf-score-differential",
    title: "What is a golf score differential? Why a lower score isn't always the better round",
    pillar: "handicaps-ratings",
    description: "Understand the difference between gross score and difficulty-adjusted performance, with two worked 18-hole examples.",
    articleKind: "educational-guide",
    tool: "score-differential-calculator",
    sources: [{ title: "USGA: What is a Score Differential?", url: "https://www.usga.org/content/usga/home-page/handicapping/world-handicap-system/world-handicap-system-usga-golf-faqs/faqs---what-is-a-score-differential.html" }],
    sections: [
      section("A score needs context", ["A gross score records the strokes you took. It doesn't explain the challenge presented by the tees. Rating and slope help put an adjusted score in context. For example, two par-72 courses can have different ratings and different slopes.", "For an 18-hole differential estimate, use the scoring record's adjusted gross score, the rating and slope of your actual tees and the applicable playing conditions adjustment (PCC)."]),
      section("Two rounds, different performances", ["The 18-hole calculation is 113 divided by slope, multiplied by adjusted gross score minus course rating minus PCC. For these hypothetical examples, assume PCC is zero. The lower result represents the better adjusted performance."], ["Adjusted score 82, rating 69.5, slope 115: approximately 12.3.", "Adjusted score 85, rating 74.0, slope 140: approximately 8.9."]),
      section("Keep your round records comparable", ["Use the rating and slope printed for the tees and rating applicable to your round. Never substitute a full-course rating for a nine-hole rating. Nine-hole scores require a different World Handicap System calculation, not simply the 18-hole calculator.", "A single differential is not an official Handicap Index. Ranked Golf's free calculator estimates one 18-hole differential, not a governing-body handicap. The USGA reference below also explains why additional adjustments may apply."]),
    ],
  },
  {
    slug: "30-minute-golf-practice-plan",
    title: "A 30-minute golf practice plan built around your last round",
    pillar: "practice-drills",
    description: "Turn your last scorecard into a short, focused practice session with a useful measurable takeaway.",
    articleKind: "educational-guide",
    sections: [
      section("Choose one problem", ["Review your last few scorecards. Pick one repeated scoring problem: penalty shots, awkward approach distances, poor speed control on long putts or unreliable contact around the green. Don't try to fix everything in half an hour.", "Set a target that you can record. For example, select ten putts from similar distances and count how many stop within a chosen target area. The exact distance is less important than using the same setup next time."]),
      section("Use three ten-minute blocks", ["Warm up gradually and choose a safe practice area. Adjust the practice activity to the facilities available."], ["Minutes 0–10: Establish your starting result with a few relaxed repetitions.", "Minutes 10–20: Practice the one skill you chose, using a consistent target and a full pre-shot routine.", "Minutes 20–30: Change the starting position or target between shots. Record the result of a short skills test."]),
      section("Transfer the session to the course", ["Write down the task, the result and what you will try in your next round. A useful outcome could be better target selection rather than a lower immediate score.", "Repeat the same test over several sessions before deciding whether it is improving. Note weather, surface or equipment changes that make comparisons less meaningful."]),
    ],
  },
  {
    slug: "home-golf-simulator-planning-checklist",
    title: "Planning a home golf simulator: what to decide before buying anything",
    pillar: "simulator-golf",
    description: "A planning checklist for choosing an indoor golf setup around usable space, your goals, compatibility and total cost.",
    articleKind: "buying-guide",
    disclosure: "This is a planning guide, not a hands-on review of specific simulator hardware. Verify all requirements with the manufacturers.",
    sections: [
      section("Start with the space, not the launch monitor", ["Measure the usable room, including obstructions, ceiling fixtures and the distance from the intended hitting position to the screen or net. Stand in the area and check your own swing clearance without a ball. Include both handednesses if others will use the setup.", "Manufacturer requirements differ. Compare the space requirements of the specific monitor, enclosure and mat you plan to use. Follow the equipment's installation and safety instructions."]),
      section("Decide how you will actually use it", ["A setup primarily for practice does not need to suit every virtual-course or league feature. List the metrics you care about, the software you want, and whether you will use a computer, tablet or dedicated device."], ["Check whether club data, putting or local multiplayer is supported by your proposed setup.", "Check software compatibility, subscriptions and computer requirements before purchase.", "Make an itemized budget for monitor, mat, ball containment, display, software and installation."]),
      section("Make the setup useful every week", ["Start with a repeatable session: a target-distance exercise, a simulated round with consistent settings or a practice drill with a recorded result. Keep indoor results separate from outdoor scoring records unless the platform explicitly supports the format.", "Write down the requirements your setup must meet, then compare actual product specifications and independent evidence. A lower-priced system that suits your room and goals may be more useful than a premium system that does not fit."]),
    ],
  },
  {
    slug: "golf-club-buying-checklist",
    title: "A practical golf club buying checklist: upgrade the problem, not the whole bag",
    pillar: "equipment-gear",
    description: "Identify a real performance gap, compare total costs and evaluate clubs without relying on a single best shot.",
    articleKind: "buying-guide",
    disclosure: "Research-based buying guidance. No hands-on testing or product endorsement is claimed.",
    sections: [
      section("Use your rounds as the starting point", ["Before shopping, look at your recent round notes and identify the decision or shot that consistently costs strokes. A club purchase may help, but lessons, practice or a different target may be the better investment.", "Write down your current clubs, comfortable carry distances and troublesome gaps. Avoid judging a club only by its loft label or the distance of one unusually good strike."]),
      section("Compare useful performance, not a highlight shot", ["If you have an opportunity to test, compare clubs using the same ball, target and conditions wherever possible. Record several representative swings rather than selecting the single longest shot."], ["Compare carry consistency and the spread of your misses.", "Check how the club fits the distances of the clubs already in your bag.", "Include the cost of fitting, adjustments, grips and any trade-in when comparing alternatives."]),
      section("Decide before you pay", ["Set a budget and describe what improvement would make the purchase worthwhile. Check the condition, return policy and whether you can test the club again before committing.", "If the comparison is inconclusive, wait. A reliable existing club is not a problem just because there is a newer version."]),
    ],
  },
  {
    slug: "how-to-plan-a-golf-trip",
    title: "How to plan a golf trip you'll actually enjoy",
    pillar: "courses-travel",
    description: "Build a course shortlist around travel time, tee options, pace, budget and the experience your group wants.",
    articleKind: "course-guide",
    sections: [
      section("Pick the experience first", ["A bucket-list round, a relaxed weekend with friends and a multi-course itinerary call for different plans. Agree on the number of rounds, preferred dates, travel radius and total budget before choosing courses.", "Consider the group's range of ability. Courses with suitable tee options and manageable travel logistics can be a better experience than squeezing too much golf into one day."]),
      section("Confirm the details directly", ["Course rates, tee-time policies, access requirements, maintenance schedules and seasonal availability can change. Confirm these with the course before booking nonrefundable travel."], ["Verify the date, tee time, group size, cancellation terms and whether carts are included.", "Allow extra time for travel, meals, check-in and warm-up.", "Review the course's scorecard and choose tees appropriate for the group."]),
      section("Create a trip record", ["Save the course names, dates, tee information and your scores. After each round note something memorable and something you would do differently. You can use those records to compare future trips without pretending the courses were equally difficult.", "For a multi-day trip, leave room for delays and recovery. A good day of golf does not need an unrealistic schedule to feel special."]),
    ],
  },
  {
    slug: "build-your-personal-golf-career",
    title: "Build your personal golf career: three ways to measure progress beyond your best score",
    pillar: "career-competition",
    description: "Make a personal golf season meaningful through consistency, smart goals and a record of your own milestones.",
    articleKind: "educational-guide",
    sections: [
      section("Choose a starting point", ["Your best score is exciting, but it cannot fully describe your golf season. Start with a few accurate round records and record the course, tees, holes played and score. Keep nine-hole and 18-hole scoring records separate.", "Select a goal that fits how often you can play and what you want to improve. A golfer who plays once a month should not have to chase a weekly round count."]),
      section("Track three types of progress", ["Create a personal record of the things you can influence rather than comparing yourself only with the strongest player."], ["Performance: a scoring milestone or comparable difficulty-adjusted round.", "Consistency: completing a realistic number of rounds or purposeful practice sessions.", "Exploration: visiting a new course, playing a different layout or learning a new format."]),
      section("Review the month and choose the next challenge", ["At the end of the month, compare your actual results against the target. Celebrate accomplishments that are supported by real records. If the target was unrealistic, reset it without treating the whole month as a failure.", "Ranked Golf is building a golf career around recorded rounds and progression. Keep personal goals separate from official sanctioned competitive standings, and verify the published eligibility and format rules before entering any event."]),
    ],
  }
];

export const starterDocuments = articles.map(article => ({
  type: "golfArticle",
  content: {
    title: article.title, slug: { _type: "slug", current: article.slug }, pillar: article.pillar,
    description: article.description, author: "Ranked Golf editorial", articleKind: article.articleKind,
    sections: article.sections.map((s, index) => ({ _type: "articleSection", _key: `section-${index}`, ...s })),
    sources: (article.sources || []).map((s, index) => ({ _type: "articleSource", _key: `source-${index}`, ...s })),
    ...(article.tool ? { tool: article.tool } : {}),
    ...(article.disclosure ? { disclosure: article.disclosure } : {}),
  }
}));
