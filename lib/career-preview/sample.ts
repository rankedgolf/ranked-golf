import type { PreviewRound } from "./snapshot";

// All course names, identities and scores are fictional.
export const sampleCourses = [
  { course_id: "sample-pine", course_name: "Pine Hollow (sample)", tee_box: "White", course_rating: 70.5, slope_rating: 121, par: 72 },
  { course_id: "sample-ridge", course_name: "Ridgeview (sample)", tee_box: "Blue", course_rating: 73.2, slope_rating: 137, par: 72 },
  { course_id: "sample-meadow", course_name: "Meadow Brook (sample)", tee_box: "White", course_rating: 68.7, slope_rating: 116, par: 70 },
];

export function sampleCareerRounds(today: string): PreviewRound[] {
  const courses = sampleCourses;
  const dateBefore = (days: number) => {
    const date = new Date(today + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() - days);
    return date.toISOString().slice(0, 10);
  };
  const rounds = [92, 88, 89, 85, 86, 82, 83, 79, 81, 76].map((score, index): PreviewRound => ({
    ...courses[index % courses.length],
    id: "sample-" + String(index + 1).padStart(2, "0"),
    played_at: dateBefore(3 * (10 - index)),
    holes: 18, score, round_type: "solo", is_flagged: false, event_id: null,
  }));
  rounds.push({
    ...courses[0], id: "sample-nine", played_at: dateBefore(1), holes: 9, score: 41,
    course_rating: 35.1, slope_rating: 119, par: 36, round_type: "solo", event_id: null, is_flagged: false,
  });
  return rounds;
}
