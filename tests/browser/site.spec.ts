import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page, baseURL }) => {
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(baseURL!).origin) {
      await route.fulfill({ status: 200, contentType: "text/plain", body: "" });
    } else {
      await route.continue();
    }
  });
});

for (const path of [
  "/",
  "/comprehension-ability-creating-and-teaching-the-dao-in-various-worlds/",
  "/categories/novel/",
  "/posts/",
  "/recommendations/",
  "/search/",
  "/library/",
  "/library/dropped/",
  "/library/completed/",
]) {
  test(`primary page ${path} has no serious accessibility violations`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.locator("main").first()).toBeVisible();
    const results = await new AxeBuilder({ page })
      .exclude("iframe")
      .withTags(["wcag2a", "wcag2aa"])
      .disableRules(["color-contrast"])
      .analyze();
    expect(
      results.violations,
      results.violations
        .map((violation) => `${violation.id}: ${violation.help}`)
        .join("\n"),
    ).toEqual([]);
  });
}

test("theme choice persists across navigation", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
  const before = await page.locator("html").getAttribute("data-theme");
  await page.getByRole("button", { name: /switch to/i }).click();
  const expected = before === "light" ? "dark" : "light";
  await expect(page.locator("html")).toHaveAttribute("data-theme", expected);
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute(
    "content",
    expected,
  );
  await page.goto("/posts/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", expected);
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute(
    "content",
    expected,
  );
});

test("accent presets apply in light mode and persist across navigation", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();

  // Switch to light mode if currently dark
  const currentTheme = await page.locator("html").getAttribute("data-theme");
  if (currentTheme !== "light") {
    await page.getByRole("button", { name: /switch to light/i }).click();
  }
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  // Open settings popover
  await page.locator("[data-settings-trigger]").click();

  const seenAccents = new Set<string>();
  for (const preset of [
    "asuka",
    "ayanami",
    "miku",
    "inanis",
    "amelia",
    "fubuki",
  ]) {
    await page.locator(`[data-accent-choice="${preset}"]`).click();
    await expect(page.locator("html")).toHaveAttribute("data-accent", preset);
    const computed = await page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--accent")
        .trim(),
    );
    seenAccents.add(computed);
  }
  expect(seenAccents.size).toBe(6);

  // Select miku and verify persistence across navigation
  await page.locator('[data-accent-choice="miku"]').click();
  const mikuAccent = await page.evaluate(() =>
    getComputedStyle(document.documentElement)
      .getPropertyValue("--accent")
      .trim(),
  );
  await page.goto("/posts/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).toHaveAttribute("data-accent", "miku");
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--accent")
        .trim(),
    ),
  ).toBe(mikuAccent);
});

test("primary-button, secondary-button, icon-button, and skip-link pass color-contrast across all accent presets in dark and light themes", async ({
  page,
}) => {
  await page.goto("/");
  for (const theme of ["dark", "light"] as const) {
    for (const preset of [
      "asuka",
      "ayanami",
      "miku",
      "inanis",
      "amelia",
      "fubuki",
    ]) {
      await page.evaluate(
        ({ t, p }) => {
          document.documentElement.dataset.theme = t;
          document.documentElement.setAttribute("data-accent", p);
        },
        { t: theme, p: preset },
      );
      const results = await new AxeBuilder({ page })
        .include(".primary-button")
        .include(".secondary-button")
        .include(".icon-button")
        .include(".skip-link")
        .withRules(["color-contrast"])
        .analyze();
      expect(
        results.violations,
        `[${theme}/${preset}] ` +
          results.violations.map((v) => `${v.id}: ${v.help}`).join("\n"),
      ).toEqual([]);
    }
  }
});

test("library active filter chips pass color-contrast across all accent presets in dark and light themes", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto("/library/dropped/");
  for (const theme of ["dark", "light"] as const) {
    for (const preset of [
      "asuka",
      "ayanami",
      "miku",
      "inanis",
      "amelia",
      "fubuki",
    ]) {
      await page.evaluate(
        ({ t, p }) => {
          document.documentElement.dataset.theme = t;
          document.documentElement.setAttribute("data-accent", p);
        },
        { t: theme, p: preset },
      );
      const results = await new AxeBuilder({ page })
        .include(".lib-controls .chip.is-active")
        .withRules(["color-contrast"])
        .analyze();
      expect(
        results.violations,
        `[library/${theme}/${preset}] ` +
          results.violations.map((v) => `${v.id}: ${v.help}`).join("\n"),
      ).toEqual([]);
    }
  }
});

