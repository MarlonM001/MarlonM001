// Graba la animación de "Mi actividad en 3D" para el README.
// Abre la página 3D del portafolio en modo captura, gira la cámara 360°
// y une los cuadros en un GIF con ffmpeg.
import { chromium } from "playwright";
import { mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";

const URL = process.env.PAGE_URL || "https://portafolio-marlon-eosin.vercel.app/actividad-3d.html?captura=1";
const OUT = process.env.OUT || "gallery/actividad-3d.gif";
const FRAMES = 90;
const W = 960, H = 480;

rmSync("frames", { recursive: true, force: true });
mkdirSync("frames");

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on("pageerror", (e) => console.error("Error en la página:", e.message));
await page.goto(URL, { waitUntil: "networkidle", timeout: 90_000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 90_000 });
await page.waitForTimeout(800);

for (let i = 0; i < FRAMES; i++) {
  const a = Math.PI * 0.62 + (i / FRAMES) * Math.PI * 2;
  await page.evaluate((ang) => window.__setAngle(ang), a);
  await page.screenshot({ path: `frames/f${String(i).padStart(3, "0")}.png` });
}
await browser.close();

execFileSync("ffmpeg", [
  "-y", "-loglevel", "error",
  "-framerate", "18", "-i", "frames/f%03d.png",
  "-vf", "split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle",
  "-loop", "0", OUT,
], { stdio: "inherit" });
rmSync("frames", { recursive: true, force: true });
console.log("Listo:", OUT);
