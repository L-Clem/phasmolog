// Run after the production build. Chromium speaks WebSocket to the actual
// Worker and SQLite-backed Room in an ephemeral local workerd runtime.
import * as miniflare from 'miniflare';
import { transformWithEsbuild } from 'vite';
const { Miniflare, convertV4MiniflareOptions = opts => opts } = miniflare;
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { resolve, sep } from 'node:path';
const root = resolve('dist');

async function run() {
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules:[{type:'ESModule',path:'test/entry.mjs',contents:`
      import worker from '../worker/index.ts';
      export { Room } from '../worker/index.ts';
      export default { fetch(request,env) {
        if (new URL(request.url).pathname === '/') return new Response(${JSON.stringify(Deno.readTextFileSync('dist/index.html'))},
          {headers:{'Content-Type':'text/html;charset=utf-8'}});
        return worker.fetch(request,env);
      }};
    `},...await Promise.all(['worker/index.ts','worker/room.ts','src/domain/identity.ts','src/sync/wire.ts']
      .map(async path => ({
        type: 'ESModule', path,
        contents: (await transformWithEsbuild(await Deno.readTextFile(path), path)).code,
      }))) ],
    compatibilityDate:'2026-10-01', host:'127.0.0.1', port:0,
    durableObjects:{ROOMS:{className:'Room',useSQLite:true}},
    ratelimits:{JOINS:{namespace_id:'1001',simple:{limit:20,period:60}}},
  }));
  let browser;
  try {
    const url = await mf.ready;
    browser = await chromium.launch();
    const errors = [];
    const peers = [];
    const cards = (p,n) => p.waitForFunction(count =>
      document.querySelectorAll('#list [data-dismiss]').length === count,n);
    let code;
    for (const [i,width] of [1280,390,768,320].entries()) {
      const p = await browser.newPage({locale:i%2 ? 'en-US':'fr-FR',viewport:{width,height:800},reducedMotion:'reduce'});
      peers.push(p);
      p.on('console',msg=>{ if(msg.type()==='error') console.error(msg.text()); });
      p.on('websocket',socket=>socket.on('socketerror',err=>console.error(err)));
      p.on('pageerror',err => errors.push(err.message));
      p.setDefaultTimeout(7500);
      await p.route('**/assets/*',route => {
        const u = new URL(route.request().url());
        const path = resolve(root,u.pathname.slice(1) || 'index.html');
        return u.origin === url.origin && path.startsWith(root+sep) ? route.fulfill({path}) : route.abort();
      });
      await p.goto(url.href);
      await cards(p,30);
      await p.click('#peerOpen');
      if (!i) {
        await p.click('#peerInvite');
        await p.waitForSelector('#peerCopy');
        code = await p.inputValue('#peerCode');
        assert.equal(code.length,8);
      } else {
        await p.click('#peerJoin');
        await p.fill('#peerInput',code);
        await p.click('#peerSubmit');
      }
      await p.waitForSelector('#peerLeave');
      await p.fill('#peerName','Test '+(i+1));
      await p.selectOption('#peerPlayer',String(i+1));
      await p.click('#peerIdentify');
      await p.waitForSelector('#peerMembers li:has-text("Test '+(i+1)+'")');
      await p.click('#peerClose');
    }
    const [host,reader,writer,other] = peers;
    await reader.click('#matchJump');
    await reader.click('#reviewOpen');
    await writer.click('[data-k=e][data-v="1"]');
    await Promise.all(peers.map(p => cards(p,13)));
    assert.equal(await reader.innerText('#reviewCount'),'30');
    await reader.click('#reviewClose');
    await reader.waitForSelector('#reviewDialog',{state:'detached'});
    await reader.click('#reviewOpen');
    await reader.click('#reviewEdits');
    assert.match(await reader.innerText('.reviewRecord'),/Test 3/);
    await reader.click('#reviewClose');
    await other.evaluate(() => window.dispatchEvent(new Event('offline')));
    await other.waitForSelector('#peerBadge[data-pending]');
    await writer.click('[data-k=e][data-v="1"]');
    await other.waitForSelector('#peerBadge:not([data-pending])');
    await Promise.all(peers.map(p => cards(p,30)));
    // The guest edits the same proof while offline. Retrying must use the
    // newly acknowledged host value, never the obsolete pre-disconnect base.
    await other.context().setOffline(true);
    await other.waitForSelector('#peerBadge[data-pending]');
    await other.click('[data-k=e][data-v="-1"]');
    await writer.click('[data-k=e][data-v="1"]');
    await cards(host,13);
    await other.context().setOffline(false);
    await other.waitForSelector('#peerBadge[data-error]');
    await other.click('#peerOpen');
    await other.click('[data-retry=true]');
    await other.click('#peerClose');
    await Promise.all(peers.map(p => cards(p,17)));
    await writer.click('[data-k=e][data-v="-1"]');
    await Promise.all(peers.map(p => cards(p,30)));
    await Promise.all([writer.click('[data-k=e][data-v="1"]'), other.click('[data-k=u][data-v="1"]')]);
    await Promise.all(peers.map(p => p.waitForFunction(() =>
      document.querySelectorAll('#ev [aria-pressed=true][data-v="1"]').length === 2)));
    host.once('dialog',d=>d.accept());
    await host.click('#reset');
    await Promise.all(peers.map(p => cards(p,30)));
    await host.click('#peerOpen');
    await host.click('#peerLeave');
    await Promise.all(peers.slice(1).map(p=>p.waitForFunction(() => !document.querySelector('#reset').disabled)));
    assert.deepEqual(errors,[]);
    console.log('4 clients · Worker WebSocket · identity, replay, recovery, concurrent edits, reset and leave OK');
  } finally {
    await browser?.close();
    await mf.dispose();
  }
}
run().catch(e=>{console.error(e);Deno.exitCode=1;});
