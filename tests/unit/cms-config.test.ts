import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";
import YAML from "yaml";

import site from "../../src/data/site.json";
import {
  RESERVED_ROUTES,
  dedupeStrings,
  parseShortcodeArgs,
  sanitizeNovelData,
  validatePostSlug,
} from "../../public/admin/preview-helpers.js";

const root = process.cwd();
const configPath = path.join(root, "public/admin/config.yml");
const indexPath = path.join(root, "public/admin/index.html");
const config = YAML.parse(readFileSync(configPath, "utf8"));

describe("Sveltia CMS config contract", () => {
  it("uses current v5 backend, workflow, media, and output settings", () => {
    expect(config.backend).toMatchObject({
      name: "github",
      repo: "rockyxwall/lazynoman",
      branch: "main",
      auth_methods: ["token"],
    });
    expect(config.backend.base_url).toBeUndefined();
    expect(config.site_url).toBe(site.url);
    expect(config.show_preview_links).toBe(true);
    expect(config.publish_mode).toBe("preview");
    expect(config.local_backend).toBeUndefined();

    expect(config.media_folder).toBe("/public/images/2026");
    expect(config.public_folder).toBe("/images/2026");
    expect(
      config.media_libraries.default.config.transformations.raster_image,
    ).toMatchObject({
      format: "webp",
      quality: 85,
    });

    expect(config.slug).toEqual({
      encoding: "ascii",
      clean_accents: true,
      sanitize_replacement: "-",
    });
    expect(config.output).toEqual({
      omit_empty_optional_fields: true,
      json: {
        indent_style: "space",
        indent_size: 2,
      },
    });
  });

  it("keeps posts collection synced with site.json and content.config.ts", () => {
    const posts = config.collections.find(
      (entry: { name: string }) => entry.name === "posts",
    );
    expect(posts).toBeDefined();
    expect(posts.folder).toBe("src/content/posts");
    expect(posts.path).toBe("{{year}}/{{slug}}");
    expect(posts.preview_path).toBe("/{{slug}}/");
    expect(posts.permalink_field).toBe("url");
    expect(posts.slug).toEqual({
      editable: true,
      pattern: ["^[A-Za-z0-9][A-Za-z0-9_-]*$", expect.any(String)],
    });

    const fields = new Map<string, any>(
      posts.fields.map((field: any) => [field.name, field]),
    );
    expect(fields.get("date")).toMatchObject({
      widget: "datetime",
      type: "date",
      format: "YYYY-MM-DD",
    });
    expect(fields.get("categories")).toMatchObject({
      widget: "select",
      multiple: true,
      min: 1,
      options: site.categories,
    });
    expect(fields.get("featuredOrder")).toMatchObject({
      widget: "select",
      unique: true,
      required: false,
    });
    expect(
      fields.get("featuredOrder").options.map((opt: any) => opt.value),
    ).toEqual([1, 2, 3, 4]);
    expect(fields.get("body").widget).toBe("richtext");
  });

  it("configures novels JSON collection safely", () => {
    const novels = config.collections.find(
      (entry: { name: string }) => entry.name === "novels",
    );
    expect(novels).toBeDefined();
    expect(novels.folder).toBe("src/data/novels");
    expect(novels.format).toBe("json");
    expect(novels.extension).toBe("json");

    const fields = new Map<string, any>(
      novels.fields.map((field: any) => [field.name, field]),
    );
    expect(fields.get("year")).toMatchObject({
      widget: "number",
      value_type: "int/string",
    });
    for (const subfield of fields.get("rating").fields) {
      expect(subfield.default).toBeUndefined();
    }
  });

  it("defines singletons with preview_path and no date override", () => {
    const names = config.singletons.map((entry: any) => entry.name);
    expect(names).toEqual(["recommendations", "privacy", "terms-conditions"]);
    for (const singleton of config.singletons) {
      expect(singleton.preview_path).toBe(`/${singleton.name}/`);
      const fieldNames = singleton.fields.map((field: any) => field.name);
      expect(fieldNames).not.toContain("date");
    }
  });

  it("keeps admin index.html free of unresolved shortcode tokens", () => {
    const html = readFileSync(indexPath, "utf8");
    expect(html).toContain("window.CMS_MANUAL_INIT = true");
    expect(html).toContain("@sveltia/cms@5.1.0");
    expect(html).toContain('name="robots" content="noindex"');
    expect(html).not.toMatch(/\{\{(?:&lt;|<|%)/);
  });
});

describe("Sveltia CMS preview and preSave helpers", () => {
  it("deduplicates trimmed string arrays in order", () => {
    expect(
      dedupeStrings([" System ", "System", "LitRPG", "", "LitRPG "]),
    ).toEqual(["System", "LitRPG"]);
  });

  it("validates post slugs and blocks reserved site routes", () => {
    expect(validatePostSlug("fantasy-simulator")).toBe("/fantasy-simulator/");
    expect(validatePostSlug("/fantasy-simulator/")).toBe("/fantasy-simulator/");

    expect(() => validatePostSlug("~tilde-slug")).toThrow();
    expect(() => validatePostSlug("_leading-underscore")).toThrow();
    expect(() => validatePostSlug("   ")).toThrow();
    for (const route of RESERVED_ROUTES) {
      expect(() => validatePostSlug(route)).toThrow();
    }
  });

  it("strips incomplete rating and empty publisher objects from novels", () => {
    expect(
      sanitizeNovelData({
        title: "Test",
        rating: { votes: 10 },
        publishers: { original: "  ", english: "" },
      }),
    ).toEqual({ title: "Test" });

    expect(
      sanitizeNovelData({
        title: "Test",
        rating: { score: 4.2, votes: 10 },
        publishers: { original: " Qidian ", english: "" },
      }),
    ).toEqual({
      title: "Test",
      rating: { score: 4.2, votes: 10 },
      publishers: { original: "Qidian" },
    });
  });

  it("parses shortcode key-value attributes", () => {
    expect(parseShortcodeArgs('user="rockyxwall" id="12345"')).toEqual({
      user: "rockyxwall",
      id: "12345",
    });
  });
});
