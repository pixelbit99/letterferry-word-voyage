/* Real browser playthrough; screenshots are direct page.screenshot outputs, never composited. */
import assert from 'node:assert/strict';
import { mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
const repo = fileURLToPath(new URL('../', import.meta.url));
const captures = resolve(repo, 'screenshots'); mkdirSync(captures, { recursive: true });
const browser = await chromium.launch({ headless: true, ...(process.env.FERRY_CHROME ? { executablePath: process.env.FERRY_CHROME } : {}), args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
const page = await context.newPage();
const errors = []; const external = [];
page.on('pageerror', err => errors.push(err.message));
page.on('request', req => { if (/^https?:/.test(req.url())) external.push(req.url()); });
const entry = new URL('../game/index.html', import.meta.url).href;
const save = async name => {
  await page.screenshot({ path: resolve(captures, name), type: 'jpeg', quality: 86, fullPage: false, animations: 'disabled' });
  assert.ok(statSync(resolve(captures, name)).size <= 262144, name + ' exceeds 256 KiB');
};
try {
  await page.goto(entry);
  await page.waitForSelector('.tile');
  assert.equal(await page.title(), 'LETTERFERRY · One letter, two new meanings');
  await page.locator('#sail-button').click();
  assert.match(await page.locator('#feedback').textContent(), /choose one letter/i);
  await page.getByRole('button', { name: 'Carry S from STONE', exact: true }).click();
  await page.locator('#left-answer').fill('TONE'); await page.locator('#right-answer').fill('CARS');
  await page.locator('#right-answer').press('Enter');
  assert.match(await page.locator('#feedback').textContent(), /letters fit/);
  await page.locator('#left-answer').fill('NOTE'); await page.locator('#right-answer').fill('SCAR');
  await page.locator('#right-answer').press('Enter');
  assert.match(await page.locator('#feedback').textContent(), /Safe crossing/);
  assert.equal(await page.locator('#score').textContent(), '100');
  await save('1-one-letter-two-meanings.jpg');
  await page.locator('#sail-button').click();
  let round = 1;
  while (round < 5) {
    const puzzle = await page.evaluate(() => {
      const sea = document.getElementById('location').textContent;
      return window.FerryPuzzles.find(p => p.sea.toUpperCase() === sea);
    });
    if (round === 1) {
      await page.locator('#hint-button').click();
      assert.match(await page.locator('#hint-note').textContent(), new RegExp('carry ' + puzzle.letter));
      assert.equal(await page.locator('#crossing-value').textContent(), '80 pts aboard');
      await save('2-the-ferrymans-hint.jpg');
    } else await page.getByRole('button', { name: 'Carry ' + puzzle.letter + ' from ' + puzzle.from, exact: true }).first().click();
    await page.locator('#left-answer').fill(puzzle.answers[0].toLowerCase());
    await page.locator('#right-answer').fill(puzzle.answers[1]);
    await page.locator('#right-answer').press('Enter');
    assert.match(await page.locator('#feedback').textContent(), /Safe crossing/);
    if (round === 4) await save('3-the-final-crossing.jpg');
    await page.locator('#sail-button').click();
    round++;
  }
  assert.equal(await page.locator('#final-score').textContent(), '480');
  assert.equal(await page.locator('.receipt').count(), 5);
  assert.ok(await page.locator('#arrival-view').isVisible());
  await save('4-safe-in-the-harbour.jpg');
  await page.locator('#again-button').click();
  assert.equal(await page.locator('#score').textContent(), '000');
  assert.equal(await page.locator('#crossing-counter').textContent(), 'CROSSING 01 / 05');
  for (let i = 0; i < 3; i++) await page.locator('#hint-button').click();
  assert.ok(await page.locator('#hint-button').isDisabled());
  assert.equal(await page.locator('#crossing-value').textContent(), '40 pts aboard');
  await page.locator('#sail-button').click(); assert.equal(await page.locator('#score').textContent(), '040');
  await page.locator('#restart-button').click(); assert.ok(await page.locator('#restart-dialog').isVisible());
  await page.getByRole('button', { name: 'Keep sailing' }).click(); assert.equal(await page.locator('#score').textContent(), '040');
  await page.locator('#restart-button').click(); await page.getByRole('button', { name: 'Start over', exact: true }).click();
  await page.waitForFunction(() => document.getElementById('score').textContent === '000');
  assert.equal(await page.locator('#score').textContent(), '000');
  await page.locator('#help-toggle').click(); assert.equal(await page.locator('#help-toggle').getAttribute('aria-expanded'), 'false');
  await page.locator('#help-toggle').click(); assert.ok(await page.locator('#field-guide').isVisible());
  await page.locator('#hint-button').click();
  const correctCargo = await page.locator('#cargo').textContent();
  const wrongTile = page.locator('#departure-letters button').filter({ hasNotText: correctCargo }).first();
  await wrongTile.click(); await page.locator('#hint-button').click();
  assert.equal(await page.locator('#cargo').textContent(), correctCargo, 'A later hint restores its correct cargo');
  await page.locator('#hint-button').click(); await page.locator('#sail-button').click();
  await page.locator('#restart-button').click(); await page.keyboard.press('Escape');
  assert.equal(await page.locator('#score').textContent(), '040', 'Escape must cancel, including after an earlier restart');
  assert.deepEqual(external, [], 'The game made a network request');
  assert.deepEqual(errors, [], 'The game raised a browser error');
  console.log('PASS: offline file:// playthrough, wrong guesses, five crossings, hints, scoring, end screen, replay, restart, and guide toggle.');
  const phone = await context.newPage(); await phone.setViewportSize({ width: 390, height: 844 });
  await phone.goto(entry); await phone.waitForSelector('.tile');
  assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Phone layout overflows');
  const mobileSeed = await phone.evaluate(() => {
    for (let seed = 1; seed < 100; seed++) if (window.FerryEngine.makeVoyage(window.FerryPuzzles, 'voyage-' + seed, false)[4].from.length === 6) return seed;
  });
  assert.ok(mobileSeed);
  await phone.evaluate(seed => localStorage.setItem('letterferry-voyage', String(seed)), mobileSeed);
  await phone.reload();
  for (let round = 0; round < 4; round++) {
    for (let hint = 0; hint < 3; hint++) await phone.locator('#hint-button').click();
    await phone.locator('#sail-button').click(); await phone.locator('#sail-button').click();
  }
  assert.equal(await phone.locator('#departure-letters button').count(), 6);
  const fit = await phone.evaluate(() => {
    const tiles = document.querySelector('#departure-letters').getBoundingClientRect();
    const shore = document.querySelector('.departure').getBoundingClientRect();
    return tiles.left >= shore.left && tiles.right <= shore.right;
  });
  assert.ok(fit, 'Six-letter words must fit on a narrow shore');
  console.log('PASS: 390px mobile layout and six-letter cargo banks fit.');
  const privateContext = await browser.newContext();
  await privateContext.addInitScript(() => { Storage.prototype.getItem = () => { throw new Error('Storage disabled'); }; Storage.prototype.setItem = () => { throw new Error('Storage disabled'); }; });
  const privatePage = await privateContext.newPage();
  await privatePage.goto(entry); await privatePage.waitForSelector('.tile');
  for (let hint = 0; hint < 3; hint++) await privatePage.locator('#hint-button').click();
  await privatePage.locator('#sail-button').click();
  assert.equal(await privatePage.locator('#score').textContent(), '040');
  await privateContext.close();
  console.log('PASS: gameplay works with browser storage disabled.');
  console.log('Created four genuine, unedited JPEG browser screenshots.');
} finally { await browser.close(); }
