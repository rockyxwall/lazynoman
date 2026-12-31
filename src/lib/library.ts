import rawBackup from "../data/novels/lazydex-backup.json";

export type LibraryStatus =
  | "DROPPED"
  | "COMPLETED"
  | "PAUSED"
  | "PLANNING"
  | "CURRENT";

export interface RawBackupItem {
  title?: string;
  type?: string;
  format?: string;
  userStatus?: string;
  progress?: number;
  currentProgress?: number;
  progressTotal?: number;
  totalItems?: number;
  rating?: number;
  startDate?: number;
  endDate?: number;
  genres?: string[];
  notes?: string;
  description?: string;
  coverImageUrl?: string;
}

export interface LibraryItem {
  id: string;
  title: string;
  type: string;
  format: string;
  status: LibraryStatus;
  progress: number;
  progressTotal: number | null;
  rating: number | null;
  startDate: string | null;
  endDate: string | null;
  genres: string[];
  notes: string;
  description: string;
  image: string | null;
  reviewUrl: string | null;
}

export interface BucketStat {
  label: string;
  count: number;
  pct: number;
}

export interface LibraryStats {
  total: number;
  counts: Record<LibraryStatus, number>;
  dropRate: number;
  decidedDropRate: number;
  totalChapters: number;
  ratedCount: number;
  droppedBefore50Count: number;
  droppedBefore50Pct: number;
  dropHistogram: BucketStat[];
  ratingDistribution: BucketStat[];
  byYear: BucketStat[];
  byType: BucketStat[];
}

export interface ReviewRef {
  title: string;
  url: string;
  image?: string;
}

