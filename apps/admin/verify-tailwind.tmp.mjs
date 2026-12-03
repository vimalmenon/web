// Confirms the Tailwind chrome actually paints, rather than just compiling.
import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:4602';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { height: 950, width: 1440 } });

for (const route of ['/', '/architecture', '/portfolio']) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
  const data = await page.evaluate(() => {
    const aside = document.querySelector('aside');
    const active = document.querySelector('nav a[aria-current="page"]');
    const heading = document.querySelector('h1,h2');
    const cards = document.querySelectorAll('main li.rounded-card, main li[class*="rounded-card"]');
    const sheet = [...document.styleSheets].some((s) => {
      try {
        return [...s.cssRules].some((r) => (r.cssText || '').includes('--color-primary'));
      } catch {
        return false;
      }
    });
    return {
      bg: aside ? getComputedStyle(aside).backgroundColor : null,
      bodyFont: getComputedStyle(document.body).fontFamily.split(',')[0],
      cards: cards.length,
      heading: heading?.textContent?.trim() ?? null,
      sidebarLinks: document.querySelectorAll('nav[aria-label="Sections"] a').length,
      activeLink: active?.textContent?.trim() ?? null,
      tailwindVars: sheet,
      htmlBg: getComputedStyle(document.documentElement).backgroundColor,
    };
  });
  console.log(`  ${route.padEnd(14)} ${JSON.stringify(data)}`);
}

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${BASE}/architecture`, { waitUntil: 'networkidle' });
const mobile = await page.evaluate(() => ({
  asideVisible: !!document.querySelector('aside') && getComputedStyle(document.querySelector('aside')).display !== 'none',
  menuButton: !!document.querySelector('header button'),
  overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
}));
console.log(`  390px          ${JSON.stringify(mobile)}`);

await page.setViewportSize({ width: 1440, height: 950 });
await page.goto(`${BASE}/architecture`, { waitUntil: 'networkidle' });
await page.screenshot({ path: '/tmp/admin-architecture.png', fullPage: false });
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${BASE}/architecture`, { waitUntil: 'networkidle' });
await page.screenshot({ path: '/tmp/admin-architecture-mobile.png', fullPage: false });

await browser.close();
