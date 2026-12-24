/**
 * Real-render proof shots (skill 07): desktop 1440 + mobile 375,
 * plus the ?gl=0 fallback state. Usage:
 *   npm run build && npm run start   (in another terminal)
 *   npm run screenshot               (BASE_URL env to override)
 * Headless Chromium is a software renderer, so the 3D shots use ?gl=1
 * to force WebGL — exactly what that flag exists for.
 */
import { chromium } from "playwright-core";
import { mkdir, readdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = new URL("../docs/", import.meta.url).pathname;

async function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const cache = join(homedir(), ".cache/ms-playwright");
  try {
    const dirs = (await readdir(cache)).filter((d) =>
      d.startsWith("chromium"),
    );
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
  { name: "desktop-1440.png", width: 1440, height: 900, url: `${BASE}/?gl=1`, full: false },
  { name: "desktop-1440-full.png", width: 1440, height: 900, url: `${BASE}/?gl=1`, full: true },
  { name: "mobile-375.png", width: 375, height: 812, url: `${BASE}/?gl=1`, full: false },
  { name: "mobile-375-full.png", width: 375, height: 812, url: `${BASE}/?gl=1`, full: true },
  { name: "desktop-1440-gl0-fallback.png", width: 1440, height: 900, url: `${BASE}/?gl=0`, full: false },
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: await findChromium(),
  args: ["--use-gl=angle", "--use-angle=swiftshader"],
});

for (const shot of shots) {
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
  // Wait until the GPU gate has actually decided (readout leaves "…"),
  // then let the knot turn into a composed angle and fonts settle.
  await page.waitForFunction(
    () => {
      const dd = document.querySelector(".stage-readout dd");
      return dd && dd.textContent.trim() !== "…";
    },
    null,
    { timeout: 30000 },
  );
  if (shot.url.includes("gl=1")) {
    await page.waitForSelector(".stage-canvas canvas", { timeout: 30000 });
  }
  await page.waitForTimeout(2200);
  await page.screenshot({
    path: join(OUT, shot.name),
    fullPage: shot.full,
    animations: "disabled",
    timeout: 60000,
  });
  console.log(
    `${shot.name}  console-errors=${errors.length}${errors.length ? " :: " + errors.join(" | ") : ""}`,
  );
  await page.close();
}

await browser.close();
console.log("done ->", OUT);