export function normalizeTitle(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function slugifyTitle(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatIsoDate(ms?: number | null): string | null {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return null;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return null;
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function cleanGenres(genres: unknown, title: string): string[] {
  if (!Array.isArray(genres)) return [];
  const normTitle = normalizeTitle(title);
  const seen = new Set<string>();
  const out: string[] = [];

  for (const g of genres) {
    if (typeof g !== "string") continue;
    const trimmed = g.trim();
    if (!trimmed || trimmed.length > 28) continue;
    const lower = trimmed.toLowerCase();
    if (
      lower.includes("chapter") ||
      lower.startsWith("author ") ||
      lower.includes("read ") ||
      (normTitle && normalizeTitle(trimmed) === normTitle)
    ) {
      continue;
    }
    if (seen.has(lower)) continue;
    seen.add(lower);
    out.push(trimmed);
  }
  return out;
}

const UNSAFE_LIBRARY_RE =
  /\b(milf'?s?|smut|erotic|erotica|shota|shotacon|loli|lolicon|ntr|slave harem|r-?18|lewd|hentai|porn|incest|strong sexual content|taboo content)\b/i;

function isUnsafeLibraryEntry(title: string, description: unknown): boolean {
  const desc = typeof description === "string" ? description : "";
  return UNSAFE_LIBRARY_RE.test(`${title} ${desc}`);
}

export function cleanDescription(_value: unknown): string {
  // Scraped aggregator synopses are intentionally suppressed to keep only original site content.
  return "";
}

function safeExternalImage(_value: unknown): string | null {
  // Hotlinked third-party aggregator covers are intentionally suppressed.
  return null;
}

export function toLibraryItems(
  rawItems: RawBackupItem[],
  reviews: ReviewRef[] = [],
  statusFilter?: LibraryStatus,
): LibraryItem[] {
  const reviewMap = new Map<string, ReviewRef>();
  for (const r of reviews) {
    const key = normalizeTitle(r.title);
    if (key) reviewMap.set(key, r);
  }

  const out: LibraryItem[] = [];
  for (const raw of rawItems) {
    const title = (raw.title ?? "").trim();
    const status = raw.userStatus as LibraryStatus | undefined;
    if (!title || !status) continue;
    if (statusFilter && status !== statusFilter) continue;
    if (isUnsafeLibraryEntry(title, raw.description)) continue;

    const progress =
      typeof raw.progress === "number" && Number.isFinite(raw.progress)
        ? Math.max(0, Math.round(raw.progress))
        : typeof raw.currentProgress === "number" &&
            Number.isFinite(raw.currentProgress)
          ? Math.max(0, Math.round(raw.currentProgress))
          : 0;

    const progressTotal =
      typeof raw.progressTotal === "number" &&
      Number.isFinite(raw.progressTotal) &&
      raw.progressTotal > 0
        ? Math.round(raw.progressTotal)
        : typeof raw.totalItems === "number" &&
            Number.isFinite(raw.totalItems) &&
            raw.totalItems > 0
          ? Math.round(raw.totalItems)
          : null;

    const rating =
      typeof raw.rating === "number" &&
      Number.isFinite(raw.rating) &&
      raw.rating > 0
        ? Math.round(raw.rating * 10) / 10
        : null;

    const matchedReview = reviewMap.get(normalizeTitle(title));
    const localImage = matchedReview?.image
      ? `/${matchedReview.image.replace(/^\//, "")}`
      : null;

    out.push({
      id: slugifyTitle(title),
      title,
      type: (raw.type ?? "NOVEL").toUpperCase(),
      format: (raw.format ?? "WEB_NOVEL").toUpperCase(),
      status,
      progress,
      progressTotal,
      rating,
      startDate: formatIsoDate(raw.startDate),
      endDate: formatIsoDate(raw.endDate),
      genres: cleanGenres(raw.genres, title),
      notes: typeof raw.notes === "string" ? raw.notes.trim() : "",
      description: cleanDescription(raw.description),
      image: localImage ?? safeExternalImage(raw.coverImageUrl),
      reviewUrl: matchedReview?.url ?? null,
    });
  }

  return out;
}

export function computeLibraryStats(items: LibraryItem[]): LibraryStats {
  const counts: Record<LibraryStatus, number> = {
    DROPPED: 0,
    COMPLETED: 0,
    PAUSED: 0,
    PLANNING: 0,
    CURRENT: 0,
  };

  let totalChapters = 0;
  let ratedCount = 0;
  let droppedBefore50Count = 0;

  const dropBuckets = [
    { label: "1–10", min: 1, max: 10, count: 0 },
    { label: "11–30", min: 11, max: 30, count: 0 },
    { label: "31–50", min: 31, max: 50, count: 0 },
    { label: "51–100", min: 51, max: 100, count: 0 },
    { label: "101–300", min: 101, max: 300, count: 0 },
    { label: "301+", min: 301, max: Infinity, count: 0 },
  ];

  const ratingBuckets = [
    { label: "1.x", min: 0.1, max: 1.99, count: 0 },
    { label: "2.x", min: 2.0, max: 2.99, count: 0 },
    { label: "3.x", min: 3.0, max: 3.99, count: 0 },
    { label: "4.x", min: 4.0, max: 4.99, count: 0 },
    { label: "5.0", min: 5.0, max: 5.5, count: 0 },
  ];

  const yearMap = new Map<string, number>();
  const typeMap = new Map<string, number>();

  for (const item of items) {
    if (item.status in counts) counts[item.status] += 1;
    totalChapters += item.progress;
    typeMap.set(item.type, (typeMap.get(item.type) ?? 0) + 1);

    if (item.startDate) {
      const year = item.startDate.slice(0, 4);
      yearMap.set(year, (yearMap.get(year) ?? 0) + 1);
    }

    if (item.rating !== null) {
      ratedCount += 1;
      for (const b of ratingBuckets) {
        if (item.rating >= b.min && item.rating <= b.max) {
          b.count += 1;
          break;
        }
      }
    }

    if (item.status === "DROPPED" && item.progress > 0) {
      if (item.progress <= 50) droppedBefore50Count += 1;
      for (const b of dropBuckets) {
        if (item.progress >= b.min && item.progress <= b.max) {
          b.count += 1;
          break;
        }
      }
    }
  }

  const total = items.length;
  const decided = counts.DROPPED + counts.COMPLETED;
  const pct = (n: number, d: number) =>
    d > 0 ? Math.round((n / d) * 1000) / 10 : 0;

  return {
    total,
    counts,
    dropRate: pct(counts.DROPPED, total),
    decidedDropRate: pct(counts.DROPPED, decided),
    totalChapters,
    ratedCount,
    droppedBefore50Count,
    droppedBefore50Pct: pct(droppedBefore50Count, counts.DROPPED),
    dropHistogram: dropBuckets.map((b) => ({
      label: b.label,
      count: b.count,
      pct: pct(b.count, counts.DROPPED),
    })),
    ratingDistribution: ratingBuckets.map((b) => ({
      label: b.label,
      count: b.count,
      pct: pct(b.count, ratedCount),
    })),
    byYear: [...yearMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, count]) => ({ label, count, pct: pct(count, total) })),
    byType: [...typeMap.entries()]
      .sort(([, a], [, b]) => b - a)
      .map(([label, count]) => ({ label, count, pct: pct(count, total) })),
  };
}

export function getRawLibraryItems(): RawBackupItem[] {
  const data = rawBackup as { items?: RawBackupItem[] };
  return Array.isArray(data.items) ? data.items : [];
}

export function getLibraryItems(
  reviews: ReviewRef[] = [],
  statusFilter?: LibraryStatus,
): LibraryItem[] {
  return toLibraryItems(getRawLibraryItems(), reviews, statusFilter);
}

export function getLibraryStats(reviews: ReviewRef[] = []): LibraryStats {
  return computeLibraryStats(getLibraryItems(reviews));
}
