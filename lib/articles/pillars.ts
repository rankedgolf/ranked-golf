export const editorialPillars = [
  { slug: "scoring-improvement", title: "Scoring & Improvement", description: "Scoring goals, course management and smarter decisions." },
  { slug: "handicaps-ratings", title: "Handicaps & Ratings", description: "Understand course difficulty, differentials and golf ratings." },
  { slug: "practice-drills", title: "Practice & Drills", description: "Purposeful range, short-game and putting practice." },
  { slug: "simulator-golf", title: "Simulator Golf", description: "Home setups, indoor practice and virtual golf." },
  { slug: "equipment-gear", title: "Equipment & Gear", description: "Buying guides, original reviews and equipment decisions." },
  { slug: "courses-travel", title: "Courses & Travel", description: "Golf destinations, course preparation and travel planning." },
  { slug: "career-competition", title: "Career & Competitive Golf", description: "Personal progress, challenges, formats and amateur competition." },
] as const;

export type PillarSlug = typeof editorialPillars[number]["slug"];

export function getEditorialPillar(slug: unknown) {
  return editorialPillars.find(pillar => pillar.slug === slug);
}
