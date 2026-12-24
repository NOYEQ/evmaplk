export const BASE_PATH = "/powerevlk";

export function withBasePath(path: string): string {
  if (!path.startsWith("/")) {
    return `${BASE_PATH}/${path}`;
  }
  return `${BASE_PATH}${path}`;
}

export function getCanonicalSiteUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL || "https://noyeq.com/powerevlk";
  const trimmed = configured.replace(/\/+$/, "");
  if (trimmed.endsWith(BASE_PATH)) {
    return trimmed;
  }
  // Keep explicit custom URL if it already includes a subpath, otherwise append /powerevlk
  try {
    const parsed = new URL(trimmed);
    if (parsed.pathname === "/" || parsed.pathname === "") {
      return `${trimmed}${BASE_PATH}`;
    }
    return trimmed;
  } catch {
    return `https://noyeq.com${BASE_PATH}`;
  }
}
