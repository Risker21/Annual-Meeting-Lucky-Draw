const { chromium } = require('../.tools/node_modules/playwright');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const state = page => page.evaluate(() => ({
  phase: document.body.dataset.phase,
  btn: document.getElementById('drawBtn').textContent.trim(),
  reveal: !document.getElementById('reveal').hidden,
  cards: document.querySelectorAll('.winner-card').length,
  panel: document.getElementById('panel').open,
  panelTab: document.querySelector('.panel-tabs button.active')?.textContent,
  formation: !document.getElementById('nameFormation').hidden,
  toast: document.getElementById('toast').classList.contains('visible')
}));
const shot = async (page, file) => {
  const s = await state(page);
  await page.screenshot({ path: file });
  console.log('SHOT', path.basename(file), JSON.stringify(s));
};
const waitText = (page, text) =>
  page.waitForFunction(t => document.getElementById('drawBtn').textContent.includes(t), text, { timeout: 20000 });

(async () => {
  const out = path.resolve(__dirname, '..', 'docs', 'images');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  await page.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
  await page.goto(pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href);

  // 01 opening shuffle
  await page.waitForTimeout(3500);
  await shot(page, path.join(out, '01-opening-shuffle.png'));

  // 02 characters forming
  await page.waitForTimeout(5500);
  await shot(page, path.join(out, '02-opening-formation.png'));

  // 03 first line of copy
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(2500);
  await shot(page, path.join(out, '03-opening-line.png'));

  // back to standby
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.getElementById('drawBtn').textContent.includes('开始抽奖'), null, { timeout: 15000 });
  await page.waitForTimeout(800);
  await shot(page, path.join(out, '04-stage-standby.png'));

  // 05 settings: prizes
  await page.locator('#settingsBtn').click();
  await page.waitForFunction(() => document.getElementById('panel').open);
  await page.waitForTimeout(500);
  await page.locator('#total-p4').fill('8');
  await page.locator('#batch-p4').fill('2');
  await page.locator('#total-p3').fill('3');
  await page.locator('#saveSettings').click();
  await page.waitForFunction(() => !document.getElementById('toast').classList.contains('visible'), null, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(400);
  await shot(page, path.join(out, '05-settings-prizes.png'));

  // 06 settings: music & live
  await page.locator('[data-tab="sound"]').click();
  await page.waitForTimeout(400);
  await shot(page, path.join(out, '06-settings-sound.png'));
  await page.locator('#closePanel').click();
  await page.waitForTimeout(600);

  // 07 spinning
  await page.locator('#drawBtn').click();
  await waitText(page, '揭晓好运');
  await page.waitForTimeout(1200);
  await shot(page, path.join(out, '07-drawing.png'));

  // 08 winners
  await page.locator('#drawBtn').click();
  await page.waitForSelector('.winner-card', { state: 'visible', timeout: 20000 });
  await page.waitForTimeout(1500);
  await shot(page, path.join(out, '08-winners.png'));

  // 09 records
  await page.locator('#settingsBtn').click();
  await page.waitForFunction(() => document.getElementById('panel').open);
  await page.locator('[data-tab="records"]').click();
  await page.waitForTimeout(500);
  await shot(page, path.join(out, '09-records.png'));

  // 10 people
  await page.locator('[data-tab="people"]').click();
  await page.waitForTimeout(500);
  await shot(page, path.join(out, '10-people.png'));
  await page.locator('#closePanel').click();

  await browser.close();
  console.log('done');
})().catch(e => { console.error(e); process.exit(1); });

