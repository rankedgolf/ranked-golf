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
  {
    slug: 'handicap-index-calculator',
    title: 'Golf Handicap Calculator – Handicap Index Estimator',
    description: 'Free golf handicap calculator: estimate your Handicap Index from 3–20 recent Score Differentials or 18-hole rounds. See the scores that count and the calculation.',
    intro: 'Understand how your best recent rounds shape your handicap. Enter finalized differentials from your scoring record, or calculate preliminary differentials from 18-hole scores and tee ratings. See exactly which rounds count.',
    formula: 'Estimate = average of the lowest qualifying differentials + small-record adjustment (maximum 54.0)',
    example: 'Five differentials of 12.0, 15.2, 16.4, 18.1 and 21.0 produce an estimate of 12.0. With 20 records, eight low differentials count.',
    question: 'Is this an official Handicap Index?',
    answer: 'No. This is a baseline estimate. Finalized 18-hole-equivalent differentials are the most reliable input; score-entry mode is preliminary. It does not reproduce exceptional score reductions, soft or hard caps, committee adjustments, or the expected-score calculation for nine-hole rounds. An authorized golf club or association maintains your official record.',
    source: 'https://www.usga.org/handicapping/roh/Content/rules/5%202a%20For%20Fewer%20Than%2020%20Scores.htm',
    highlights: ['Differentials or 18-hole scores', 'Counting rounds', 'Independent estimate'],
    icon: 'index',
  },
  {
    slug: 'golf-club-distance-calculator',
    title: 'Golf Club Distance Chart & Gapping Calculator',
    description: 'Create a free golf club distance chart from your measured carry distances. Compare average and typical carry, shot spread and yardage gaps for each golf club.',
    intro: 'Know the distance for each golf club. Measure your real carry distances, create a personal yardage chart, identify gaps and print a reference for your next round.',
    formula: 'Typical carry = median of measured carries; club gap = difference between neighboring median carries',
    example: 'Seven-iron carries of 145, 150, 155, 155 and 160 yards have a median of 155 and an average of 153. A six-iron median of 168 leaves a 13-yard gap.',
    question: 'Should I enter carry or total distance?',
    answer: 'Enter carry only, measured to where the ball lands, in a single unit. Total distance includes rollout and varies with ground conditions. Use comparable normal shots and repeat sessions to build a more reliable chart; these measurements do not predict every future shot.',
    source: 'https://www.trackman.com/blog/what-is-carry',
    highlights: ['Personal carry chart', 'Yards or metres', 'Club gaps & spread'],
    icon: 'distance',
  },
  {
    slug: 'golf-simulator-room-planner',
    title: 'Golf Simulator Room Dimensions & Planner',
    description: 'Plan your home golf simulator room size. Compare width, depth and ceiling height with device guidance, screen setback and ball-to-screen spacing before buying.',
    intro: 'How much space do you need for a home golf simulator? Measure the clear room, choose a launch monitor and compare your layout with published equipment guidance.',
    formula: 'Available depth = clear room depth − screen setback − ball-to-screen gap − device-to-ball gap',
    example: 'In an 18 ft deep room with a 1.5 ft screen setback, 8 ft ball-to-screen gap and 7.5 ft device-to-ball gap, 1 ft remains for the device and any further clearance.',
    question: 'Does meeting the dimensions mean my simulator is safe to use?',
    answer: 'No. A room-fit check is a preliminary planning aid, not a safety certification. Follow the exact launch monitor, impact screen, net and enclosure manuals. Verify unobstructed swing clearance for everyone, protect walls and ceilings, and account for mat thickness, fixtures and ricochets.',
    source: 'https://www8.garmin.com/manuals/webhelp/GUID-E2BBF6BE-4276-436F-B697-59ABEFD61933/EN-US/GUID-88F65277-47D4-403D-8F79-719CAA256D6B.html',
    highlights: ['Feet or metres', 'Device-specific guidance', 'Layout & budget check'],
    icon: 'simulator',
  },
] as const;

