import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";

const ROOT = process.cwd();
const IMAGES_DIR = path.join(ROOT, "public/images/2026");
const OUTPUT_WEBP = path.join(IMAGES_DIR, "system-novel-rankings.webp");
const TEMP_PNG = path.join(ROOT, ".tmp-ranking-cover.png");
const TEMP_THUMB_PNG = path.join(ROOT, ".tmp-ranking-cover-thumb.png");

const SYSTEM_COVERS = [
  "cultivation-online.jpg",
  "reincarnated-with-the-strongest-system.jpg",
  "infinite-mana-in-the-apocalypse.webp",
  "fantasy-simulator.webp",
  "simulation-towards-immortality-in-a-group-chat.webp",
  "i-can-level-up-by-staying-idle.jpg",
  "others-level-up-but-i-pursue-cultivation.webp",
  "starting-as-a-son-in-law-to-establish-an-immortal-family.webp",
];

const SPOTLIGHT = {
  outerLeft: "fantasy-simulator.webp",
  innerLeft: "cultivation-online.jpg",
  center: "infinite-mana-in-the-apocalypse.webp",
  innerRight: "reincarnated-with-the-strongest-system.jpg",
  outerRight: "i-can-level-up-by-staying-idle.jpg",
};

function loadCoverUri(file) {
  const fullPath = path.join(IMAGES_DIR, file);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing cover image: ${fullPath}`);
  }
  const ext = path.extname(file).slice(1).toLowerCase();
  const mime = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
  return `data:${mime};base64,${fs.readFileSync(fullPath).toString("base64")}`;
}

function buildHtml(bgCovers, spotlight) {
  const cols = 8;
  const rows = 6;
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push(bgCovers[(r * 3 + c) % bgCovers.length]);
    }
  }
  const gridItems = cells
    .map(
      (src) => `
      <div class="bg-card">
        <img src="${src}" alt="" />
      </div>`,
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1280px;
    height: 720px;
    overflow: hidden;
    background: #121316;
  }
  .canvas {
    position: relative;
    width: 1280px;
    height: 720px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #121316;
  }
  /* Recessed dark tilted cover wall */
  .bg-grid {
    position: absolute;
    inset: -340px;
    display: grid;
    grid-template-columns: repeat(8, 174px);
    grid-auto-rows: 244px;
    gap: 12px;
    transform: rotate(20deg);
    transform-origin: center;
    justify-content: center;
    align-content: center;
  }
  .bg-card {
    width: 174px;
    height: 244px;
    border-radius: 8px;
    overflow: hidden;
    background: #1b1b1f;
  }
  .bg-card img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    filter: blur(2px) brightness(0.32) saturate(0.55) contrast(1.05);
  }
  .vignette {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(ellipse at 50% 48%, rgba(18, 19, 22, 0.08) 0%, rgba(18, 19, 22, 0.78) 78%, rgba(18, 19, 22, 0.92) 100%),
      linear-gradient(180deg, rgba(18, 19, 22, 0.25) 0%, rgba(18, 19, 22, 0) 35%, rgba(18, 19, 22, 0.45) 100%);
    pointer-events: none;
  }
  /* Subtle warm-crimson ambient pool behind the center hero pick */
  .hero-glow {
    position: absolute;
    width: 560px;
    height: 440px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(224, 90, 51, 0.22) 0%, rgba(224, 90, 51, 0) 68%);
    filter: blur(24px);
    pointer-events: none;
    z-index: 1;
  }
  /* 5-card spotlight fan */
  .fan {
    position: relative;
    z-index: 2;
    width: 1120px;
    height: 520px;
  }
  .spot {
    position: absolute;
    left: 50%;
    top: 50%;
    border-radius: 14px;
    overflow: hidden;
    background: #1b1b1f;
    transform-origin: center bottom;
  }
  .spot img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .spot-outer-left {
    width: 248px;
    height: 348px;
    margin-left: -490px;
    margin-top: -154px;
    transform: rotate(-13deg);
    z-index: 1;
    border: 1px solid rgba(227, 226, 230, 0.12);
    box-shadow: 0 24px 50px rgba(0, 0, 0, 0.78);
  }
  .spot-outer-left img { filter: brightness(0.72) contrast(1.04); }

  .spot-outer-right {
    width: 248px;
    height: 348px;
    margin-left: 242px;
    margin-top: -154px;
    transform: rotate(13deg);
    z-index: 1;
    border: 1px solid rgba(227, 226, 230, 0.12);
    box-shadow: 0 24px 50px rgba(0, 0, 0, 0.78);
  }
  .spot-outer-right img { filter: brightness(0.72) contrast(1.04); }

  .spot-inner-left {
    width: 286px;
    height: 400px;
    margin-left: -346px;
    margin-top: -194px;
    transform: rotate(-6deg);
    z-index: 2;
    border: 1px solid rgba(227, 226, 230, 0.22);
    box-shadow: -12px 26px 56px rgba(0, 0, 0, 0.85);
  }
  .spot-inner-left img { filter: brightness(0.92) contrast(1.05); }

  .spot-inner-right {
    width: 286px;
    height: 400px;
    margin-left: 60px;
    margin-top: -194px;
    transform: rotate(6deg);
    z-index: 2;
    border: 1px solid rgba(227, 226, 230, 0.22);
    box-shadow: 12px 26px 56px rgba(0, 0, 0, 0.85);
  }
  .spot-inner-right img { filter: brightness(0.92) contrast(1.05); }

  .spot-center {
    width: 336px;
    height: 470px;
    margin-left: -168px;
    margin-top: -235px;
    z-index: 3;
    border: 1.5px solid rgba(227, 226, 230, 0.28);
    box-shadow:
      0 34px 72px rgba(0, 0, 0, 0.92),
      0 14px 28px rgba(0, 0, 0, 0.78);
  }
  .spot-center img { filter: brightness(1.02) contrast(1.06); }
</style>
</head>
<body>
  <div class="canvas">
    <div class="bg-grid">
      ${gridItems}
    </div>
    <div class="vignette"></div>
    <div class="hero-glow"></div>
    <div class="fan">
      <div class="spot spot-outer-left"><img src="${spotlight.outerLeft}" alt="" /></div>
      <div class="spot spot-outer-right"><img src="${spotlight.outerRight}" alt="" /></div>
      <div class="spot spot-inner-left"><img src="${spotlight.innerLeft}" alt="" /></div>
      <div class="spot spot-inner-right"><img src="${spotlight.innerRight}" alt="" /></div>
      <div class="spot spot-center"><img src="${spotlight.center}" alt="" /></div>
    </div>
  </div>
</body>
</html>`;
}

