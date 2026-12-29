export const golfTools = [
  {
    slug: 'course-handicap-calculator',
    title: 'Course Handicap Calculator',
    description: 'Calculate your Course Handicap, Playing Handicap and net-par target for 9 or 18 holes, using your actual tee ratings.',
    intro: 'Find out how many strokes you receive or give back on your next round. Compare different tees and apply the handicap allowance for your competition.',
    formula: 'Course Handicap = Handicap Index × (Slope Rating ÷ 113) + Course Rating − par',
    example: 'With a 12.0 Handicap Index, 72.0 Course Rating, 130 Slope Rating and par 72, your Course Handicap is 14. At a 95% allowance your Playing Handicap is 13. Your gross net-par target is 86.',
    question: 'What is the difference between Course Handicap and Playing Handicap?',
    answer: 'Course Handicap is the number of strokes used for handicap purposes on the selected tees. Playing Handicap applies a competition’s allowance to the unrounded Course Handicap, then rounds the result. A competition may also have additional adjustments, such as when players use tees with different pars.',
    source: 'https://www.usga.org/handicapping/roh/Content/rules/6%201b%209%20holes.htm',
    highlights: ['9 & 18 holes', 'Playing Handicap', 'Net-par target'],
    icon: 'handicap',
  },
  {
    slug: 'score-differential-calculator',
    title: 'Golf Score Differential Calculator',
    description: 'Understand your round relative to the course difficulty. Calculate an 18-hole differential or the played-nine component using your adjusted gross score, rating and slope.',
    intro: 'A 79 on one course can be a stronger performance than a 75 on another. See how your round stacks up when the difficulty of the tees is taken into account.',
    formula: '18-hole Score Differential = (Adjusted Gross Score − Course Rating − PCC) × 113 ÷ Slope Rating',
    example: 'An adjusted gross score of 85 on tees rated 72.0 with slope 130 and PCC 0 produces an estimated differential of 11.3. The same 85 on tees rated 74.0 with slope 140 produces 8.9.',
    question: 'Can I use a 9-hole result as an official Handicap Index differential?',
    answer: 'Not on its own. Under the current World Handicap System, the played-nine differential is combined, before rounding, with an expected nine-hole differential supplied by the authorized handicap system. This tool shows only the played-nine component. It does not double a nine-hole score or claim to calculate an official 18-hole differential from nine holes.',
    source: 'https://www.usga.org/handicapping/roh/content/rules/5%201b%20Calculation%20of%20a%20Score%20Differential9Hole.htm',
    highlights: ['9 & 18 holes', 'Difficulty adjusted', 'PCC supported'],
    icon: 'differential',
  },
  {
    slug: 'break-90-score-planner',
    title: 'Break 90 Golf Score Planner',
    description: 'Build a realistic scoring budget to break 100, 90, 80 or your own target. Plan all your pars, birdies, bogeys and more.',
    intro: 'Turn a scoring goal into a plan for every hole. See how many shots you can afford to lose, experiment with different scoring mixes, and see exactly what needs to improve.',
    formula: 'Maximum strokes relative to par = score to break − 1 − course par',
    example: 'To break 90 on par 72, you need 89 or better. Five pars, nine bogeys and four doubles equal 89. You can also reach 89 with one par and 17 bogeys.',
    question: 'Do I need birdies to break 90?',
    answer: 'No. On par 72, a round with one par and 17 bogeys is 89. Birdies save strokes, but converting a double into a bogey also saves one. Use the plan to find changes that fit your game rather than chasing a perfect round.',
    source: null,
    highlights: ['Custom score goals', 'Full scoring mix', '9 & 18 holes'],
    icon: 'planner',
  },
] as const;

export type ToolSlug = typeof golfTools[number]['slug'];
export type Holes = 9 | 18;

// WHS rounding: exact halfway values round upwards (including minus differentials).
// Small epsilon compensates for ordinary floating-point error at decimal ties.
export function roundUpAtHalf(value: number, places = 0) {
  const factor = 10 ** places;
  const scaled = value * factor;
  const result = Math.round(scaled + Number.EPSILON * Math.max(1, Math.abs(scaled)) * 4) / factor;
  return Object.is(result, -0) ? 0 : result;
}

export function validTee(rating: number, slope: number, holes: Holes) {
  return Number.isFinite(rating) && rating >= (holes === 9 ? 20 : 45) && rating <= (holes === 9 ? 45 : 90)
    && Number.isInteger(slope) && slope >= 55 && slope <= 155;
}

export function validPar(par: number, holes: Holes) {
  return Number.isInteger(par) && par >= holes * 3 && par <= holes * 5;
}

