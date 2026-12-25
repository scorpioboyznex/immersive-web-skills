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
import { mkdir, readdir, writeFile } from "node:fs/promises";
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
  { name: "desktop-1440-station04.png", width: 1440, height: 900, url: `${BASE}/?gl=1`, at: 4 },
  { name: "desktop-1440-station09.png", width: 1440, height: 900, url: `${BASE}/?gl=1`, at: 9 },
  { name: "desktop-1440-finale.png", width: 1440, height: 900, url: `${BASE}/?gl=1`, at: 10 },
  { name: "mobile-375-hero.png", width: 375, height: 812, url: `${BASE}/?gl=1`, at: 0 },
  { name: "mobile-375-station01.png", width: 375, height: 812, url: `${BASE}/?gl=1`, at: 1 },
  { name: "mobile-375-station05.png", width: 375, height: 812, url: `${BASE}/?gl=1`, at: 5 },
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
const page = await browser.newPage({ deviceScaleFactor: 1 });
// Paused motion = demand frameloop: one settled frame per scroll stop.
// On a software rasteriser a continuous post chain starves capture;
// the frozen frame is the same render, held still.
await page.addInitScript(() => {
  try { localStorage.setItem("iw-motion-paused", "1"); } catch {}
});
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(String(e)));
let currentUrl = "";
let currentMobile = null;
for (const shot of only ? shots.filter((x) => only.includes(x.name)) : shots) {
  errors.length = 0;
  await page.setViewportSize({ width: shot.width, height: shot.height });
  // Reload when crossing the mobile breakpoint: the canvas reads
  // window.innerWidth at mount (fov, dpr, camera keys), so a resized
  // desktop page is not a phone.
  if (shot.url !== currentUrl || (shot.width < 640) !== currentMobile) {
    await page.goto(shot.url, { waitUntil: "domcontentloaded", timeout: 120000 });
    currentUrl = shot.url;
    currentMobile = shot.width < 640;
    if (shot.url.includes("gl=1")) {
      await page.waitForSelector(".yard canvas", { timeout: 60000 });
    } else {
      await page.waitForSelector("main.gl0", { timeout: 60000 });
    }
    await page.waitForTimeout(4500);
  }
  await page.evaluate((index) => {
    const sections = document.querySelectorAll("main > section");
    const el = sections[index];
    if (el) window.scrollTo({ top: el.offsetTop, behavior: "instant" });
  }, shot.at);
  await page.waitForTimeout(shot.at > 0 ? 3000 : 1200);
  if (shot.at > 0 && shot.url.includes("gl=1")) {
    const want = String(Math.min(shot.at, 9)).padStart(2, "0");
    await page.waitForFunction(
      (w) => document.querySelector(".rail-btn.on .rail-num")?.textContent === w,
      want, { timeout: 30000 },
    ).catch(() => console.log(`${shot.name} rail-wait timeout (want ${want})`));
  }
  if (shot.at === 10) {
    await page.waitForSelector("main.is-dark", { timeout: 30000 })
      .catch(() => console.log(`${shot.name} dark-wait timeout`));
    await page.waitForTimeout(900);
  }
  await page.waitForTimeout(500);
  const cdp = await page.context().newCDPSession(page);
  const { data } = await cdp.send("Page.captureScreenshot", {
    format: "png", fromSurface: false,
  });
  await writeFile(join(OUT, PREFIX + shot.name), Buffer.from(data, "base64"));
  console.log(
    `${PREFIX + shot.name}  console-errors=${errors.length}${errors.length ? " :: " + errors.join(" | ") : ""}`,
  );
}
await page.close();

await browser.close();
console.log("done ->", OUT);
