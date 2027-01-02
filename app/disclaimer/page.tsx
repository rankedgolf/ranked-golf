import { RatingExplanation } from "@/app/career/RatingGuide";
import { RATING_NOTICE, RATING_AFFILIATION } from "@/lib/rating-research/rating-notice";
export default function DisclaimerPage() {
  return (
    <main className="min-h-screen p-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-4xl font-bold">
          Disclaimer
        </h1>

        <p className="mt-4 text-sm text-gray-500">
          Updated January 1, 2027
        </p>

        <div className="mt-8 space-y-6 text-gray-700">
          <section>
            <h2 className="text-2xl font-bold">
              General Information
            </h2>

            <p className="mt-2">
              Ranked Golf is an independent golf
              rankings, competition, and social
              platform intended for entertainment,
              community engagement, and competitive
              tracking purposes.
            </p>
          </section>

          <section id="ratings" className="scroll-mt-20 space-y-3">
            <h2 className="text-2xl font-bold">Independent golf ratings</h2>
            <p>{RATING_NOTICE} {RATING_AFFILIATION}</p>
            <RatingExplanation/>
            <p>Use the handicap or eligibility records required by your club or event organizer for competition. Ranked Golf does not issue or certify an official handicap.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold">Rankings &amp; statistics</h2>

            <p className="mt-2">
              Rankings and statistics may change over
              time as rounds, verification status,
              and platform systems evolve.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold">
              User-Submitted Content
            </h2>

            <p className="mt-2">
              Ranked Golf relies on user-submitted
              scores, verification systems, and
              community reporting. While efforts are
              made to maintain integrity and fair
              competition, Ranked Golf cannot
              guarantee the accuracy of all submitted
              information.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold">
              Competitive Events
            </h2>

            <p className="mt-2">
              Future competitive events, tournaments,
              prize structures, or cash-based
              competitions may be subject to
              additional rules, eligibility
              requirements, geographic restrictions,
              and legal considerations.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold">
              No Professional Advice
            </h2>

            <p className="mt-2">
              Information provided through Ranked Golf
              does not constitute professional golf,
              financial, legal, or wagering advice.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold">
              Platform Availability
            </h2>

            <p className="mt-2">
              Ranked Golf may modify, suspend, or
              discontinue features, memberships,
              rankings systems, or events at any time
              without notice.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}