test("first taxonomy image is prioritized and later images remain lazy", async ({
  page,
}) => {
  await page.goto("/categories/novel/");
  const images = page.locator(".post-grid .card img");
  await expect(images.first()).toHaveAttribute("loading", "eager");
  await expect(images.first()).toHaveAttribute("fetchpriority", "high");
  await expect(images.first()).not.toHaveAttribute("srcset", /.+/);
  await expect(images.nth(1)).toHaveAttribute("loading", "lazy");
  await expect(images.nth(1)).toHaveAttribute("data-cf-image", "");
});

test("listing cards use the compact mobile layout", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/categories/novel/");
  const firstCard = page.locator(".listing-page .card").first();
  await expect(firstCard.locator(".card-body > p:not(.meta)")).toBeVisible();
  await expect(firstCard.locator(".card-body > .chips")).toBeVisible();
  await expect(firstCard).toHaveCSS("display", "grid");
  await expect(firstCard).toHaveCSS("grid-template-columns", /^112px /);
  await expect(firstCard.locator("img")).toHaveCSS("width", "112px");
  await expect(firstCard.locator("img")).toHaveCSS("height", "112px");

  await page.setViewportSize({ width: 320, height: 844 });
  await expect(firstCard).toHaveCSS("grid-template-columns", /^88px /);
  await expect(firstCard.locator("img")).toHaveCSS("width", "88px");
  await expect(firstCard.locator(".card-body > p:not(.meta)")).toBeVisible();
  expect(
    await firstCard.evaluate((card) => card.scrollWidth <= card.clientWidth),
  ).toBe(true);

  await page.setViewportSize({ width: 900, height: 900 });
  await expect(firstCard.locator(".card-body > p:not(.meta)")).toBeVisible();
  await expect(firstCard.locator(".card-body > .chips")).toBeVisible();
  await expect(firstCard).toHaveCSS("display", "flex");
  await expect(firstCard.locator("img")).toHaveCSS("aspect-ratio", "16 / 9");
  expect(
    await firstCard.locator("img").evaluate((image) => image.clientWidth),
  ).toBeGreaterThan(112);
});

test("post cards bottom-align chips, expand summaries dynamically, separate meta, and support stretched links", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const cards = page.locator("section .post-grid .card").filter({
    has: page.locator("[data-card-summary]"),
  });
  const count = await cards.count();
  expect(count).toBeGreaterThanOrEqual(3);

  // Verify chips align along the bottom of cards in the same grid row
  const rowMetrics = await cards.evaluateAll((elements) =>
    elements.slice(0, 3).map((card) => {
      const cardRect = card.getBoundingClientRect();
      const chips = card.querySelector(".chips");
      const chipsRect = chips?.getBoundingClientRect();
      const summary = card.querySelector("[data-card-summary]");
      return {
        cardTop: Math.round(cardRect.top),
        cardBottom: Math.round(cardRect.bottom),
        chipsBottom: chipsRect ? Math.round(chipsRect.bottom) : 0,
        summaryText: summary?.textContent ?? "",
        summaryLines: summary
          ? getComputedStyle(summary).getPropertyValue("--summary-lines").trim()
          : "",
      };
    }),
  );

  // If the first 3 cards share a row, their card bottoms and chip bottoms align
  if (rowMetrics[0].cardTop === rowMetrics[1].cardTop) {
    expect(
      Math.abs(rowMetrics[0].chipsBottom - rowMetrics[1].chipsBottom),
    ).toBeLessThanOrEqual(2);
    expect(
      Math.abs(rowMetrics[0].cardBottom - rowMetrics[1].cardBottom),
    ).toBeLessThanOrEqual(2);
  }

  // No mid-word JS truncation and no middle dot in card meta
  for (const metric of rowMetrics) {
    expect(metric.summaryText).not.toMatch(/\bstrug\.\.\./i);
  }
  await expect(cards.first().locator(".post-meta")).not.toContainText("·");
  await expect(cards.first().locator(".post-meta time")).toBeVisible();
  await expect(cards.first().locator(".post-meta-read")).toContainText(
    "min read",
  );

  // Stretched link: clicking summary navigates to the post, while chip navigates to category
  const firstPostHref = await cards
    .first()
    .locator("a.card-link")
    .getAttribute("href");
  expect(firstPostHref).toBeTruthy();
  const firstChipHref = await cards
    .first()
    .locator(".chips a.chip")
    .first()
    .getAttribute("href");
  expect(firstChipHref).toBeTruthy();

  await cards.first().locator(".chips a.chip").first().click();
  await expect(page).toHaveURL(new RegExp(`${firstChipHref}$`));

  await page.goto("/");
  const summaryEl = cards.first().locator("[data-card-summary]");
  await summaryEl.scrollIntoViewIfNeeded();
  const summaryBox = await summaryEl.boundingBox();
  expect(summaryBox).not.toBeNull();
  await page.mouse.click(
    summaryBox!.x + summaryBox!.width / 2,
    summaryBox!.y + summaryBox!.height / 2,
  );
  await expect(page).toHaveURL(new RegExp(`${firstPostHref}$`));
});

