import { CAREER_RATING_ESTABLISHED_ROUNDS, CAREER_RATING_WINDOW } from "@/lib/rating-research/careerRating";
import { ROUND_EQUATION, RATING_NOTICE, RATING_AFFILIATION } from "@/lib/rating-research/rating-notice";

export function RatingExplanation(){
 return <>
  <p><strong>Round Rating</strong> measures one eligible 18-hole score against the rating and slope for the tees you played. A score matching the course rating earns 100 points. Lower scores earn more, even above 100.</p>
  <p className="break-words font-mono">{ROUND_EQUATION}</p>
  <p>For example, shooting 84 on tees rated 72.0 with a slope of 120 earns a Round Rating of 88.7.</p>
  <p><strong>Career Rating</strong> averages your latest {CAREER_RATING_WINDOW} eligible Round Ratings by date played. With fewer rounds, every eligible rating counts. We average before rounding the display to one decimal place.</p>
  <p>Your estimate is provisional for the first {CAREER_RATING_ESTABLISHED_ROUNDS-1} rated rounds and established from round {CAREER_RATING_ESTABLISHED_ROUNDS}. Nine-hole and simulator rounds leave it unchanged.</p>
  <p>Tee status is separate. A provisional tee can count toward your personal rating while its scores stay out of XP standings. Community confirmation checks tee details only.</p>
 </>;
}

export default function RatingGuide(){
 return <details className="mt-3 text-sm leading-6">
  <summary className="cursor-pointer font-semibold underline underline-offset-4">How Ranked Golf calculates ratings</summary>
  <div className="mt-2 space-y-2"><RatingExplanation/><p>{RATING_NOTICE} {RATING_AFFILIATION}</p></div>
 </details>;
}
