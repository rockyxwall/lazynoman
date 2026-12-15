---
name: novel-review
description: Write or structure a LazyNoman novel review post modeled on Fantasy Simulator. Use when creating, formatting, or auditing a novel review post (finished or unfinished/dropped).
---

# Novel Review

Structure novel review posts in `src/content/posts/YYYY/<slug>.md` following the `fantasy-simulator.md` format. Always apply the `humanizer` skill (`.agents/skills/humanizer/SKILL.md`) when writing or editing prose so there are no AI tells (em-dash spam, staged openers, not-X-but-Y, forced triads, stock AI words, or filler).

## 1. Frontmatter

```yaml
---
title: "<Novel Title>"
date: YYYY-MM-DD
url: /<slug>/
image: /images/YYYY/<slug>.jpg
description: "Review of <Novel Title> <Origin> web novel—a <brief premise/hook>. Is it worth reading?"
categories:
  - Novel
tags:
  - <Genre/Trope>
novel: <slug> # optional: only add if novel data exists for <slug>
draft: true
---
```

## 2. Standard Structure (Finished Novels)

1. **Intro Hook** (1–2 paragraphs) + `<!--more-->`
2. `## What to Expect` — Core premise, protagonist style, pacing, world-building.
3. `## Some Thoughts & Status` — Reading status table first, followed by brief commentary/review on reading experience and rating:

```markdown
| My Reading Status | Details |
|---|---|
| **Start Date** | DD/MM/YYYY |
| **End Date** | DD/MM/YYYY |
| **Status** | Completed (<N> Chapters) |
| **Total Words** | <N> words (~<X>M) |
| **Chapter Length** | ~<N> words/chapter |
| **Word Range** | <min> – <max> words (median: <med>) |
| **My Rating** | <X.X> / 5.0 Stars |
```

4. `## Should You Read This Novel?` — Start with a direct, first-person verdict paragraph (e.g. `If you like ..., then yes! Give it a go. I think...` or `No, it's a waste of time.`), followed directly by `Similar novels:` (and/or `Similar authors:`) with separate blockquote links (blank line between each, no `>` on the blank line):
   `  > [Title](/slug/)`
5. `## Thoughts While Reading` — Plain markdown `**Chapter X:** ...` reactions.
   - If **short**, place **before** `## Should You Read This Novel?`.
   - If **long**, place **after** `## Should You Read This Novel?`.
6. `## The Analysis` *(for finished/system-heavy novels)* — `### Story Arcs` table (`# | Arc & Chapters | Setting / Realm | Core Plot & Milestones`), plus themes/verdict as needed.
7. `## Frequently Asked Questions` — Common reader Q&A (`### Question?`).

## 3. Exceptions for Unfinished / Dropped / Paused Novels

When the novel is `Dropped`, `Paused`, or `Ongoing`:
- **Omit** `Total Words`, `Chapter Length`, and `Word Range` from the `My Reading Status` table (reserved for finished novels).
- Set `End Date` to `null` if dropped/ongoing without a set end date.
- Set `Status` to `Dropped (Chapter X)`, `Paused (Chapter X)`, or `Ongoing (Chapter X)`.
- **Omit** `## The Analysis` if dropped early or not focused on power systems/world-building.
- Pull `Start Date` and `My Rating` from `src/data/novels/lazydex-backup.json` if available.
- Keep `draft: true` until ready to publish.