test("lead featured card unifies with PostCard, adapts via container query, and expands summary dynamically", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "desktop and tablet container query layout check");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");

  const lead = page.locator(".card-lead");
  await expect(lead).toBeVisible();
  await expect(lead).toHaveCSS("display", "grid");
  await expect(lead.locator("[data-card-summary]")).toBeVisible();
  await expect(lead.locator(".post-meta")).not.toContainText("·");

  // Verify tablet (768px) stays horizontal instead of stacking vertically
  await page.setViewportSize({ width: 768, height: 900 });
  await expect(lead).toHaveCSS("display", "grid");

  // Verify narrow mobile (390px) stacks cleanly as flex column
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(lead).toHaveCSS("display", "flex");
  expect(await lead.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );

  // Back to desktop: test stretched-link and chip clicks on lead card
  await page.setViewportSize({ width: 1280, height: 900 });
  const leadHref = await lead.locator("a.card-link").getAttribute("href");
  const chipHref = await lead
    .locator(".chips a.chip")
    .first()
    .getAttribute("href");
  await lead.locator(".chips a.chip").first().click();
  await expect(page).toHaveURL(new RegExp(`${chipHref}$`));

  await page.goto("/");
  const leadSummaryBox = await lead
    .locator("[data-card-summary]")
    .boundingBox();
  expect(leadSummaryBox).not.toBeNull();
  await page.mouse.click(
    leadSummaryBox!.x + leadSummaryBox!.width / 2,
    leadSummaryBox!.y + leadSummaryBox!.height / 2,
  );
  await expect(page).toHaveURL(new RegExp(`${leadHref}$`));
});

test("post cards share consistent heading typography on home and listing pages", async ({
  page,
}) => {
  await page.goto("/");
  const homeCardHeading = page.locator(".post-grid .card h3").first();
  await expect(homeCardHeading).toHaveCSS("font-size", "20px");

  await page.goto("/posts/");
  const listingCardHeading = page.locator(".post-grid .card h2").first();
  await expect(listingCardHeading).toHaveCSS("font-size", "20px");
});

test("article exposes navigation and interactions", async ({
  page,
  isMobile,
}) => {
  await page.goto(
    "/comprehension-ability-creating-and-teaching-the-dao-in-various-worlds/",
  );
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Comprehension Ability",
  );
  const toc = isMobile
    ? page.locator("[data-responsive-toc]")
    : page.locator(".article-toc");
  await expect(toc).toBeVisible();
  if (isMobile) await toc.locator("summary").click();
  await expect(toc.locator("[data-toc]")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Share this article" }),
  ).toBeVisible();
  const image = page.locator(".article-image");
  await expect(image).toBeVisible();
  await expect(page.locator("#waline")).toBeAttached();
  await expect(page.locator("aside.ad-slot")).toBeAttached();
});

test("article table of contents stays pinned while scrolling on desktop", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "the mobile table of contents is intentionally inline");
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto(
    "/comprehension-ability-creating-and-teaching-the-dao-in-various-worlds/",
  );
  const toc = page.locator(".article-toc");
  await expect(toc).toHaveCSS("position", "sticky");
  const stickyTop = await toc.evaluate((element) =>
    Number.parseFloat(getComputedStyle(element).top),
  );
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(0);
  await expect
    .poll(() => toc.evaluate((element) => element.getBoundingClientRect().top))
    .toBeCloseTo(stickyTop, 0);
});

