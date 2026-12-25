/**
 * Real-render proof shots (skill 07): desktop 1440 + mobile 375 across the
 * scroll journey (hero, stations, finale), plus the ?gl=0 fallback.
 * Usage:
 *   npm run build && npm run start   (in another terminal)
 *   npm run screenshot               (BASE_URL / OUT_DIR / PREFIX env)
 * Headless Chromium is a software renderer, so the 3D shots use ?gl=1
 * to force WebGL — exactly what that flag exists for.
 */
import { chromium } from "playwright-core";
import { mkdir, readdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = process.env.OUT_DIR ?? new URL("../docs/", import.meta.url).pathname;
const PREFIX = process.env.PREFIX ?? "";

async function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const cache = join(homedir(), ".cache/ms-playwright");
  try {
    const dirs = (await readdir(cache)).filter((d) => d.startsWith("chromium"));
    for (const d of dirs.sort().reverse()) {
      for (const rel of [
        "chrome-linux/chrome",
        "chrome-linux/headless_shell",
        "chrome-headless-shell-linux64/chrome-headless-shell",
      ]) {
        const p = join(cache, d, rel);
        try {
          await import("node:fs").then((fs) => fs.accessSync(p));
          return p;
        } catch {
          /* keep looking */
        }
      }
    }
  } catch {
    /* fall through to playwright-core default */
  }
  return undefined;
}

const shots = [
  { name: "desktop-1440-hero.png", width: 1440, height: 900, url: `${BASE}/?gl=1`, at: 0 },
  { name: "desktop-1440-station01.png", width: 1440, height: 900, url: `${BASE}/?gl=1`, at: 1 },
  { name: "desktop-1440-station05.png", width: 1440, height: 900, url: `${BASE}/?gl=1`, at: 5 },
  { name: "desktop-1440-station09.png", width: 1440, height: 900, url: `${BASE}/?gl=1`, at: 9 },
  { name: "desktop-1440-finale.png", width: 1440, height: 900, url: `${BASE}/?gl=1`, at: 10 },
  { name: "mobile-375-hero.png", width: 375, height: 812, url: `${BASE}/?gl=1`, at: 0 },
  { name: "mobile-375-station01.png", width: 375, height: 812, url: `${BASE}/?gl=1`, at: 1 },
  { name: "mobile-375-finale.png", width: 375, height: 812, url: `${BASE}/?gl=1`, at: 10 },
  { name: "desktop-1440-gl0.png", width: 1440, height: 900, url: `${BASE}/?gl=0`, at: 0 },
  { name: "mobile-375-gl0.png", width: 375, height: 812, url: `${BASE}/?gl=0`, at: 1 },
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: await findChromium(),
  args: ["--use-gl=angle", "--use-angle=swiftshader"],
});

const only = process.env.ONLY?.split(",").filter(Boolean);
for (const shot of only ? shots.filter((s) => only.includes(s.name)) : shots) {
  const page = await browser.newPage({
    viewport: { width: shot.width, height: shot.height },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(shot.url, { waitUntil: "networkidle" });
  if (shot.url.includes("gl=1")) {
    await page.waitForSelector(".yard canvas", { timeout: 30000 });
  }
  await page.waitForTimeout(2000);
  if (shot.at > 0) {
    await page.evaluate((index) => {
      const sections = document.querySelectorAll("main > section");
      const el = sections[index];
      if (el) window.scrollTo({ top: el.offsetTop, behavior: "instant" });
    }, shot.at);
    // Camera glide + material settle on the software renderer.
    await page.waitForTimeout(2400);
  }
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === "Pause motion",
    );
    btn?.click();
  });
  await page.waitForTimeout(900);
  await page.screenshot({
    path: join(OUT, PREFIX + shot.name),
    timeout: 180000,
  });
  console.log(
    `${PREFIX + shot.name}  console-errors=${errors.length}${errors.length ? " :: " + errors.join(" | ") : ""}`,
  );
  await page.close();
}

await browser.close();
console.log("done ->", OUT);