// Stableford is intentionally not part of the current public release.
export const plannedGolfTools = [
  {
    slug: 'stableford-points-calculator',
    title: 'Stableford Points Calculator',
    description: 'Calculate gross or net Stableford points hole by hole for 9 or 18 holes, including handicap strokes and picked-up holes.',
    intro: 'Turn your scorecard into Stableford points. See how each hole contributes, identify points lost and compare your total against a net-par pace.',
    formula: 'Points = maximum of 0 and (2 + hole par − net strokes); no score returned = 0',
    example: 'On a par 4, a gross 5 normally earns one point. With one handicap stroke on the hole, net 4 earns two points.',
    question: 'What happens if I pick up on a hole?',
    answer: 'A hole without a returned score earns zero points. Choose Pick up explicitly. Blank fields are unplayed or incomplete, not automatic zeroes. This tool uses standard Stableford with par as the target, not a modified scoring format.',
    source: 'https://www.usga.org/content/usga/home-page/custom-search-pages/rules/2019-golf-rules-and-interpretations/fr-rule-21.html',
    highlights: ['Gross & net', '9 & 18 holes', 'Hole-by-hole points'],
    icon: 'stableford',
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

// Baseline calculation for eligible, already-finalized 18-hole-equivalent differentials.
// The authorized handicap system may apply additional safeguards or adjustments.
export function estimateHandicapIndex(differentials: number[]) {
  const n = differentials.length;
  if (n < 3 || n > 20 || !differentials.every(value => Number.isFinite(value) && value >= -54 && value <= 300 && Math.abs(value * 10 - Math.round(value * 10)) < 1e-8)) return null;
  const count = n <= 5 ? 1 : n <= 8 ? 2 : n <= 11 ? 3 : n <= 14 ? 4 : n <= 16 ? 5 : n <= 18 ? 6 : n === 19 ? 7 : 8;
  const adjustment = n === 3 ? -2 : (n === 4 || n === 6) ? -1 : 0;
  const sorted = differentials.map((value,index)=>({value,index})).sort((a,b)=>a.value-b.value||a.index-b.index);
  const counting = sorted.slice(0,count);
  const average = counting.reduce((sum,item)=>sum+item.value,0)/count;
  if (!Number.isFinite(average)) return null;
  const baseline = roundUpAtHalf(average+adjustment,1);
  return { index: Math.min(54,baseline), baseline, count, adjustment, average, counting, total: n, capped: baseline>54 };
}

export type StablefordHole = { par: number; score: number | null; strokes: number; pickedUp: boolean };
export function stablefordPoints(hole: StablefordHole) {
  if(!Number.isInteger(hole.par)||hole.par<3||hole.par>6||!Number.isInteger(hole.strokes)||Math.abs(hole.strokes)>10) return null;
  if(hole.pickedUp) return 0;
  if(hole.score===null||!Number.isInteger(hole.score)||hole.score<1||hole.score>30) return null;
  return Math.max(0,2+hole.par-(hole.score-hole.strokes));
}
export function summarizeStableford(holes: StablefordHole[]) {
  if(holes.length!==9&&holes.length!==18)return null;
  const points=holes.map(stablefordPoints);
  if(points.some(p=>p===null)) return null;
  const scores=points as number[];
  return { points:scores, total:scores.reduce((sum,p)=>sum+p,0), parPace:holes.length*2,
    gross:holes.some(h=>h.pickedUp)?null:holes.reduce((sum,h)=>sum+(h.score??0),0),
    net:holes.some(h=>h.pickedUp)?null:holes.reduce((sum,h)=>sum+(h.score??0)-h.strokes,0),
    handicapStrokes:holes.reduce((sum,h)=>sum+h.strokes,0),
    zeroHoles:scores.filter(p=>p===0).length, threePlus:scores.filter(p=>p>=3).length };
}

export type ClubShotRecord={club:string; shots:number[]};
export function calculateClubGaps(records: ClubShotRecord[]) {
  if(records.length<1||records.length>14) return null;
  const names=records.map(r=>r.club.trim().toLowerCase());
  if(names.some(n=>!n)||new Set(names).size!==names.length) return null;
  if(records.some(r=>r.shots.length<1||r.shots.length>50||r.shots.some(v=>!Number.isFinite(v)||v<=0||v>500))) return null;
  const summaries=records.map(r=>{
    const sorted=[...r.shots].sort((a,b)=>a-b), n=sorted.length, mid=Math.floor(n/2);
    const median=n%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
    const average=sorted.reduce((sum,x)=>sum+x,0)/n;
    return {club:r.club.trim(),median,average,min:sorted[0],max:sorted[n-1],spread:sorted[n-1]-sorted[0],count:n};
  }).sort((a,b)=>b.median-a.median);
  const gaps=summaries.slice(0,-1).map((r,i)=>({longer:r.club,shorter:summaries[i+1].club,gap:r.median-summaries[i+1].median,overlap:summaries[i+1].max>=r.min}));
  return { clubs:summaries, gaps, shots:summaries.reduce((sum,r)=>sum+r.count,0) };
}
