/** The Career research screens are intentionally local-only and default off.
 * Use an explicit flag AND a loopback Supabase URL. The flag is server-only.
 * This is a release guard, not authentication or a substitute for RLS.
 */
export function careerPreviewEnabled(env: {
  RANKED_GOLF_CAREER_PREVIEW?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
} = {
  RANKED_GOLF_CAREER_PREVIEW: process.env.RANKED_GOLF_CAREER_PREVIEW,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
}): boolean {
  if (env.RANKED_GOLF_CAREER_PREVIEW !== "local-v1") return false;
  try {
    const url = new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? "");
    return ["http:", "https:"].includes(url.protocol) &&
      ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) &&
      !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash;
  } catch {
    return false;
  }
}
