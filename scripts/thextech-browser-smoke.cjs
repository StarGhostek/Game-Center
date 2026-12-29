const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8081';
const outputDirectory = path.resolve(process.env.OUT_DIR || '/tmp/thextech-smoke');
fs.mkdirSync(outputDirectory, { recursive: true });

(async () => {
  const report = { baseURL, cases: [], errors: [], requestsFailed: [] };
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    for (const mode of ['play', 'world', 'editor']) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
      const page = await context.newPage();
      const result = { mode, url: `${baseURL}/game?mode=${mode}&sound=0`, console: [], errors: [], requestsFailed: [], episodeRequests: [], screenshots: [] };
      report.cases.push(result);
      page.on('console', (message) => result.console.push({ type: message.type(), text: message.text() }));
      page.on('pageerror', (error) => result.errors.push(String(error)));
      page.on('requestfailed', (request) => result.requestsFailed.push({ url: request.url(), error: request.failure()?.errorText }));
      page.on('request', (request) => { if (request.url().includes('/episode/')) result.episodeRequests.push(request.url()); });
      const snap = async (name) => {
        const filename = path.join(outputDirectory, `${mode}-${name}.png`);
        await page.screenshot({ path: filename, fullPage: true });
        result.screenshots.push(filename);
      };
      try {
        await page.goto(result.url, { waitUntil: 'domcontentloaded', timeout: 120000 });
        await page.waitForTimeout(25000);
        await snap('initial');
        await page.mouse.move(640, 400);
        await page.mouse.down();
        await page.waitForTimeout(750);
        await page.mouse.up();
        await page.waitForTimeout(10000);
        await snap('ready');
        result.arguments = await page.evaluate(() => globalThis.Module?.arguments || null).catch(() => null);
        result.status = await page.locator('#status').textContent().catch(() => null);
        result.canvas = await page.locator('canvas').evaluate((element) => ({ width: element.width, height: element.height })).catch(() => null);
        if (mode === 'play') {
          await page.locator('canvas').focus();
          await page.keyboard.down('ArrowRight');
          await page.waitForTimeout(1800);
          await page.keyboard.up('ArrowRight');
          await page.waitForTimeout(1000);
          await snap('moved');
        }
      } catch (error) {
        result.fatal = String(error.stack || error);
      } finally {
        report.errors.push(...result.errors.map((error) => `${mode}: ${error}`));
        report.requestsFailed.push(...result.requestsFailed.map((error) => `${mode}: ${JSON.stringify(error)}`));
        await context.close();
      }
    }
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(outputDirectory, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ outputDirectory, cases: report.cases.map((item) => ({ mode: item.mode, errors: item.errors, requestsFailed: item.requestsFailed, fatal: item.fatal, episodeRequests: item.episodeRequests.length, screenshots: item.screenshots })) }, null, 2));
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
