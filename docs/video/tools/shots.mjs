// Prévia: tira um PNG de cada cena com todos os elementos visíveis.
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
const out = process.argv[2];
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(pathToFileURL(new URL("../pitch.html", import.meta.url).pathname.slice(1)).href + "?manual");
const n = await page.evaluate(() => document.querySelectorAll(".scene").length);
for (let i = 0; i < n; i++) {
  await page.evaluate((i) => {
    const s = [...document.querySelectorAll(".scene")];
    s.forEach((e, j) => e.classList.toggle("active", j === i));
    s[i].querySelectorAll("[data-at]").forEach((e) => e.classList.add("on"));
  }, i);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/scene-${String(i + 1).padStart(2, "0")}.png` });
}
await browser.close();
