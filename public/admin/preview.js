import {
  dedupeStrings,
  parseShortcodeArgs,
  sanitizeNovelData,
  validatePostSlug,
} from "/admin/preview-helpers.js";

const { CMS, h, rf } = window;

function toPlainObject(value) {
  if (!value) return null;
  return typeof value.toJS === "function" ? value.toJS() : value;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderNovelHeader({ novel, title, date, categories, imageUrl }) {
  const assocNames = Array.isArray(novel.associatedNames)
    ? novel.associatedNames
    : [];
  const chineseOrAssoc =
    assocNames.find((name) => /[\u4e00-\u9fff]/.test(name)) ?? assocNames[0];
  const statusSource =
    `${novel.statusInCoo ?? ""} ${novel.translation ?? ""}`.toLowerCase();
  const isCompleted = statusSource.includes("complete");
  const isHiatus = !isCompleted && statusSource.includes("hiatus");
  const statusDot = isCompleted
    ? "status-completed"
    : isHiatus
      ? "status-hiatus"
      : "status-ongoing";
  const statusText = isCompleted
    ? "Completed"
    : isHiatus
      ? "Hiatus"
      : "Ongoing";

  const chapterMatch =
    novel.statusInCoo?.match(/(\d+)\s*chapters?/i)?.[1] ??
    novel.wordCount?.match(/(\d+)\s*chapters?/i)?.[1] ??
    (novel.statusInCoo
      ? novel.statusInCoo.replace(/\(.*?\)/g, "").trim()
      : "N/A");
  const lengthDisplay = novel.wordCount?.split("(")[0]?.trim() ?? "N/A";
  const ratingScore =
    typeof novel.rating?.score === "number" && Number.isFinite(novel.rating.score)
      ? novel.rating.score.toFixed(1)
      : null;

  const chips = Array.from(
    new Set([
      ...(Array.isArray(novel.genres) ? novel.genres : []),
      ...(Array.isArray(novel.tags) ? novel.tags.slice(0, 8) : []),
    ]),
  );

  return h(
    "header",
    { className: "novel-review-header" },
    h(
      "div",
      null,
      h("h1", { className: "article-title", "data-key-path": "title" }, title),
      chineseOrAssoc && h("p", { className: "novel-subtitle" }, chineseOrAssoc),
    ),
    h(
      "div",
      { className: "meta" },
      h(
        "div",
        { className: "meta-left" },
        date && h("time", { "data-key-path": "date" }, String(date)),
      ),
      categories.length > 0 &&
        h(
          "div",
          { className: "chips", "data-key-path": "categories" },
          categories.map((cat) => h("span", { key: cat, className: "chip" }, cat)),
        ),
    ),
    h(
      "div",
      { className: "novel-hero-layout" },
      imageUrl &&
        h(
          "figure",
          { className: "novel-cover-figure", "data-key-path": "image" },
          h("img", {
            className: "novel-cover-img",
            src: imageUrl,
            alt: `${title} cover`,
          }),
        ),
      h(
        "div",
        { className: "novel-stats-grid", "data-key-path": "novel" },
        h(
          "div",
          { className: "stat-tile" },
          h("span", { className: "stat-label" }, "Status"),
          h(
            "div",
            { className: "stat-value-wrap" },
            h("span", { className: `status-dot ${statusDot}` }),
            h("span", { className: "stat-value" }, statusText),
          ),
        ),
        h(
          "div",
          { className: "stat-tile" },
          h("span", { className: "stat-label" }, "Rating"),
          h(
            "div",
            { className: "stat-value-wrap" },
            ratingScore
              ? h(
                  rf,
                  null,
                  h("span", { className: "stat-value stat-value-rating" }, `★ ${ratingScore}`),
                  novel.rating?.votes &&
                    h("span", { className: "stat-sub" }, `(${novel.rating.votes})`),
                )
              : h("span", { className: "stat-value" }, "N/A"),
          ),
        ),
        h(
          "div",
          { className: "stat-tile" },
          h("span", { className: "stat-label" }, "Chapters"),
          h("div", { className: "stat-value-wrap" }, h("span", { className: "stat-value" }, chapterMatch)),
        ),
        h(
          "div",
          { className: "stat-tile" },
          h("span", { className: "stat-label" }, "Length"),
          h("div", { className: "stat-value-wrap" }, h("span", { className: "stat-value" }, lengthDisplay)),
        ),
        h(
          "div",
          { className: "stat-tile" },
          h("span", { className: "stat-label" }, "Author"),
          h("div", { className: "stat-value-wrap" }, h("span", { className: "stat-value" }, novel.author || "N/A")),
        ),
        h(
          "div",
          { className: "stat-tile" },
          h("span", { className: "stat-label" }, "Release"),
          h(
            "div",
            { className: "stat-value-wrap" },
            h("span", { className: "stat-value" }, novel.year ? String(novel.year) : "N/A"),
          ),
        ),
      ),
    ),
    (novel.description || chips.length > 0) &&
      h(
        "details",
        { className: "novel-drawer", open: true },
        h("summary", { className: "drawer-summary" }, "Synopsis & Tags ▾"),
        h(
          "div",
          { className: "drawer-content" },
          novel.description &&
            h(
              "div",
              null,
              h("div", { className: "drawer-section-title" }, "Synopsis"),
              h("div", { className: "drawer-synopsis-box" }, novel.description),
            ),
          chips.length > 0 &&
            h(
              "div",
              null,
              h("div", { className: "drawer-section-title" }, "Genres & Tags"),
              h(
                "div",
                { className: "drawer-tags-cloud" },
                chips.map((tag) => h("span", { key: tag, className: "drawer-tag" }, tag)),
              ),
            ),
        ),
      ),
  );
}

function PostPreview({ entry, widgetFor, getAsset, fieldsMetaData }) {
  const data = toPlainObject(entry.get("data")) ?? {};
  const title = data.title || "Untitled Post";
  const date = data.date || "";
  const categories = Array.isArray(data.categories) ? data.categories : [];
  const tags = Array.isArray(data.tags) ? data.tags : [];
  const imagePath = data.image || "";
  const imageUrl = imagePath ? getAsset(imagePath)?.toString() : null;
  const novelSlug = data.novel || "";
  const novelData = novelSlug
    ? toPlainObject(fieldsMetaData?.getIn(["novel", "novels", novelSlug]))
    : null;

  return h(
    "div",
    { className: "preview-shell" },
    h(
      "article",
      { className: "reading" },
      data.draft === true && h("div", { className: "draft-banner" }, "Draft"),
      novelData
        ? renderNovelHeader({
            novel: novelData,
            title,
            date,
            categories,
            imageUrl,
          })
        : h(
            rf,
            null,
            h(
              "header",
              { className: "article-header" },
              h("h1", { className: "article-title", "data-key-path": "title" }, title),
              h(
                "div",
                { className: "meta" },
                h(
                  "div",
                  { className: "meta-left" },
                  date && h("time", { "data-key-path": "date" }, String(date)),
                ),
              ),
              categories.length > 0 &&
                h(
                  "div",
                  { className: "chips", "data-key-path": "categories" },
                  categories.map((cat) =>
                    h("span", { key: cat, className: "chip" }, cat),
                  ),
                ),
            ),
            imageUrl &&
              h("img", {
                className: "article-image",
                src: imageUrl,
                alt: `${title} featured image`,
                "data-key-path": "image",
              }),
          ),
      h("div", { className: "article-body", "data-key-path": "body" }, widgetFor("body")),
      tags.length > 0 &&
        h(
          "footer",
          { className: "article-tags", "data-key-path": "tags" },
          h(
            "div",
            { className: "chips" },
            tags.map((tag) => h("span", { key: tag, className: "chip" }, `#${tag}`)),
          ),
        ),
    ),
  );
}

function PagePreview({ entry, widgetFor }) {
  const title = entry.getIn(["data", "title"]) || "Untitled Page";
  return h(
    "div",
    { className: "preview-shell" },
    h(
      "article",
      { className: "reading" },
      h(
        "header",
        { className: "article-header" },
        h("h1", { className: "article-title", "data-key-path": "title" }, title),
      ),
      h("div", { className: "article-body", "data-key-path": "body" }, widgetFor("body")),
    ),
  );
}

CMS.registerPreviewStyle("/admin/preview.css");
CMS.registerPreviewTemplate("posts", PostPreview);
for (const singleton of ["recommendations", "privacy", "terms-conditions"]) {
  CMS.registerPreviewTemplate(singleton, PagePreview);
}

CMS.registerEditorComponent({
  id: "more-split",
  label: "Excerpt Break (more)",
  fields: [],
  pattern: /^<!--more-->$/m,
  fromBlock: () => ({}),
  toBlock: () => "<!--more-->",
  toPreview: () => '<div class="more-divider">Excerpt Break (more)</div>',
});

CMS.registerEditorComponent({
  id: "chapter-thought",
  label: "Chapter Thought / Spoiler",
  fields: [
    { name: "summary", label: "Chapter & Spoiler Title", widget: "string" },
    { name: "body", label: "Context / Spoiler Text", widget: "text" },
  ],
  pattern: /^<details>\s*<summary>([\s\S]*?)<\/summary>\s*([\s\S]*?)\s*<\/details>$/m,
  fromBlock: (match) => ({
    summary: match[1].trim(),
    body: match[2].trim(),
  }),
  toBlock: ({ summary, body }) =>
    `<details>\n<summary>${summary || "Chapter Context (Spoiler)"}</summary>\n\n${body || ""}\n\n</details>`,
  toPreview: ({ summary, body }) =>
    `<details open><summary>${escapeHtml(summary || "Chapter Context (Spoiler)")}</summary><p>${escapeHtml(body || "")}</p></details>`,
});

CMS.registerEditorComponent({
  id: "notice-shortcode",
  label: "Notice Callout",
  fields: [
    {
      name: "type",
      label: "Type",
      widget: "select",
      options: ["note", "tip"],
      default: "note",
    },
    { name: "body", label: "Message", widget: "text" },
  ],
  pattern: /^{{<\s*notice\s+(tip|note)\s*>}}\s*([\s\S]*?)\s*{{<\s*\/notice\s*>}}$/m,
  fromBlock: (match) => ({
    type: match[1],
    body: match[2].trim(),
  }),
  toBlock: ({ type, body }) =>
    `{{< notice ${type || "note"} >}}\n${body || ""}\n{{< /notice >}}`,
  toPreview: ({ type, body }) =>
    `<aside class="notice"><p class="notice-title">${type === "tip" ? "Tip" : "Note"}</p><p>${escapeHtml(body || "")}</p></aside>`,
});

CMS.registerEditorComponent({
  id: "youtube-shortcode",
  label: "YouTube Embed",
  fields: [{ name: "id", label: "Video ID", widget: "string" }],
  pattern: /^{{<\s*youtube\s+"?([A-Za-z0-9_-]+)"?\s*>}}$/m,
  fromBlock: (match) => ({ id: match[1] }),
  toBlock: ({ id }) => `{{< youtube "${(id || "").trim()}" >}}`,
  toPreview: ({ id }) =>
    `<div class="media-embed"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent((id || "").trim())}" title="YouTube preview" loading="lazy"></iframe></div>`,
});

CMS.registerEditorComponent({
  id: "x-shortcode",
  label: "X (Twitter) Post",
  fields: [
    { name: "user", label: "Username", widget: "string" },
    { name: "id", label: "Status ID", widget: "string" },
  ],
  pattern: /^{{<\s*x\s+([^>]+)>}}$/m,
  fromBlock: (match) => {
    const args = parseShortcodeArgs(match[1]);
    return { user: args.user || "", id: args.id || "" };
  },
  toBlock: ({ user, id }) =>
    `{{< x user="${(user || "").trim()}" id="${(id || "").trim()}" >}}`,
  toPreview: ({ user, id }) =>
    `<blockquote class="x-embed">View post by @${escapeHtml(user || "")} (ID: ${escapeHtml(id || "")}) on X</blockquote>`,
});

CMS.registerEventListener({
  name: "preSave",
  handler: ({ entry }) => {
    const collection = entry.get("collection");
    let data = entry.get("data");

    if (collection === "posts") {
      const categories = dedupeStrings(toPlainObject(data.get("categories")));
      const tags = dedupeStrings(toPlainObject(data.get("tags")));
      data = data.set("categories", categories);
      if (tags.length > 0) {
        data = data.set("tags", tags);
      } else {
        data = data.delete("tags");
      }

      const rawUrl = data.get("url");
      const candidateUrl =
        typeof rawUrl === "string" && rawUrl.trim()
          ? rawUrl
          : entry.get("slug") || "";
      if (candidateUrl) {
        data = data.set("url", validatePostSlug(candidateUrl));
      }

      return entry.set("data", data);
    }

    if (collection === "novels") {
      const sanitized = sanitizeNovelData(toPlainObject(data) ?? {});
      if (!("rating" in sanitized)) data = data.delete("rating");
      if (!("publishers" in sanitized)) {
        data = data.delete("publishers");
      } else if (sanitized.publishers) {
        data = data.set("publishers", sanitized.publishers);
      }
      return entry.set("data", data);
    }

    return entry;
  },
});

CMS.init();
