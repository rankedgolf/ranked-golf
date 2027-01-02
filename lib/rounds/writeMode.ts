/** Experimental writes are limited to loopback or our verified hosted staging project. */
export const RANKED_GOLF_HOSTED_STAGING_PROJECT_REF = "ubjdyyxgqklgekprwzqq";

export function roundWriteMode(env: { RANKED_GOLF_TRANSACTIONAL_ROUNDS?: string; NEXT_PUBLIC_SUPABASE_URL?: string; RANKED_GOLF_STAGING_PROJECT_REF?: string } = {
  RANKED_GOLF_TRANSACTIONAL_ROUNDS: process.env.RANKED_GOLF_TRANSACTIONAL_ROUNDS,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  RANKED_GOLF_STAGING_PROJECT_REF: process.env.RANKED_GOLF_STAGING_PROJECT_REF,
}): "legacy" | "transactional" | "blocked" {
  const flag = env.RANKED_GOLF_TRANSACTIONAL_ROUNDS;
  if (!flag) return "legacy";
  if (!["staging-v1", "hosted-staging-v1"].includes(flag)) return "blocked";
  try {
    const url = new URL(env.NEXT_PUBLIC_SUPABASE_URL || "");
    if (flag === "hosted-staging-v1") {
      const ref = env.RANKED_GOLF_STAGING_PROJECT_REF || "";
      return ref === RANKED_GOLF_HOSTED_STAGING_PROJECT_REF &&
        url.origin === `https://${ref}.supabase.co` && !url.username && !url.password &&
        url.pathname === "/" && !url.search && !url.hash ? "transactional" : "blocked";
    }
    return ["http:", "https:"].includes(url.protocol) && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)
      ? "transactional" : "blocked";
  } catch { return "blocked"; }
}
