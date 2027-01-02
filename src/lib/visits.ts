/**
 * Counts steps such as "a CV was added" as anonymous page views in Vercel's visitor statistics.
 * Never pass anything from a CV.
 */
export function countStep(step: "cv-added" | "cv-written" | "cv-improved" | "experience-added" | "cv-downloaded" | "cv-sent" | "cv-told" | "cv-told-undone"): void {
  const { va } = window as { va?: (event: "pageview", data: { route: string; path: string }) => void };
  va?.("pageview", { route: `/${step}`, path: `/${step}` });
}
