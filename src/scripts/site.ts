const root = document.documentElement;
root.classList.add("js");

function syncThemeControl() {
  const light = root.dataset.theme === "light";
  document
    .querySelector('meta[name="color-scheme"]')
    ?.setAttribute("content", light ? "light" : "dark");
  const toggle = document.querySelector<HTMLButtonElement>(
    "[data-theme-toggle]",
  );
  toggle?.setAttribute(
    "aria-label",
    `Switch to ${light ? "dark" : "light"} theme`,
  );
  const icon = toggle?.querySelector<HTMLElement>("[data-theme-icon]");
  if (icon) icon.textContent = light ? "☾" : "☀";
}

document.querySelector("[data-theme-toggle]")?.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
  localStorage.setItem("theme", root.dataset.theme);
  syncThemeControl();
});
syncThemeControl();

document
  .querySelectorAll<HTMLImageElement>("img[data-cf-image]")
  .forEach((image) => {
    const useDirectSource = () => {
      if (!image.srcset) return;
      image.srcset = "";
      image.removeAttribute("sizes");
      image.src = image.src;
    };
    image.addEventListener("error", useDirectSource, { once: true });
    if (image.complete && image.naturalWidth === 0) useDirectSource();
  });

const menuButton =
  document.querySelector<HTMLButtonElement>("[data-menu-toggle]");
const menu = document.querySelector<HTMLElement>("[data-menu]");
menuButton?.addEventListener("click", () => {
  const open = menuButton.getAttribute("aria-expanded") !== "true";
  menuButton.setAttribute("aria-expanded", String(open));
  menu?.toggleAttribute("data-open", open);
});

const progress = document.querySelector<HTMLElement>("[data-reading-progress]");
if (progress) {
  const update = () => {
    const range = document.documentElement.scrollHeight - innerHeight;
    progress.style.setProperty(
      "--reading-progress",
      `${range > 0 ? Math.min(100, (scrollY / range) * 100) : 0}%`,
    );
  };
  addEventListener("scroll", update, { passive: true });
  update();
}

document.querySelectorAll<HTMLElement>(".article-body pre").forEach((pre) => {
  const codeText =
    pre.querySelector("code")?.textContent ?? pre.textContent ?? "";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "code-copy";
  button.textContent = "Copy";
  let resetTimer: ReturnType<typeof setTimeout> | undefined;
  button.addEventListener("click", async () => {
    clearTimeout(resetTimer);
    try {
      await navigator.clipboard.writeText(codeText);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Copy failed";
    }
    resetTimer = setTimeout(() => {
      button.textContent = "Copy";
    }, 1600);
  });
  pre.append(button);
});

document
  .querySelectorAll<HTMLElement>(
    ".article-body :is(h2,h3)[id]:not([data-no-heading-link])",
  )
  .forEach((heading) => {
    heading.classList.add("linked-heading");
    const link = document.createElement("a");
    link.href = `#${heading.id}`;
    link.className = "heading-link";
    link.setAttribute(
      "aria-label",
      `Link to ${heading.textContent ?? "section"}`,
    );
    link.textContent = "#";
    heading.prepend(link);
  });

document
  .querySelector<HTMLButtonElement>("[data-copy-page]")
  ?.addEventListener("click", async (event) => {
    const button = event.currentTarget as HTMLButtonElement;
    try {
      await navigator.clipboard.writeText(location.href);
      button.textContent = "Link copied";
    } catch {
      button.textContent = "Copy failed";
    }
  });