test("search returns generated index results", async ({ page }) => {
  await page.goto("/search/");
  await page.locator("#search-query").fill("Dao");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.locator("[data-search-status]")).toContainText(/result/i);
  await expect(
    page.locator("[data-search-results] article").first(),
  ).toBeVisible();

  await page.locator("#search-query").fill("");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.locator("[data-search-results] article")).toHaveCount(0);
  await expect(page.locator("[data-search-status]")).toHaveText(
    "Enter a search term.",
  );
});

test("homepage and article lists preserve heading levels and lazy images", async ({
  page,
}) => {
  await page.goto("/");
  const latest = page
    .getByRole("heading", { name: "Latest Posts" })
    .locator("..");
  await expect(latest.locator(".post-grid .card h3").first()).toBeVisible();
  await expect(latest.locator(".post-grid .card img").first()).toHaveAttribute(
    "loading",
    "lazy",
  );
});

test("the not-found page resolves", async ({ page }) => {
  const response = await page.goto("/definitely-not-a-real-page/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "wandered off",
  );
});

test("keyboard users can reach the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

test("mobile navigation opens with an accessible control", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "mobile project only");
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu" });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  const nav = page.locator("#primary-links");
  await expect(
    nav.getByRole("link", { name: "Posts", exact: true }),
  ).toBeVisible();
  await expect(
    nav.getByRole("link", { name: "Topics", exact: true }),
  ).toBeVisible();
});

test("settings customization flyout opens, updates options, and dismisses", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  if (isMobile) {
    const menuBtn = page.getByRole("button", { name: "Menu" });
    await menuBtn.click();
  }

  const trigger = page.locator("[data-settings-trigger]");
  await expect(trigger).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();

  const menu = page.locator("[data-settings-menu]");
  await expect(menu).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  // Bounding box must be inside visible viewport
  const box = await menu.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y).toBeGreaterThanOrEqual(0);

  // Palette choice updates html attribute
  const asukaBtn = page.locator('[data-accent-choice="asuka"]');
  await asukaBtn.click();
  await expect(page.locator("html")).toHaveAttribute("data-accent", "asuka");

  if (isMobile) {
    const closeBtn = page.locator("[data-settings-close]");
    await expect(closeBtn).toBeVisible();
    await closeBtn.click();
    await expect(menu).toBeHidden();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  } else {
    // Outside click dismisses on desktop
    await page.locator("main").click({ position: { x: 50, y: 50 } });
    await expect(menu).toBeHidden();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    // Re-open and verify Escape light-dismiss
    await trigger.click();
    await expect(menu).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  }
});

test("share button opens fallback popover when Web Share API is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      value: undefined,
      configurable: true,
    });
  });
  await page.goto(
    "/comprehension-ability-creating-and-teaching-the-dao-in-various-worlds/",
  );
  const shareBtn = page.locator("[data-share-btn]").first();
  const flyout = page.locator("[data-share-flyout]").first();
  await expect(shareBtn).toHaveAttribute("aria-expanded", "false");
  await shareBtn.click();
  await expect(flyout).toBeVisible();
  await expect(shareBtn).toHaveAttribute("aria-expanded", "true");

  // Second click on trigger should close rather than light-dismiss and reopen
  await shareBtn.click();
  await expect(flyout).toBeHidden();
  await expect(shareBtn).toHaveAttribute("aria-expanded", "false");

  // Re-open via click, then toggle closed via keyboard Enter
  await shareBtn.click();
  await expect(flyout).toBeVisible();
  await shareBtn.focus();
  await page.keyboard.press("Enter");
  await expect(flyout).toBeHidden();
  await expect(shareBtn).toHaveAttribute("aria-expanded", "false");

  // Re-open and verify Escape light-dismiss
  await shareBtn.click();
  await expect(flyout).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(flyout).toBeHidden();
  await expect(shareBtn).toHaveAttribute("aria-expanded", "false");
});