async function main() {
  const bgCovers = SYSTEM_COVERS.map(loadCoverUri);
  const spotlight = Object.fromEntries(
    Object.entries(SPOTLIGHT).map(([k, f]) => [k, loadCoverUri(f)]),
  );

  const html = buildHtml(bgCovers, spotlight);
  const browser = await chromium.launch({ channel: "msedge" });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
    });
    await page.setContent(html, { waitUntil: "load" });
    await page.screenshot({ path: TEMP_PNG, type: "png" });
  } finally {
    await browser.close();
  }

  execFileSync(
    "ffmpeg",
    ["-y", "-i", TEMP_PNG, "-c:v", "libwebp", "-quality", "88", OUTPUT_WEBP],
    { stdio: "inherit" },
  );
  execFileSync(
    "ffmpeg",
    ["-y", "-i", TEMP_PNG, "-vf", "scale=580:326", TEMP_THUMB_PNG],
    { stdio: "inherit" },
  );
  fs.unlinkSync(TEMP_PNG);

  const webpSizeKiB = (fs.statSync(OUTPUT_WEBP).size / 1024).toFixed(1);
  console.log(
    `Generated ${OUTPUT_WEBP} (${webpSizeKiB} KiB) — 5-card spotlight, ${bgCovers.length} bg covers`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
