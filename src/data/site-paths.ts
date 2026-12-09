const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export function siteHref(path: string) {
  return path.startsWith("/") && !path.startsWith("//") ? base + path : path;
}

export function withoutSiteBase(path: string) {
  if (base && path === base) return "/";
  return path.startsWith(base + "/") ? path.slice(base.length) : path;
}