test("share flyout resets copy state on close and cancels stale auto-hide timer", async ({
  page,
}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      value: undefined,
      configurable: true,
    });
    (window as any).__failClipboardCopy = false;
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async () => {
          if ((window as any).__failClipboardCopy) {
            throw new Error("Clipboard denied");
          }
        },
      },
      configurable: true,
    });
  });

  await page.goto(
    "/comprehension-ability-creating-and-teaching-the-dao-in-various-worlds/",
  );
  const shareBtn = page.locator("[data-share-btn]").first();
  const flyout = page.locator("[data-share-flyout]").first();
  const copyBtn = flyout.locator("[data-copy-btn]");
  const copyLabel = flyout.locator(".copy-label");

  await shareBtn.click();
  await expect(flyout).toBeVisible();
  await copyBtn.click();
  await expect(copyLabel).toHaveText("Copied!");

  // Light-dismiss and reopen before 1500ms timer would have fired
  await page.keyboard.press("Escape");
  await expect(flyout).toBeHidden();

  await shareBtn.click();
  await expect(flyout).toBeVisible();
  await expect(copyLabel).toHaveText("Copy link");

  // Fast-forward past 1500ms: reopened flyout must stay open
  await page.clock.fastForward(1600);
  await expect(flyout).toBeVisible();
  await expect(copyLabel).toHaveText("Copy link");

  // Clipboard rejection should also reset on close/reopen
  await page.evaluate(() => {
    (window as any).__failClipboardCopy = true;
  });
  await copyBtn.click();
  await expect(copyLabel).toHaveText("Failed to copy");

  await page.keyboard.press("Escape");
  await expect(flyout).toBeHidden();
  await shareBtn.click();
  await expect(flyout).toBeVisible();
  await expect(copyLabel).toHaveText("Copy link");
});

test("article code copy button excludes own label and cancels stale timer", async ({
  page,
}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    (window as any).__copiedText = null;
    (window as any).__failClipboardCopy = false;
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          if ((window as any).__failClipboardCopy) {
            throw new Error("Clipboard denied");
          }
          (window as any).__copiedText = text;
        },
      },
      configurable: true,
    });
  });

  await page.route(
    "**/comprehension-ability-creating-and-teaching-the-dao-in-various-worlds/",
    async (route) => {
      const response = await route.fetch();
      const html = await response.text();
      await route.fulfill({
        response,
        body: html.replace(
          '<div class="article-body">',
          '<div class="article-body"><pre id="plain-pre">plain pre block</pre>',
        ),
      });
    },
  );

  await page.goto(
    "/comprehension-ability-creating-and-teaching-the-dao-in-various-worlds/",
  );
  const copyBtn = page.locator("#plain-pre .code-copy");
  await expect(copyBtn).toHaveText("Copy");

  await copyBtn.click();
  await expect(copyBtn).toHaveText("Copied");
  expect(await page.evaluate(() => (window as any).__copiedText)).toBe(
    "plain pre block",
  );

  // Second click at 1000ms must cancel the first 1600ms reset timer
  await page.clock.fastForward(1000);
  await copyBtn.click();
  await expect(copyBtn).toHaveText("Copied");

  await page.clock.fastForward(700);
  await expect(copyBtn).toHaveText("Copied");

  await page.clock.fastForward(1000);
  await expect(copyBtn).toHaveText("Copy");

  // Clipboard rejection shows "Copy failed" then resets
  await page.evaluate(() => {
    (window as any).__failClipboardCopy = true;
  });
  await copyBtn.click();
  await expect(copyBtn).toHaveText("Copy failed");
  await page.clock.fastForward(1600);
  await expect(copyBtn).toHaveText("Copy");
});

test("TOC scrollspy sets aria-current='location' across TOC containers", async ({
  page,
}) => {
  await page.goto(
    "/comprehension-ability-creating-and-teaching-the-dao-in-various-worlds/",
  );
  const firstTocLink = page.locator("[data-toc] a").first();
  const href = await firstTocLink.getAttribute("href");
  expect(href).toBeTruthy();
  const targetId = decodeURIComponent(href!.slice(1));

  await page.evaluate((id) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "instant", block: "start" });
    document.dispatchEvent(new Event("scrollend"));
  }, targetId);

  await expect
    .poll(() => page.locator('[data-toc] a[aria-current="location"]').count())
    .toBeGreaterThan(0);

  await expect(page.locator('[data-toc] a[aria-current=""]')).toHaveCount(0);

  const matchingLinks = page.locator(`[data-toc] a[href="${href}"]`);
  const count = await matchingLinks.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    await expect(matchingLinks.nth(i)).toHaveAttribute(
      "aria-current",
      "location",
    );
  }
});

