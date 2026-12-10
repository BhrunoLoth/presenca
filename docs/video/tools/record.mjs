// Grava pitch.html em tempo real (1920x1080) e converte para MP4 H.264 com ffmpeg-static.
import { chromium } from "playwright-core";
import { pathToFileURL, fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { mkdirSync, renameSync } from "node:fs";
import ffmpeg from "ffmpeg-static";

const root = fileURLToPath(new URL("..", import.meta.url));
const raw = `${root}/raw`;
mkdirSync(raw, { recursive: true });

const tStart = Date.now();
const browser = await chromium.launch({ channel: "chrome", args: ["--force-device-scale-factor=1"] });
const ctx = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  recordVideo: { dir: raw, size: { width: 1920, height: 1080 } }
});
const tVideo = Date.now(); // o vídeo começa a contar ao criar o contexto
const page = await ctx.newPage();
await page.goto(pathToFileURL(`${root}/pitch.html`).href + "?manual");
await page.waitForTimeout(800);
const total = await page.evaluate(() => { window.__start(); return window.__total; });
console.log(`gravando ${total}s`);
await page.waitForFunction(() => window.__done === true, null, { timeout: (total + 30) * 1000, polling: 500 });
const marks = await page.evaluate(() => window.__marks);
const rel = marks.map((m) => (m - tVideo) / 1000);
const offset = rel[0];
const scenes = rel.map((t) => +(t - offset).toFixed(2));
console.log("inicio das cenas no MP4 (s):", JSON.stringify(scenes));
await page.waitForTimeout(1500);
const video = page.video();
await ctx.close();
await browser.close();
const webm = await video.path();
const final = `${root}/presenca-pitch.webm`;
renameSync(webm, final);

execFileSync(ffmpeg, [
  "-y", "-ss", offset.toFixed(2), "-i", final, "-t", String(scenes[scenes.length - 1] + 1),
  "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "30",
  "-movflags", "+faststart", `${root}/presenca-pitch.mp4`
], { stdio: "inherit" });
console.log("ok:", `${root}/presenca-pitch.mp4`);
