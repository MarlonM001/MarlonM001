// Graba la animación "Mi actividad en 3D" del README.
// Abre actividad-3d.html (en esta misma carpeta), dibuja cada cuadro con
// window.__frame(t) y une los cuadros en un GIF con ffmpeg.
import { chromium } from "playwright";
import { mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE = process.env.PAGE_URL || pathToFileURL(join(HERE, "actividad-3d.html")).href;
const OUT = process.env.OUT || "gallery/actividad-3d.webp";
const FRAMES = 150;          // 8,3 s a 18 cuadros por segundo
const W = 960, H = 500;

rmSync("frames", { recursive: true, force: true });
mkdirSync("frames");

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--allow-file-access-from-files"],
});
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
if (globalThis.__setupRoutes) await globalThis.__setupRoutes(page);
page.on("pageerror", (e) => console.error("Error en la página:", e.message));
await page.goto(PAGE, { waitUntil: "load", timeout: 90_000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120_000 });
await page.waitForTimeout(500);

for (let i = 0; i < FRAMES; i++) {
  await page.evaluate((t) => window.__frame(t), i / FRAMES);
  await page.screenshot({ path: `frames/f${String(i).padStart(3, "0")}.png` });
}
await browser.close();

execFileSync("ffmpeg", [
  "-y", "-loglevel", "error",
  "-framerate", "18", "-i", "frames/f%03d.png",
  "-c:v", "libwebp_anim", "-lossless", "0", "-quality", "72", "-compression_level", "6",
  "-loop", "0", OUT,
], { stdio: "inherit" });
rmSync("frames", { recursive: true, force: true });
console.log("Listo:", OUT);