test("TOC landmarks have distinct labels and track upward & bottom scroll", async ({
  page,
}) => {
  await page.goto(
    "/comprehension-ability-creating-and-teaching-the-dao-in-various-worlds/",
  );

  const navs = page.locator("nav[data-toc]");
  await expect(navs).toHaveCount(2);
  await expect(navs.nth(0)).toHaveAttribute("aria-label", "On this page");
  await expect(navs.nth(1)).toHaveAttribute("aria-label", "Table of contents");

  const tocHrefs = await page
    .locator(".article-toc [data-toc] a")
    .evaluateAll((links) =>
      links.map((link) => link.getAttribute("href") ?? "").filter(Boolean),
    );
  expect(tocHrefs.length).toBeGreaterThanOrEqual(3);

  const firstHref = tocHrefs[0];
  const midHref = tocHrefs[Math.floor(tocHrefs.length / 2)];
  const lastHref = tocHrefs.at(-1)!;

  // Scroll down to middle heading
  await page.evaluate(
    async (id) => {
      document
        .getElementById(id)
        ?.scrollIntoView({ behavior: "instant", block: "start" });
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r)),
      );
      document.dispatchEvent(new Event("scrollend"));
    },
    decodeURIComponent(midHref.slice(1)),
  );
  await expect(
    page.locator(`[data-toc] a[href="${midHref}"]`).first(),
  ).toHaveAttribute("aria-current", "location");

  // Scroll back up to first heading (regression check for upward scroll)
  await page.evaluate(
    async (id) => {
      document
        .getElementById(id)
        ?.scrollIntoView({ behavior: "instant", block: "start" });
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r)),
      );
      document.dispatchEvent(new Event("scrollend"));
    },
    decodeURIComponent(firstHref.slice(1)),
  );
  await expect(
    page.locator(`[data-toc] a[href="${firstHref}"]`).first(),
  ).toHaveAttribute("aria-current", "location");

  // In fallback browsers without scroll-target-group, bottom scroll activates last heading
  const supportsScrollTargetGroup = await page.evaluate(() =>
    CSS.supports("scroll-target-group: auto"),
  );
  if (!supportsScrollTargetGroup) {
    await page.evaluate(() => {
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "instant",
      });
      document.dispatchEvent(new Event("scrollend"));
    });
    await expect(
      page.locator(`[data-toc] a[href="${lastHref}"]`).first(),
    ).toHaveAttribute("aria-current", "location");
  }
});

test("settings mobile close button restores focus to trigger", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Mobile close button is hidden on >= 640px viewports");
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();

  const trigger = page.locator("[data-settings-trigger]");
  const popover = page.locator("[data-settings-menu]");
  const closeBtn = page.locator("[data-settings-close]");

  await trigger.click();
  await expect(popover).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  await closeBtn.click();
  await expect(popover).toBeHidden();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();

  // Also verify native Escape dismissal restores focus
  await trigger.click();
  await expect(popover).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(popover).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("settings palette radiogroup supports roving tabindex and arrow-key navigation", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();

  await page.locator("[data-settings-trigger]").click();
  const popover = page.locator("[data-settings-menu]");
  await expect(popover).toBeVisible();

  const radios = popover.locator('[role="radiogroup"] [role="radio"]');
  await expect(radios).toHaveCount(6);
  await expect(radios.nth(0)).toHaveAttribute("tabindex", "0");
  await expect(radios.nth(1)).toHaveAttribute("tabindex", "-1");

  await radios.nth(0).focus();
  await expect(radios.nth(0)).toBeFocused();

  // ArrowRight moves focus and selects next preset
  await page.keyboard.press("ArrowRight");
  await expect(radios.nth(1)).toBeFocused();
  await expect(radios.nth(1)).toHaveAttribute("aria-checked", "true");
  await expect(radios.nth(1)).toHaveAttribute("tabindex", "0");
  await expect(radios.nth(0)).toHaveAttribute("tabindex", "-1");
  await expect(page.locator("html")).toHaveAttribute("data-accent", "ayanami");

  // End jumps to last preset, ArrowRight wraps to first
  await page.keyboard.press("End");
  await expect(radios.nth(5)).toBeFocused();
  await expect(page.locator("html")).toHaveAttribute("data-accent", "fubuki");

  await page.keyboard.press("ArrowRight");
  await expect(radios.nth(0)).toBeFocused();
  await expect(page.locator("html")).toHaveAttribute("data-accent", "asuka");

  // ArrowLeft wraps to last, Home jumps to first
  await page.keyboard.press("ArrowLeft");
  await expect(radios.nth(5)).toBeFocused();
  await expect(page.locator("html")).toHaveAttribute("data-accent", "fubuki");

  await page.keyboard.press("Home");
  await expect(radios.nth(0)).toBeFocused();
  await expect(page.locator("html")).toHaveAttribute("data-accent", "asuka");
});

