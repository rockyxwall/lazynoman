export const POST_URL_REGEX = /^\/[A-Za-z0-9][A-Za-z0-9_-]*\/$/;

export const RESERVED_ROUTES = new Set([
  "/admin/",
  "/posts/",
  "/categories/",
  "/tags/",
  "/search/",
  "/newsletter/",
  "/rss/",
  "/404/",
  "/privacy/",
  "/terms-conditions/",
  "/recommendations/",
]);

/**
 * Trim string items and remove duplicates while preserving first-seen order.
 */
export function dedupeStrings(items) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const output = [];
  for (const item of items) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    output.push(trimmed);
  }
  return output;
}

/**
 * Normalize a post slug or URL path to `/slug/` and verify it complies with
 * LazyNoman's route contract and does not collide with reserved site routes.
 */
export function validatePostSlug(slugOrUrl) {
  if (typeof slugOrUrl !== "string") {
    throw new Error("Post URL must be a string.");
  }
  const trimmed = slugOrUrl.trim();
  const normalized = trimmed.startsWith("/")
    ? trimmed.endsWith("/")
      ? trimmed
      : `${trimmed}/`
    : `/${trimmed.replace(/\/+$/, "")}/`;

  if (!POST_URL_REGEX.test(normalized)) {
    throw new Error(
      `Invalid post URL "${normalized}": must start with a letter/number and contain only A-Z, a-z, 0-9, _ or -.`,
    );
  }
  if (RESERVED_ROUTES.has(normalized.toLowerCase())) {
    throw new Error(
      `Post URL "${normalized}" collides with reserved site route.`,
    );
  }
  return normalized;
}

/**
 * Remove incomplete rating or empty publisher objects so NovelInfo.astro never
 * receives a truthy rating object without a numeric score.
 */
export function sanitizeNovelData(data) {
  if (!data || typeof data !== "object") return {};
  const next = { ...data };

  if (next.rating && typeof next.rating === "object") {
    if (typeof next.rating.score !== "number" || !Number.isFinite(next.rating.score)) {
      delete next.rating;
    }
  } else if ("rating" in next && !next.rating) {
    delete next.rating;
  }

  if (next.publishers && typeof next.publishers === "object") {
    const original =
      typeof next.publishers.original === "string"
        ? next.publishers.original.trim()
        : "";
    const english =
      typeof next.publishers.english === "string"
        ? next.publishers.english.trim()
        : "";
    if (!original && !english) {
      delete next.publishers;
    } else {
      next.publishers = {
        ...(original ? { original } : {}),
        ...(english ? { english } : {}),
      };
    }
  }

  return next;
}

/**
 * Parse key="value" or positional args inside Hugo shortcode previews.
 */
export function parseShortcodeArgs(raw) {
  const values = {};
  for (const match of String(raw ?? "").matchAll(
    /([\w-]+)=(?:"([^"]*)"|'([^']*)'|([^\s]+))/g,
  )) {
    values[match[1]] = match[2] ?? match[3] ?? match[4];
  }
  return values;
}