const tocLinks = [
  ...document.querySelectorAll<HTMLAnchorElement>("[data-toc] a"),
];
if (tocLinks.length) {
  const linkTargetId = (link: HTMLAnchorElement) => {
    const raw = link.hash.slice(1);
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  };
  const syncTocLinks = (activeIds: Set<string>) => {
    tocLinks.forEach((link) => {
      if (activeIds.has(linkTargetId(link))) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  if (CSS.supports("scroll-target-group: auto")) {
    const syncAriaCurrent = () => {
      const activeIds = new Set(
        [
          ...document.querySelectorAll<HTMLAnchorElement>(
            "[data-toc] a:target-current",
          ),
        ].map(linkTargetId),
      );
      syncTocLinks(activeIds);
    };
    syncAriaCurrent();
    document.addEventListener("scrollend", syncAriaCurrent, { passive: true });
    addEventListener("hashchange", syncAriaCurrent, { passive: true });
  } else {
    const targets = [...new Set(tocLinks.map(linkTargetId))]
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    let lastActiveId: string | undefined;
    const syncFromScroll = () => {
      if (!targets.length) return;
      const atBottom =
        scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      let activeId: string | undefined;
      if (atBottom) {
        activeId = targets.at(-1)?.id;
      } else {
        const threshold = innerHeight * 0.25;
        activeId = targets[0].id;
        for (const target of targets) {
          if (target.getBoundingClientRect().top <= threshold) {
            activeId = target.id;
          }
        }
      }
      if (activeId === lastActiveId) return;
      lastActiveId = activeId;
      syncTocLinks(activeId ? new Set([activeId]) : new Set());
    };

    syncFromScroll();
    document.addEventListener("scrollend", syncFromScroll, { passive: true });
    addEventListener("hashchange", syncFromScroll, { passive: true });
    if (!("onscrollend" in window)) {
      let scrollEndTimer: ReturnType<typeof setTimeout> | undefined;
      addEventListener(
        "scroll",
        () => {
          clearTimeout(scrollEndTimer);
          scrollEndTimer = setTimeout(syncFromScroll, 100);
        },
        { passive: true },
      );
    }
  }
}

function loadAds() {
  if (
    !document.querySelector("[data-ad-slot]") ||
    document.querySelector("script[data-google-ads]")
  )
    return;
  const script = document.createElement("script");
  script.async = true;
  script.dataset.googleAds = "true";
  script.crossOrigin = "anonymous";
  script.src =
    "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5027399024636019";
  script.addEventListener(
    "load",
    () => {
      document.querySelectorAll<HTMLElement>(".adsbygoogle").forEach((slot) => {
        if (slot.dataset.adsbygoogleStatus) return;
        ((window as any).adsbygoogle ??= []).push({});
      });
    },
    { once: true },
  );
  document.head.append(script);
}
addEventListener("scroll", loadAds, { once: true, passive: true });
addEventListener("pointerdown", loadAds, { once: true, passive: true });

function syncCardSummaries() {
  const containers = [
    ...document.querySelectorAll<HTMLElement>(".post-grid, .card-lead"),
  ];
  if (!containers.length) return;

  const fitContainer = (container: HTMLElement) => {
    const summaries = [
      ...container.querySelectorAll<HTMLElement>("[data-card-summary]"),
    ];
    if (!summaries.length) return;

    // Reset inline overrides first so cards/rows shrink cleanly on resize.
    for (const el of summaries) el.style.removeProperty("--summary-lines");

    const styles = getComputedStyle(container);
    const cols =
      styles.display === "grid"
        ? styles.gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length
        : 1;
    if (cols <= 1) return;

    // Batch layout reads before writing style updates to avoid thrashing.
    const updates: Array<{ el: HTMLElement; lines: number }> = [];
    for (const el of summaries) {
      const body = el.closest<HTMLElement>(".card-body");
      const chips = body?.querySelector<HTMLElement>(".chips");
      if (!body || !chips) continue;
      if (el.scrollHeight <= el.clientHeight + 1) continue;

      const summaryStyles = getComputedStyle(el);
      const bodyStyles = getComputedStyle(body);
      const lineHeight = Number.parseFloat(summaryStyles.lineHeight);
      const rowGap = Number.parseFloat(bodyStyles.rowGap) || 0;
      if (!Number.isFinite(lineHeight) || lineHeight <= 0) continue;

      const available =
        chips.getBoundingClientRect().top -
        el.getBoundingClientRect().top -
        rowGap;
      const baseLines =
        Number.parseInt(
          summaryStyles.getPropertyValue("--summary-lines"),
          10,
        ) || 4;
      const fitting = Math.floor((available + 1) / lineHeight);
      if (fitting > baseLines) {
        updates.push({ el, lines: fitting });
      }
    }

    for (const { el, lines } of updates) {
      el.style.setProperty("--summary-lines", String(lines));
    }
  };

  let rafId = 0;
  const scheduled = new Set<HTMLElement>();
  const schedule = (container: HTMLElement) => {
    scheduled.add(container);
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      for (const target of scheduled) fitContainer(target);
      scheduled.clear();
    });
  };

  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      schedule(entry.target as HTMLElement);
    }
  });
  containers.forEach((container) => {
    observer.observe(container);
    schedule(container);
  });
  document.fonts?.ready.then(() => {
    containers.forEach(schedule);
  });
}

syncCardSummaries();