test("header nav links and utility controls share consistent affordance, alignment, and gap on desktop", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "desktop header row only");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  // Search is a standard nav link in .nav-links, not a boxed control in .nav-controls
  const headerBox = await page.locator(".site-header").boundingBox();
  const logoImgBox = await page.locator(".nav-logo img").boundingBox();
  expect(headerBox).not.toBeNull();
  expect(logoImgBox).not.toBeNull();
  expect(headerBox!.height).toBeLessThanOrEqual(72);
  expect(logoImgBox!.height).toBeCloseTo(36, 0);

  await expect(page.locator(".nav-controls a[href='/search/']")).toHaveCount(0);
  const postsLink = page.locator(".nav-links > a[href='/posts/']");
  const searchLink = page.locator(".nav-links > a[href='/search/']");
  await expect(searchLink).toHaveText("Search");

  const searchStyles = await searchLink.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      borderTopWidth: Number.parseFloat(s.borderTopWidth),
      backgroundColor: s.backgroundColor,
    };
  });
  expect(searchStyles.borderTopWidth).toBe(0);
  expect(searchStyles.backgroundColor).toBe("rgba(0, 0, 0, 0)");

  const [postsBox, searchBox] = await Promise.all([
    postsLink.boundingBox(),
    searchLink.boundingBox(),
  ]);
  expect(postsBox).not.toBeNull();
  expect(searchBox).not.toBeNull();
  const centerY = (b: NonNullable<typeof postsBox>) => b.y + b.height / 2;
  expect(
    Math.abs(centerY(postsBox!) - centerY(searchBox!)),
  ).toBeLessThanOrEqual(1);

  const settings = page.locator("[data-settings-trigger]");
  const theme = page.locator("[data-theme-toggle]");

  const [settingsBox, themeBox] = await Promise.all([
    settings.boundingBox(),
    theme.boundingBox(),
  ]);

  expect(settingsBox).not.toBeNull();
  expect(themeBox).not.toBeNull();

  // Height parity (within 1px) and minimum 38px desktop control target
  expect(settingsBox!.height).toBeGreaterThanOrEqual(38);
  expect(Math.abs(settingsBox!.height - themeBox!.height)).toBeLessThanOrEqual(
    1,
  );

  // Vertical center alignment (within 1px)
  expect(
    Math.abs(centerY(settingsBox!) - centerY(themeBox!)),
  ).toBeLessThanOrEqual(1);

  // Uniform 8px horizontal gap between utility controls
  const gap = themeBox!.x - (settingsBox!.x + settingsBox!.width);
  expect(gap).toBeGreaterThanOrEqual(7);
  expect(gap).toBeLessThanOrEqual(9);
});

test("nav links expose aria-current='page' on matching routes", async ({
  page,
}) => {
  await page.goto("/posts/");
  await expect(page.locator(".nav-links > a[href='/posts/']")).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(
    page.locator(".nav-links > a[href='/search/']"),
  ).not.toHaveAttribute("aria-current", "page");

  await page.goto("/search/");
  await expect(page.locator(".nav-links > a[href='/search/']")).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(
    page.locator(".nav-links > a[href='/posts/']"),
  ).not.toHaveAttribute("aria-current", "page");
});

test("hero primary and secondary CTAs avoid duplicate search and frame featured content", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  if (!isMobile) {
    await page.setViewportSize({ width: 1280, height: 800 });
  }

  await expect(page.locator(".hero a[href='/search/']")).toHaveCount(0);

  const primary = page.locator(".hero .primary-button");
  const secondary = page.locator(".hero .secondary-button");
  await expect(secondary).toHaveAttribute("href", "/recommendations/");
  await expect(secondary).toHaveText("Recommendations");

  const [primaryBox, secondaryBox] = await Promise.all([
    primary.boundingBox(),
    secondary.boundingBox(),
  ]);

  expect(primaryBox).not.toBeNull();
  expect(secondaryBox).not.toBeNull();

  expect(primaryBox!.height).toBeGreaterThanOrEqual(42);
  expect(
    Math.abs(primaryBox!.height - secondaryBox!.height),
  ).toBeLessThanOrEqual(1);

  // When on the same row, centers must align
  if (Math.abs(primaryBox!.y - secondaryBox!.y) < 10) {
    const primaryCenter = primaryBox!.y + primaryBox!.height / 2;
    const secondaryCenter = secondaryBox!.y + secondaryBox!.height / 2;
    expect(Math.abs(primaryCenter - secondaryCenter)).toBeLessThanOrEqual(1);
  }

  if (!isMobile) {
    const featuredHeading = await page
      .getByRole("heading", { name: "Featured Deep Dives" })
      .boundingBox();
    expect(featuredHeading).not.toBeNull();
    expect(featuredHeading!.y).toBeLessThan(760);
  }
});

