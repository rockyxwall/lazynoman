import { describe, expect, it } from "vitest";
import {
  cleanGenres,
  computeLibraryStats,
  formatIsoDate,
  normalizeTitle,
  slugifyTitle,
  toLibraryItems,
} from "../../src/lib/library";

describe("library helpers", () => {
  it("normalizes titles with punctuation and fullwidth colons", () => {
    expect(normalizeTitle("Awakening：The Infinite Evolution!")).toBe(
      "awakening the infinite evolution",
    );
  });

  it("produces stable anchor slug for Brother Dao", () => {
    expect(
      slugifyTitle(
        "Brother Dao Took the Entertainment Industry by Storm, Fans Beg Me Not to Kill Anymore",
      ),
    ).toBe(
      "brother-dao-took-the-entertainment-industry-by-storm-fans-beg-me-not-to-kill-anymore",
    );
  });

  it("formats timestamps to YYYY-MM-DD and ignores invalid values", () => {
    expect(formatIsoDate(Date.UTC(2024, 4, 12))).toBe("2024-05-12");
    expect(formatIsoDate(undefined)).toBeNull();
    expect(formatIsoDate(0)).toBeNull();
  });

  it("strips scraped junk genres and title echoes", () => {
    expect(
      cleanGenres(
        [
          "Global Game: AFK In The Zombie Apocalypse Game",
          "Global Game full chapters",
          "author Empire Black Knight",
          "System",
          "system",
          "Apocalypse",
        ],
        "Global Game: AFK In The Zombie Apocalypse Game",
      ),
    ).toEqual(["System", "Apocalypse"]);
  });

  it("filters by status, matches reviews, and computes stats", () => {
    const raw = [
      {
        title: "Alpha Novel",
        type: "NOVEL",
        format: "WEB_NOVEL",
        userStatus: "DROPPED",
        progress: 10,
        rating: 2.0,
        startDate: Date.UTC(2024, 0, 5),
        genres: ["System"],
        notes: "Too slow",
      },
      {
        title: "Beta Novel",
        type: "NOVEL",
        format: "WEB_NOVEL",
        userStatus: "DROPPED",
        progress: 120,
        rating: 3.5,
        startDate: Date.UTC(2025, 2, 1),
      },
      {
        title: "Gamma Novel",
        type: "MANGA",
        format: "MANGA",
        userStatus: "COMPLETED",
        progress: 200,
        rating: 4.5,
        startDate: Date.UTC(2025, 6, 10),
      },
    ];
    const reviews = [{ title: "Alpha Novel!", url: "/alpha-novel/" }];
    const dropped = toLibraryItems(raw, reviews, "DROPPED");
    expect(dropped).toHaveLength(2);
    expect(dropped[0].reviewUrl).toBe("/alpha-novel/");

    const all = toLibraryItems(raw, reviews);
    const stats = computeLibraryStats(all);
    expect(stats.total).toBe(3);
    expect(stats.counts.DROPPED).toBe(2);
    expect(stats.counts.COMPLETED).toBe(1);
    expect(stats.dropRate).toBe(66.7);
    expect(stats.decidedDropRate).toBe(66.7);
    expect(stats.totalChapters).toBe(330);
    expect(stats.droppedBefore50Count).toBe(1);
    expect(stats.byType.map((t) => t.label)).toEqual(["NOVEL", "MANGA"]);
  });
});
