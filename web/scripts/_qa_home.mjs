import { chromium } from 'playwright-core';
const out = 'C:/Users/wasim_8hspvj9/AppData/Local/Temp/opencode';
const BASE = 'http://localhost:3124/marxistAI';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });

for (const [label, opts] of [
  ['desktop', { viewport: { width: 1440, height: 1000 } }],
  ['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }],
]) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
  for (const loc of ['pt', 'en']) {
    await page.goto(`${BASE}/${loc}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const info = await page.evaluate(() => {
      const img = document.querySelector('.home-figure img');
      return {
        kicker: document.querySelector('.hero-kicker')?.textContent?.slice(0, 90),
        aboutTitle: document.querySelector('#about-title')?.textContent,
        paras: document.querySelectorAll('.home-about-main p').length,
        credits: document.querySelectorAll('.home-credits div').length,
        figure: Boolean(img),
        imgOk: img ? img.complete && img.naturalWidth > 0 : null,
        imgW: img ? img.naturalWidth : 0,
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      };
    });
    console.log(label, loc, JSON.stringify(info));
    if (label === 'desktop') await page.screenshot({ path: `${out}/about_home_${loc}.png`, fullPage: false });
    else if (loc === 'pt') await page.screenshot({ path: `${out}/about_home_pt_m.png`, fullPage: false });
  }
  console.log(label, 'errors:', errors.length ? errors.slice(0, 5) : 'none');
  await ctx.close();
}
await browser.close();