test("tablet viewport (768px) keeps mobile drawer controls aligned without overflow", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "desktop/tablet resize check");
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto("/");

  const menuBtn = page.getByRole("button", { name: "Menu" });
  await expect(menuBtn).toBeVisible();
  await menuBtn.click();

  const label = page.locator(".settings-trigger-label");
  await expect(label).toBeVisible();
  await expect(label).toHaveText("Customization");

  const borderTopWidth = await page
    .locator(".nav-controls")
    .evaluate((el) => Number.parseFloat(getComputedStyle(el).borderTopWidth));
  expect(borderTopWidth).toBeGreaterThanOrEqual(1);

  const hasOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(hasOverflow).toBe(false);
});

test("recommendations page renders curated shelves and valid tag links", async ({
  page,
}) => {
  await page.goto("/recommendations/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Recommendations" }),
  ).toBeVisible();
  await expect(page.locator("#top-picks .card").first()).toBeVisible();
  const jumpLinks = page.locator('nav[aria-label="Jump to shelf"] a');
  expect(await jumpLinks.count()).toBeGreaterThanOrEqual(2);

  // Verify no dead category links remain on /recommendations/
  await expect(
    page.locator(
      'a[href="/categories/manga/"], a[href="/categories/anime/"], a[href="/categories/game/"]',
    ),
  ).toHaveCount(0);
});

test("library dropped sorts unrated entries last on rating-asc and shows No cover on broken image", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));

  await page.route("**/*.{webp,png,jpg,jpeg}", (route) =>
    route.fulfill({
      status: 404,
      contentType: "text/plain",
      body: "Not found",
    }),
  );

  await page.goto("/library/dropped/");
  await expect(
    page.getByRole("heading", { level: 1, name: /Dropped Novels/i }),
  ).toBeVisible();

  await page.selectOption("#lib-sort", "rating-asc");

  const ratings = await page
    .locator("#lib-rows .lib-card")
    .evaluateAll((cards) =>
      cards.map((card) => Number((card as HTMLElement).dataset.rating)),
    );
  expect(ratings.length).toBeGreaterThan(0);

  const firstUnratedIndex = ratings.findIndex((r) => r < 0);
  if (firstUnratedIndex !== -1) {
    const ratedBefore = ratings.slice(0, firstUnratedIndex);
    const afterFirstUnrated = ratings.slice(firstUnratedIndex);
    expect(ratedBefore.length).toBeGreaterThan(0);
    expect(ratedBefore.every((r) => r >= 0)).toBe(true);
    expect(afterFirstUnrated.every((r) => r < 0)).toBe(true);
    for (let i = 1; i < ratedBefore.length; i++) {
      expect(ratedBefore[i]).toBeGreaterThanOrEqual(ratedBefore[i - 1]);
    }
  }

  await expect(page.locator("#lib-sort-status")).toHaveText(
    /Sorted by Rating: Low → High, \d+ (entry|entries)/,
  );

  // Scroll first card cover into view (after 404 routing) and confirm broken img falls back cleanly
  const firstEmptyCover = page.locator("#lib-rows .lib-card-cover").first();
  await firstEmptyCover.scrollIntoViewIfNeeded();
  await expect(firstEmptyCover).toHaveClass(/\bis-empty\b/);
  await expect(firstEmptyCover.locator("img")).toHaveCount(0);
  await expect(firstEmptyCover.locator(".lib-cover-fallback")).toBeVisible();
  await expect(firstEmptyCover.locator(".lib-cover-fallback")).toHaveText(
    "No cover",
  );

  expect(pageErrors).toEqual([]);
});
