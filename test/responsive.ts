import { fileURLToPath } from 'node:url';
// Run after deno task build. Uses Chromium and the optional playwright package.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve, sep } from 'node:path';
const root = resolve('dist');
const sizes = [[320,680],[390,844],[844,390],[768,1024],[992,800],[1280,800],[1680,960]];
const audit = Deno.args.includes('--audit');
const violations = new Map();
const capture = Deno.args.includes('--screenshots');
if (capture) mkdirSync('output/ui', { recursive: true });

async function check(page, name) {
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    if (name.endsWith('-history') || name.endsWith('-event') || name.endsWith('-scene')) {
      const selector = name.endsWith('-history') ? '.matchJournalHead' : '#matchForm';
      await page.locator(selector).evaluate(el => el.scrollIntoView({block:'start',behavior:'instant'}));
    }
    if (name.endsWith('-states'))
      await page.locator('#entityStates').evaluate(el => el.scrollIntoView({block:'start',behavior:'instant'}));
    const problems = await page.evaluate(() => {
      const issues = [];
      const area = document.querySelector('dialog[open]') || document.body;
      for (const label of area.querySelectorAll('label[for]')) {
        if (label.offsetWidth && !label.control) issues.push('label '+label.htmlFor);
      }
      const ids = [...document.querySelectorAll('[id]')].map(e=>e.id);
      if (new Set(ids).size !== ids.length) issues.push('duplicate id '+ids.find((id,i)=>ids.indexOf(id)!==i));
      if (document.documentElement.scrollWidth > innerWidth) issues.push('page');
      for (const el of [area, ...area.querySelectorAll('button, summary, form, .stateGrid, [data-entity-state], [role=group], .matchBody, .pPage, #roomScroll, #pBody, #wikiScroll, #learnScroll')]) {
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
    if (audit && (width === 390 || width === 1280)) {
      if (!await page.evaluate(() => !!window.axe)) await page.addScriptTag({path:fileURLToPath(import.meta.resolve('axe-core'))});
      const issues = await page.evaluate(async () => {
        const scope = document.querySelector('dialog[open]') || document;
        const {violations} = await window.axe.run(scope,{resultTypes:['violations']});
        return violations.flatMap(v => v.nodes.map(node => [v.id,node.target.join(' '),node.failureSummary]));
      });
      for (const [id,target,detail] of issues) {
        const key = id+' '+target;
        if (!violations.has(key)) {
          violations.set(key,name);
          console.log(name,key,detail.slice(0,170));
        }
      }
    }
    if (capture && [390,1280].includes(width))
      await page.screenshot({path: 'output/ui/' + name + '-' + width + '.png'});
  }
}

// Exercise the real event handlers and all localized detail views. The two
// directories are rebuilt after each Back action, so never reuse stale nodes.
async function directory(page, id) {
  const count = id === 'learn' ? 81 : 30;
  if (id === 'learn') await page.selectOption('#learnMode','');
  for (const width of [320,1280]) {
    await page.setViewportSize({width,height:800});
    const result = await page.evaluate(id => {
      const dialog=document.getElementById(id);
      const select = id === 'learn' ? '#learnContent [data-lesson]' : '#directory [data-entity]';
      const back = document.getElementById(id+'Back');
      const failures=[], total=dialog.querySelectorAll(select).length;
      for (let i=0;i<total;i++) {
        const button=dialog.querySelectorAll(select)[i];
        const key=button.dataset.lesson || button.dataset.entity;
        button.click();
        const article=dialog.querySelector(id === 'learn' ? '#learnContent' : '#wikiBody');
        const scroll=document.getElementById(id+'Scroll');
        const header=dialog.querySelector('.whead');
        const top=header.getBoundingClientRect().top;
        scroll.scrollTop=scroll.scrollHeight;
        dialog.scrollTop=dialog.scrollHeight;
        if (getComputedStyle(dialog).overflowY !== 'clip' || dialog.scrollTop ||
            header.getBoundingClientRect().top !== top ||
            (scroll.scrollHeight > scroll.clientHeight + 1 && scroll.scrollTop <= 0) ||
            (CSS.supports('overscroll-behavior-y', 'none') &&
              getComputedStyle(scroll).getPropertyValue('overscroll-behavior-y') !== 'none'))
          failures.push(key+' scroll');
        if (!article?.offsetWidth || dialog.scrollWidth > dialog.clientWidth+2 ||
            !article.innerText.trim() || /(?:wiki|book|sign|ghost)\.[A-Za-z]+\./.test(article.innerText) ||
            [...dialog.querySelectorAll('button,summary,.whero')].some(el=>el.clientWidth && el.scrollWidth>el.clientWidth+2))
          failures.push(key);
        back.click();
      }
      return {total,failures};
    },id);
    assert.deepEqual(result,{total:count,failures:[]},id+' '+width+' '+result.failures);
  }
}

async function checkMonitor(page) {
  await page.goto('http://localhost/');
  await page.click('#matchJump');
  await page.click('#playersOpen');
  await page.fill('#sanity-1', '73');
  await page.click('#playersSave');
  await page.click('[data-match-new=sanity]');
  await page.fill('#matchSanity', '62');
  await page.click('#matchSave');
  await page.click('[data-match-new=hunt]');
  await page.click('#huntContext summary');
  await page.fill('#huntDuring', '37');
  await page.click('#huntPlayers summary');
  await page.selectOption('#huntCount', '2');
  await page.fill('#huntPlayer1', '40');
  await page.fill('#huntPlayer2', '50');
  await page.fill('#huntTarget', '40');
  await page.click('#matchSave');
  const edit = '.matchItem[data-kind=hunt] [data-match-action=edit]';
  await page.selectOption('#matchCategory','sanity');
  await page.selectOption('#mode','Cauchemar',{force:true});
  assert.equal(await page.inputValue('#matchCategory'), '');
  assert.equal(await page.isVisible('[data-match-new=sanity]'), false);
  assert.equal(await page.isVisible('.matchItem[data-kind=sanity]'), false);
  assert.doesNotMatch(await page.innerText('#matchTimeline'), /%/);
  await page.click('#playersOpen');
  assert.equal(await page.isVisible('#sanity-1'), false);
  assert.equal(await page.isVisible('#status-1'), true);
  await page.click('#playersClose');
  await page.click('[data-match-new=note]');
  await page.selectOption('#eventType','witness');
  assert.equal(await page.locator('[name=eventValue] option[value=drain]').count(), 0);
  await page.click('#matchCancel');
  await page.click(edit);
  for (const id of ['matchSanity','huntDuring','huntPlayers','huntTarget','huntPlayer1']) {
    assert.equal(await page.isVisible('#'+id), false, id);
  }
  await page.fill('#eventNote','Test');
  await page.click('#matchSave');
  await page.selectOption('#mode','Professionnel',{force:true});
  assert.equal(await page.isVisible('.matchItem[data-kind=sanity]'), true);
  assert.match(await page.innerText('.playerStrip'), /62/);
  await page.click(edit);
  for (const [id,value] of Object.entries({matchSanity:'45',huntDuring:'37',huntTarget:'40',huntPlayer1:'40',huntPlayer2:'50',eventNote:'Test'})) {
    assert.equal(await page.inputValue('#'+id),value,id);
  }
  await page.click('#matchCancel');
  await page.click('[data-match-new=note]');
  await page.selectOption('#eventType','witness');
  await page.selectOption('[name=eventValue]','Moroï');
  await page.selectOption('#eventAuthor','1');
  await page.fill('[name=occurrence]','1');
  await page.click('#matchSave');
  const witness = '.matchItem[data-fact=witness]';
  await page.waitForSelector(witness);
  await page.selectOption('#meds','0 %',{force:true});
  assert.equal(await page.isVisible(witness), false);
  assert.equal(await page.isVisible('[data-match-new=sanity]'), true);
  await page.click('[data-match-new=note]');
  await page.selectOption('#eventType','witness');
  assert.equal(await page.locator('[name=eventValue] option[value="Moroï"]').count(), 0);
  assert.equal(await page.locator('[name=eventValue] option[value=curse]').count(), 1);
  await page.click('#matchCancel');
  await page.selectOption('#meds','25 %',{force:true});
  await page.click(witness+' [data-match-action=edit]');
  assert.equal(await page.inputValue('[name=eventValue]'),'Moroï');
  console.log('Monitor and medication OK');
}

async function openPage(browser, locale) {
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
  return {page, errors};
}

async function run(browser, locale) {
  const {page, errors} = await openPage(browser, locale);
  const identities = {};
  let relay, guestMode = false, packets = [], shared;
  const handshake = Promise.withResolvers();
  await page.routeWebSocket('**/api/room', socket => {
    socket.send(JSON.stringify({ kind: 'welcome', rulesVersion: '4.4', number: guestMode ? 2 : 1, code: 'K7MX42QW', token: 'a'.repeat(64) }));
    relay = packet => socket.send(JSON.stringify(packet));
    const presence = () => socket.send(JSON.stringify({ kind: 'presence', online: [1,2], away: [3], identities }));
    presence();
    socket.onMessage(msg => {
      if (msg === 'ping') return socket.send('pong');
      const packet = JSON.parse(msg);
      const {kind, name, player} = packet;
      packets.push(packet);
      if (kind === 'state') {
        handshake.resolve(packet.round);
        if (packet.state) shared=packet.state;
        relay({kind:'receipt'});
      }
      if (kind === 'hello') relay({kind:'state',state:shared,round:1,time:Date.now(),sent:packet.sent});
      if (kind === 'edit') {
        shared.proof.e = packets.filter(p => p.kind==='edit').length === 1 ? -1 : 1;
        relay({kind:'state',state:shared,round:1,ack:packet.serial,conflict:shared.proof.e===-1});
      }
      if (kind === 'identity') {
        identities[1] = {name, player};
        presence();
      }
    });
  });
  await page.goto('http://localhost/');
  await page.waitForSelector('#list [data-dismiss]');
  assert.equal(await page.locator('html').getAttribute('lang'), locale.slice(0,2));
  const screen = name => check(page, locale + '-' + name);
  await screen('home');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('skipTo')),true);
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.activeElement.id==='entryPanel');
  await page.click('[data-k=e][data-v="1"]');
  await page.waitForFunction(() => document.querySelectorAll('#list [data-dismiss]').length === 13);
  assert.ok(await page.locator('#list .proof-chip.yes').count());
  await page.click('[data-k=e][data-v="1"]');
  await page.click('[data-panel=traits]');
  await screen('traits');
  await page.selectOption('#scope','all');
  const expert = page.locator('#obs .traitRow:not([hidden]) .expert');
  assert.ok(await expert.count());
  await page.check('#hideList');
  assert.equal(await expert.count(),0);
  await screen('simple');
  await page.click('#learnHeader');
  assert.ok(await page.isChecked('#hideWiki'));
  assert.equal(await page.locator('#learn .expert').count(),0);
  await page.uncheck('#hideWiki');
  await page.waitForSelector('#learn .expert');
  await page.locator('#learn [data-lesson]').first().click();
  await page.waitForSelector('#learn .whero');
  await screen('lesson');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#learn',{state:'hidden'});
  assert.equal(await page.isChecked('#hideList'),false);
  assert.ok(await expert.count());
  await page.selectOption('#scope','');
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
    if (id === 'openProfiles') {
      for (const section of ['p0','p1','p2','saved']) {
        await page.click('[data-screen='+section+']');
        await screen(section);
      }
      await page.click('#rewardBtn');
      await screen('reward');
      await page.click('[data-screen=base]');
      const start = await page.inputValue('#language');
      for (const lang of [start === 'fr' ? 'en':'fr',start]) {
        await page.selectOption('#language',lang);
        await page.waitForSelector('html[lang='+lang+']');
        assert.equal(await page.inputValue('#mode'),'Professionnel');
      }
    }
    if (audit && (id === 'learnHeader' || id === 'openWiki'))
      await directory(page,id === 'learnHeader' ? 'learn' : 'wiki');
    if (id === 'openWiki') {
      await page.click('[data-entity=Goryo]');
      await page.click('#wikiChecks summary');
      await page.waitForSelector('#wikiChecks[open]');
      await screen('wikiChecks');
      await page.click('#wikiCompare summary');
      await page.selectOption('#versus','Le Mimic');
      await page.locator('#comparison').scrollIntoViewIfNeeded();
      await screen('comparison');
    }
    if (id === 'peerOpen') {
      await page.click('#peerJoin');
      await screen('peerJoin');
      await page.click('#peerCancel');
      await page.click('#peerInvite');
      await page.waitForSelector('#peerMembers [data-state=reconnecting]');
      assert.equal(await page.locator('#peerMembers li').count(), 4);
      await page.fill('#peerName', 'Artemis');
      await page.selectOption('#peerPlayer', '2');
      await page.click('#peerIdentify');
      await page.waitForSelector('#peerMembers li:has-text("Artemis")');
      await screen('presence');
      await page.evaluate(() => window.dispatchEvent(new Event('offline')));
      await page.waitForSelector('#peerBadge[data-pending]');
      await page.waitForSelector('#peerBadge:not([data-pending])');
      await page.waitForSelector('#peerMembers [data-state=connected]');
      assert.equal(await page.inputValue('#peerPlayer'), '2');
    }
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog[open]', { state: 'hidden' });
  }
  await page.click('#matchJump');
  await page.click('#reviewOpen');
  await page.click('#reviewEdits');
  await page.selectOption('#reviewRevision','1');
  assert.equal(await page.innerText('#reviewCount'),'13');
  await page.click('#reviewNext');
  assert.equal(await page.innerText('#reviewCount'),'30');
  await page.click('#reviewClose');
  await page.click('#playersOpen');
  for (let i=1; i<=4; i++) {
    if (i>1) await page.click('#playerAdd');
    await page.fill('#name-'+i, 'Camille-Dominique '+i);
    await page.fill('#sanity-'+i, String(i*20));
  }
  await page.selectOption('#playerTarget', {index:2});
  await page.check('#confirmTarget');
  await screen('players');
  await page.click('#playersSave');
  await page.waitForSelector('.playerCard[data-player="2"] .presence:has-text("Artemis")');
  assert.match(await page.innerText('.playerHeading'), /50/);
  assert.equal(await page.locator('.playerCard').count(), 4);
  await screen('cards');
  const facts = () => page.evaluate(() => JSON.parse(localStorage.getItem('phasmo.fr.match.v1')).events.filter(e => e.fact));
  assert.equal((await facts()).filter(e => e.author === 2).length, 10);
  await page.click('.playerCard[data-player="2"]');
  await page.selectOption('#status-2', 'dead');
  await page.click('#playersSave');
  assert.equal((await facts()).at(-1).fact.status, 'dead');
  assert.equal(await page.locator('.playerCard[data-player="2"] .presence').count(), 1);
  await page.click('[data-match-new=note]');
  assert.equal(await page.inputValue('#eventAuthor'), '2');
  await page.selectOption('#eventType','witness');
  await page.selectOption('[name=eventValue]','shape');
  await page.fill('[name=occurrence]','7');
  await page.fill('#eventNote','A'.repeat(240));
  await screen('event');
  await page.fill('#eventNote',locale === 'fr-FR' ? 'Près du garage' : 'Near the garage');
  await page.click('#matchSave');
  await page.selectOption('#matchCategory','witness');
  await page.selectOption('#matchAuthor','1');
  await page.waitForSelector('#matchEmpty');
  await page.selectOption('#matchAuthor','2');
  await page.waitForSelector('[data-fact=witness]');
  assert.equal(await page.locator('.matchItem').count(),1);
  await screen('history');
  const edit = '[data-fact=witness] [data-match-action=edit]';
  await page.click(edit);
  assert.equal(await page.inputValue('[name=eventValue]'),'shape');
  await page.fill('#eventNote','Local');
  const before = (await facts()).at(-1);
  relay({kind:'hello',number:2,from:'guest',sent:Date.now()});
  const round = await Promise.race([handshake.promise, page.waitForTimeout(4000)]);
  assert.ok(Number.isInteger(round));
  relay({kind:'edit',from:'guest',round,serial:1,changes:[
    ['journal',String(before.id),before,{...before,note:'Remote'}],
  ]});
  await page.waitForSelector('.matchItem:has-text("Remote")');
  await page.click('#matchSave');
  await page.waitForSelector('#matchFormError');
  assert.equal((await facts()).at(-1).note,'Remote');
  await page.waitForSelector('#matchOverride');
  await page.click('#matchOverride');
  await page.waitForSelector('.matchItem:has-text("Local")');
  await page.click(edit);
  await page.fill('#eventNote','Correction');
  await page.click('#matchSave');
  await page.waitForSelector('.matchItem:has-text("Correction")');
  assert.equal((await facts()).at(-1).id,before.id);
  page.once('dialog',dialog=>dialog.accept());
  await page.click('[data-fact=witness] [data-match-action=delete]');
  await page.waitForSelector('#matchEmpty');
  await page.click('[data-match-new=note]');
  assert.equal(await page.locator('#eventType option:is([value=scene],[value=map])').count(),0);
  await page.selectOption('#eventType','manifestation');
  await page.fill('#matchAt','00:30');
  await page.fill('[name=eventValue]','00:20');
  await page.click('#matchSave');
  await page.waitForSelector('#matchFormError');
  await page.fill('[name=eventValue]','00:45');
  await page.click('#matchSave');
  await page.waitForSelector('[data-fact=manifestation]');
  assert.equal((await facts()).at(-1).fact.until,45);
  await page.click('[data-match-new=note]');
  await page.fill('#eventNote','Test solo');
  await page.click('#matchSave');
  await page.waitForSelector('.matchItem:has-text("Test solo")');
  await page.click('[data-match-new=map]');
  assert.equal(await page.locator('#eventType').count(),0);
  assert.equal(await page.locator('[name=eventValue] optgroup option').count(),17);
  await page.selectOption('[name=eventValue]','hope');
  await screen('map');
  await page.click('#matchSave');
  await page.waitForSelector('#mapLimits:has-text("8 m")');
  await page.click('[data-match-new=scene]');
  assert.equal(await page.locator('#eventType').count(),0);
  await page.click('#sceneRooms');
  await page.selectOption('#roomName','custom');
  await page.fill('#customRoom','Hall 2');
  await page.click('#roomForm button');
  await page.fill('#roomTemp','4.5');
  await page.press('#roomTemp','Enter');
  await page.waitForSelector('#roomTemps [data-reading]');
  await screen('roomDetail');
  await page.click('#roomsClose');
  await page.selectOption('[name=ghostRoom]','1');
  await page.selectOption('[name=power]','yes');
  await page.fill('[name=device]','8');
  for (const id of [1,3,4]) {
    await page.check('[name=include'+id+']');
    await page.fill('[name=distance'+id+']',String(id-1));
  }
  await page.selectOption('[name=room1]','1');
  await page.selectOption('[name=moving1]','no');
  await page.fill('[name=path1]','5');
  await page.selectOption('[name=target]','1');
  await page.check('[name=complete]');
  await screen('scene');
  await page.click('#matchSave');
  await page.waitForSelector('[data-fact=scene]:has-text("Hall 2")');
  const snapshot = (await facts()).find(e=>e.fact.type==='scene');
  assert.equal(snapshot.author,2);
  assert.equal(snapshot.fact.players[0].distance,0);
  assert.equal(snapshot.fact.players[0].moving,false);
  assert.equal(snapshot.fact.players.length,3);
  assert.match(await page.locator('.sceneSummary').last().innerText(),/0 m/);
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
  await page.click('#matchSave');
  await page.click('[data-match-action=scene]');
  assert.equal(await page.inputValue('[name=path1]'),'5');
  await page.check('[name=noDevice]');
  await page.click('#matchSave');
  const edited = (await facts()).filter(e=>e.fact.type==='scene');
  assert.equal(edited.length,1);
  assert.equal(edited[0].id,snapshot.id);
  assert.equal(edited[0].fact.device,null);
  // A second participant records the same instant, then retracts their scene.
  const second = {...snapshot,id:snapshot.id+1,author:3};
  const changeScene = (serial,from,to) => relay({kind:'edit',from:'guest',round,serial,
    changes:[['journal',String(second.id),from,to]]});
  changeScene(2,null,second);
  await page.waitForSelector('.sceneSummary strong');
  await page.click('[data-match-action=scene]');
  assert.equal(await page.inputValue('#matchCategory'),'scene');
  assert.equal(await page.locator('[data-fact=scene]').count(),2);
  changeScene(3,second,null);
  await page.waitForSelector('.sceneSummary strong',{state:'detached'});
  assert.equal(await page.locator('[data-fact=scene]').count(),1);
  await page.emulateMedia({forcedColors:'none'});
  await page.click('#entityStates summary');
  await page.waitForSelector('[data-state-action=door]');
  assert.equal(await page.locator('[data-entity-state]').count(),7);
  await page.click('[data-state-action=door]');
  assert.equal(await page.inputValue('input[type=hidden][name=eventType]'),'door');
  await page.click('#matchSave');
  await page.waitForSelector('[data-entity-state=Obambo] time');
  const countdown = '[data-entity-state=Obambo] time';
  assert.equal(await page.innerText(countdown),'01:00');
  const age = {...snapshot,id:snapshot.id+2,author:3,fact:{type:'age',level:4}};
  const updateAge = (serial,from,to) => relay({kind:'edit',from:'guest',round,serial,
    changes:[['journal',String(age.id),from,to]]});
  updateAge(4,null,age);
  await page.waitForSelector('[data-entity-state="Thayé"] strong:has-text("4")');
  await page.selectOption('#entityMoment',{index:1});
  await page.waitForSelector('[data-state-action=age]',{state:'detached'});
  assert.equal(await page.innerText('.stateToolbar time'),'00:30');
  const corrected = {...age,fact:{type:'age',level:6}};
  updateAge(5,age,corrected);
  await page.waitForSelector('[data-entity-state="Thayé"] strong:has-text("6")');
  await page.selectOption('#entityMoment',{index:0});
  await page.waitForSelector('[data-state-action=age]');
  await screen('states');
  await page.click('#reviewOpen');
  await page.click('#reviewBack');
  await page.waitForSelector('#reviewCursor');
  await page.focus('#reviewCursor');
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.innerText('.reviewNav time'),'00:01');
  await page.keyboard.press('Home');
  assert.equal(await page.innerText('.reviewNav time'),'00:00');
  await screen('replay');
  await page.click('#reviewEdits');
  await page.click('#reviewStates summary');
  await page.waitForSelector('#reviewStates [data-entity-state="Thayé"] strong:has-text("6")');
  await page.click('#reviewBack');
  await page.waitForSelector('#reviewStates [data-entity-state="Thayé"] strong:has-text("4")');
  await screen('contributions');
  const sent = packets.length;
  updateAge(6,corrected,{...age,fact:{type:'age',level:7}});
  await page.waitForSelector('#entityStates [data-entity-state="Thayé"] strong:has-text("7")');
  assert.equal(packets.length,sent+1);
  assert.equal(packets.at(-1).ack,6);
  assert.match(await page.innerText('#reviewStates [data-entity-state="Thayé"] strong'),/4/);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#reviewDialog',{state:'detached'});
  await page.click('#matchToggle');
  await page.waitForFunction(selector => document.querySelector(selector)?.textContent !== '01:00',countdown);
  await page.click('#matchToggle');
  const paused = await page.innerText(countdown);
  await page.waitForTimeout(1100);
  assert.equal(await page.innerText(countdown),paused);
  await page.reload();
  await page.waitForSelector('.playerCard[data-player="2"] .text-denied');
  assert.equal(await page.locator('.playerCard .presence').count(), 0);
  await page.click('#matchJump');
  await page.waitForSelector('.matchItem:has-text("Test solo")');
  assert.equal(await page.locator('[data-fact=witness]').count(),0);
  await page.waitForSelector('[data-fact=scene]:has-text("Hall 2")');
  await page.click('[data-fact=scene] [data-match-action=edit]');
  assert.equal(await page.inputValue('[name=target]'),'1');
  assert.equal(await page.inputValue('[name=ghostRoom]'),'1');
  assert.equal(await page.isChecked('[name=noDevice]'),true);
  guestMode = true;
  packets = [];
  await page.click('#matchCancel');
  await page.click('#peerOpen');
  await page.click('#peerJoin');
  await page.fill('#peerInput','K7MX42QW');
  await page.click('#peerSubmit');
  await page.waitForSelector('#peerLeave');
  await page.click('#peerClose');
  await page.click('[data-k=e][data-v="1"]');
  await page.waitForSelector('#peerBadge[data-error]');
  await page.click('#peerOpen');
  await page.waitForSelector('.reviewConflict');
  await screen('conflict');
  await page.click('[data-retry=true]');
  await page.waitForSelector('.reviewConflict',{state:'detached'});
  await page.waitForFunction(() => !document.querySelector('#peerBadge').hasAttribute('data-error'));
  assert.deepEqual(packets.filter(p=>p.kind==='edit').at(-1).changes,[['proof','e',-1,1]]);
  await page.click('#peerLeave');
  await page.click('#peerClose');
  await page.click('#openProfiles');
  const profileName = 'Équipe / Nuit';
  await page.fill('#nickname', profileName);
  await page.click('#save');
  await page.click('[data-screen=saved]');
  await page.waitForSelector('.savedRow');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#backup')]);
  assert.equal(download.suggestedFilename(), 'Phasmophobia-Équipe - Nuit.json');
  const backup = JSON.parse(await Deno.readTextFile(await download.path()));
  assert.equal(backup.last, profileName);
  assert.equal(backup.profiles.at(-1).name, profileName);
  await screen('savedProfile');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#profiles',{state:'hidden'});
  assert.equal(await page.evaluate(()=>document.activeElement.id),'openProfiles');
  assert.deepEqual(errors, []);
  await page.close();
  console.log(locale, sizes.length, 'viewports OK');
}

(async () => {
  const browser = await chromium.launch();
  try {
    const {page, errors} = await openPage(browser, 'fr-FR');
    await checkMonitor(page);
    assert.deepEqual(errors, []);
    await page.close();
    for (const locale of ['fr-FR','en-US']) await run(browser, locale);
    assert.equal(violations.size,0,'Accessibility findings');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); Deno.exitCode = 1; });
