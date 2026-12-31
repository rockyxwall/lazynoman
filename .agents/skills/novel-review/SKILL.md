---
name: novel-review
description: Write or structure a LazyNoman novel review post across 3 tiers (Full Review, Mid-Run/Dropped, Quick Drop). Keeps the site's natural voice with strict accuracy and formatting guardrails.
---

# Novel Review

Structure novel review posts in `src/content/posts/YYYY/<slug>.md` in LazyNoman's natural, direct first-person voice (modeled on `fantasy-simulator.md` and existing reviews). Always apply `.agents/skills/humanizer/SKILL.md` (or `.agents/skills/write-like-me/SKILL.md` when editing user drafts) so there are no AI tells.

## 0. Pick the Tier First

| Tier                  | When to Use                                   | Where It Lives                                                            |
| --------------------- | --------------------------------------------- | ------------------------------------------------------------------------- |
| **Full Review**       | Completed, or deep read (~150+ chapters)      | Standalone `src/content/posts/YYYY/<slug>.md`                             |
| **Mid-Run / Dropped** | Stopped or paused (~40–400 chapters)          | Standalone `src/content/posts/YYYY/<slug>.md`                             |
| **Quick Drop**        | Dropped early (~0–30 chapters) or 1-line note | Entry inside `src/content/posts/2026/dropped-novels-first-impressions.md` |

## 1. Frontmatter (Standalone Posts)

Only use fields validated by `src/content.config.ts`:

```yaml
---
title: "<Novel Title>"
date: YYYY-MM-DD
url: /<slug>/
image: /images/YYYY/<slug>.jpg # optional; omit if no verified local cover exists
description: "Review of <Novel Title> <Origin> web novel. <Brief premise/hook>. Is it worth reading?"
categories:
  - Novel
tags:
  - <Genre/Trope>
draft: true
---
```

_(Hold `novel: <slug>` until `NovelInfo.astro` credits `sourceUrl` and external rating sources.)_

## 2. Standard Structure (Full Review)

1. **Intro Hook** (1–2 paragraphs) + `<!--more-->`
2. `## What to Expect` — Core premise, protagonist style, pacing, world-building.
3. `## Some Thoughts & Status` — Reading status table first (`YYYY-MM-DD` dates only), followed by your honest commentary and rating:

```markdown
| My Reading Status  | Details                             |
| ------------------ | ----------------------------------- |
| **Start Date**     | YYYY-MM-DD                          |
| **End Date**       | YYYY-MM-DD                          |
| **Status**         | Completed (<N> Chapters)            |
| **Total Words**    | <N> words (~<X>M)                   |
| **Chapter Length** | ~<N> words/chapter                  |
| **Word Range**     | <min> – <max> words (median: <med>) |
| **My Rating**      | <X.X> / 5.0 Stars                   |
```

4. `## Should You Read This Novel?` — Direct first-person verdict (e.g. `If you like ..., then yes! Give it a go.` or `No, it's a waste of time.`), followed by `Similar novels:` (and/or `Similar authors:`) with separate blockquote links (blank line between each, no `>` on the blank line):
   `  > [Title](/slug/)` _(optional short note on why it fits)_
5. `## Thoughts While Reading` — Plain `**Chapter X:** ...` reactions.
   - Short log: place **before** `## Should You Read This Novel?`.
   - Long log: place **after** `## Should You Read This Novel?`.
6. `## The Analysis` _(finished / system-heavy novels only)_ — `### Story Arcs` table (`# | Arc & Chapters | Setting / Realm | Core Plot & Milestones`), plus power systems or themes as needed.
7. `## Frequently Asked Questions` — Short, evergreen reader Q&A (`### Question?`).

## 3. Mid-Run / Dropped / Paused Exceptions

- **Omit** `End Date` (never write `null`).
- **Omit** `Total Words`, `Chapter Length`, and `Word Range` (reserved for finished novels with verified stats).
- Set `Status` to `Dropped (Chapter X)`, `Paused (Chapter X)`, or `Ongoing (Chapter X)`.
- **Omit** `## The Analysis` unless the novel warrants it.
- Pull `Start Date`, `progress`, and `My Rating` from `src/data/novels/lazydex-backup.json` when available, without mentioning the backup file in the post.

## 4. Quick Drop Entry (Tier 3)

Add under `## Not For Me, Maybe For You` or `## Hard Drops` in `src/content/posts/2026/dropped-novels-first-impressions.md`:

- Add a row to `## Quick Index` linking `#<heading-slug>` (exact `github-slugger` ID).
- Heading `### <Novel Title>` + compact table (`Start Date` as `YYYY-MM-DD`, `Status`, `My Rating`, `Tags`).
- Short premise + honest take. No FAQ, no standalone stub post.

## 5. Quality Guardrails

- **Dates:** Always `YYYY-MM-DD` (never `DD/MM/YYYY`).
- **No `null` or placeholders:** Omit missing rows; no `??`, `TBD`, or `TODO`.
- **No internal leaks:** Never write `"the backup lists..."` or mention `lazydex-backup.json`.
- **No unsourced consensus:** Omit `## What Others Think` and FAQ hearsay unless linked to a real source.
- **No published → draft links:** Only link live URLs from published posts (`draft: false`).
- **Clean UTF-8:** Zero mojibake (`â€”`, `â†’`, corrupted emoji).
- **Consistent facts:** Status (`Paused` vs `Dropped`), chapter count, completion state, and rating math must match between table, prose, and FAQs.
- **No fake padding:** Never invent plot facts or fluff to hit a word count.
- **Keep `draft: true`** until ready to publish.

## 6. Cover Image Prompt (16:9 Expansion)

When expanding a portrait novel cover to 16:9 (via `image-generator` or Leonardo AI, model `auto`, style `dynamic`, cover as reference):

```text
expand the image to seamlessly without any compromise, only expand the background, don't add extra characters, don't copy past the same thing side by side, remove any watermarks, keep titles and text if present, keep character face intact if present
```