export function calculateHandicap(index: number, rating: number, slope: number, par: number, holes: Holes = 18, allowance = 100) {
  if (!Number.isFinite(index) || index > 54 || index < -54 || !validTee(rating, slope, holes) || !validPar(par, holes)
    || !Number.isFinite(allowance) || allowance < 0 || allowance > 100) return null;
  const appliedIndex = holes === 9 ? roundUpAtHalf(index / 2, 1) : index;
  const unrounded = appliedIndex * slope / 113 + rating - par;
  const course = roundUpAtHalf(unrounded);
  const playing = roundUpAtHalf(unrounded * allowance / 100);
  return { course, playing, unrounded, appliedIndex, netParTarget: par + course, competitionNetParTarget: par + playing };
}

// Preserve the original public helper signatures for other callers and tests.
export function courseHandicap(index: number, rating: number, slope: number, par: number, holes: Holes = 18) {
  return calculateHandicap(index, rating, slope, par, holes)?.course ?? null;
}

export function calculateDifferential(score: number, rating: number, slope: number, pcc: number, holes: Holes = 18) {
  if (!Number.isInteger(score) || score < holes || score > holes * 20 || !validTee(rating, slope, holes) || ![-1, 0, 1, 2, 3].includes(pcc)) return null;
  const appliedPcc = holes === 9 ? pcc / 2 : pcc;
  const raw = (score - rating - appliedPcc) * 113 / slope;
  return { raw, differential: roundUpAtHalf(raw, 1), appliedPcc, ratingGap: score - rating, adjustedRatingGap: score - rating - appliedPcc };
}

export function scoreDifferential(score: number, rating: number, slope: number, pcc: number, holes: Holes = 18) {
  return calculateDifferential(score, rating, slope, pcc, holes)?.differential ?? null;
}

export const scoreCategories = [
  { key: 'eagles', label: 'Eagles', delta: -2, color: 'bg-emerald-800' },
  { key: 'birdies', label: 'Birdies', delta: -1, color: 'bg-emerald-500' },
  { key: 'pars', label: 'Pars', delta: 0, color: 'bg-sky-500' },
  { key: 'bogeys', label: 'Bogeys', delta: 1, color: 'bg-amber-300' },
  { key: 'doubles', label: 'Doubles', delta: 2, color: 'bg-orange-500' },
  { key: 'triples', label: 'Triples', delta: 3, color: 'bg-rose-500' },
  { key: 'quadruples', label: 'Quadruples', delta: 4, color: 'bg-rose-800' },
] as const;
export type ScoreKey = typeof scoreCategories[number]['key'];
export type ScoreMix = Record<Exclude<ScoreKey, 'bogeys'>, number>;

export function planScore(holes: Holes, par: number, target: number, mix: ScoreMix) {
  if (!validPar(par, holes) || !Number.isInteger(target) || target <= holes || target > holes * 12 ||
      !Object.values(mix).every(count => Number.isInteger(count) && count >= 0 && count <= holes)) return null;
  const allocated = Object.values(mix).reduce((sum, count) => sum + count, 0);
  if (allocated > holes) return null;
  const distribution: Record<ScoreKey, number> = { ...mix, bogeys: holes - allocated };
  const relativeToPar = scoreCategories.reduce((sum, {key, delta}) => sum + distribution[key] * delta, 0);
  const score = par + relativeToPar;
  if (score < holes) return null;
  return { score, distribution, relativeToPar, maxScore: target - 1, budget: target - 1 - par, strokesToSave: Math.max(0, score - target + 1), cushion: target - 1 - score };
}

// Build a simple feasible illustration, favoring bogeys/pars/doubles rather than assuming birdies.
// Return null when the requested goal needs a mix outside the supported eagle-to-quadruple range.
export function suggestedMix(holes: Holes, par: number, target: number): ScoreMix | null {
  if (!validPar(par, holes) || !Number.isInteger(target) || target <= holes || target > holes * 12) return null;
  const budget = target - 1 - par;
  if (budget < -2 * holes) return null;
  const mix: ScoreMix = { eagles: 0, birdies: 0, pars: 0, doubles: 0, triples: 0, quadruples: 0 };
  if (budget < 0) {
    const belowPar = -budget;
    mix.eagles = Math.max(0, belowPar - holes);
    mix.birdies = belowPar - mix.eagles * 2;
    mix.pars = holes - mix.eagles - mix.birdies;
  } else if (budget <= holes) {
    mix.pars = holes - budget;
  } else {
    // Use only bogeys and doubles for a conservative plan, even if the target is much higher.
    mix.doubles = Math.min(holes, budget - holes);
  }
  return planScore(holes, par, target, mix) ? mix : null;
}
