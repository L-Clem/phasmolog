// Run after npm run build. Uses Chromium and the optional playwright package.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');
const { resolve, sep } = require('node:path');
const root = resolve('dist');
const sizes = [[320,680],[390,844],[844,390],[768,1024],[992,800],[1280,800],[1680,960]];
const capture = process.argv.includes('--screenshots');
if (capture) mkdirSync('output/ui', { recursive: true });

async function check(page, name) {
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const problems = await page.evaluate(() => {
      const issues = [];
      const area = document.querySelector('dialog[open]') || document.body;
      if (document.documentElement.scrollWidth > innerWidth) issues.push('page');
      for (const el of [area, ...area.querySelectorAll('button, summary, form, [role=group], .matchBody, .pPage, #roomScroll, #pBody, #wikiScroll, #learnScroll')]) {
        if (!el.clientWidth || !el.getClientRects().length) continue;
        if (el.scrollWidth > el.clientWidth + 2)
          issues.push((el.id || el.textContent.trim().slice(0,20)) + ' +' + (el.scrollWidth-el.clientWidth));
      }
      if (area.tagName === 'DIALOG') {
        const rect = area.getBoundingClientRect();
        if (rect.left < 0 || rect.top < 0 || rect.bottom > innerHeight + 1) issues.push('dialog');
      }
      if ((innerWidth < 992) !== !!document.querySelector('#mobileNav').offsetWidth) issues.push('navigation');
      return issues;
    });
    assert.deepEqual(problems, [], name + ' ' + width + ' ' + problems.join(', '));
    if (capture && [390,1280].includes(width))
      await page.screenshot({path: 'output/ui/' + name + '-' + width + '.png'});
  }
}

async function run(browser, locale) {
  const page = await browser.newPage({ locale, reducedMotion: 'reduce', hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const path = resolve(root, url.pathname.slice(1) || 'index.html');
    if (url.hostname !== 'localhost' || !path.startsWith(root + sep)) return route.abort();
    return route.fulfill({ path });
  });
  await page.routeWebSocket('**/api/room', socket => {
    socket.send(JSON.stringify({ kind: 'welcome', number: 1, code: 'K7MX42QW', token: 'a'.repeat(64) }));
    socket.send(JSON.stringify({ kind: 'presence', online: [1,2], away: [3] }));
    socket.onMessage(msg => { if (msg === 'ping') socket.send('pong'); });
  });
  await page.goto('http://localhost/');
  await page.waitForSelector('#list [data-dismiss]');
  assert.equal(await page.locator('html').getAttribute('lang'), locale.slice(0,2));
  const screen = name => check(page, locale + '-' + name);
  await screen('home');
  await page.click('[data-k=e][data-v="1"]');
  await page.waitForFunction(() => document.querySelectorAll('#list [data-dismiss]').length === 13);
  assert.ok(await page.locator('#list .proof-chip.yes').count());
  await page.click('[data-k=e][data-v="1"]');
  await page.click('[data-panel=traits]');
  await screen('traits');
  await page.click('[data-panel=proof]');
  for (const id of ['findRoom','openProfiles','learnHeader','openWiki','peerOpen']) {
    await page.click('#' + id);
    await page.waitForSelector('dialog[open]');
    await screen(id);
    if (id === 'findRoom') {
      await page.setViewportSize({ width: 390, height: 844 });
      assert.ok(await page.locator('#roomName').evaluate(el =>
        el.getBoundingClientRect().bottom <= el.nextElementSibling.getBoundingClientRect().top));
    }
    if (id === 'openWiki') {
      await page.click('[data-entity=Goryo]');
      await page.click('#wikiChecks summary');
      await page.waitForSelector('#wikiChecks[open]');
      await screen('wikiChecks');
    }
    if (id === 'peerOpen') {
      await page.click('#peerJoin');
      await screen('peerJoin');
      await page.click('#peerCancel');
      await page.click('#peerInvite');
      await page.waitForSelector('#peerMembers [data-state=reconnecting]');
      assert.equal(await page.locator('#peerMembers li').count(), 4);
      await screen('presence');
      await page.evaluate(() => window.dispatchEvent(new Event('offline')));
      await page.waitForSelector('#peerBadge[data-pending]');
      await page.waitForSelector('#peerBadge:not([data-pending])');
      await page.waitForSelector('#peerMembers [data-state=connected]');
    }
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog[open]', { state: 'hidden' });
  }
  await page.click('#matchJump');
  await page.click('[data-match-new=hunt]');
  await page.locator('#huntContext summary').focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('#huntContext[open]');
  await page.click('#huntPlayers summary');
  await screen('hunt');
  await page.emulateMedia({forcedColors:'active'});
  await page.locator('#huntContext summary').focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.locator('#huntContext summary').evaluate(el => el.matches(':focus-visible')), true);
  assert.notEqual(await page.locator('#huntContext summary').evaluate(el => getComputedStyle(el).outlineStyle), 'none');
  assert.deepEqual(errors, []);
  await page.close();
  console.log(locale, sizes.length, 'viewports OK');
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const locale of ['fr-FR','en-US']) await run(browser, locale);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
