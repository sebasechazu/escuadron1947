
import fs from 'node:fs';
import path from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const URL_ = args.url, OUT = args.out, TAG = args.tag || 'x';
const DEV = "window.__dev={jump:(L)=>{lvl=L;base=0;lvScores=[];lives=3;pw=1;rolls=3;bombs=1;nextX=30000;pl={x:W/2,y:H-40,inv:2,roll:0,cool:0,dead:0,bank:0,sup:0};startLevel(L);st='play';banner=null},boss:()=>{pIdx=3;warn=0;en=[];eb=[];boss=makeBoss(LV[lvl].boss);boss.on=1;boss.y=boss.ty},win:()=>{if(!boss)boss=makeBoss(LV[lvl].boss);killBoss()},hurt:()=>{pl.inv=0;pl.roll=0;pl.sup=0;die()}};";

fs.mkdirSync(OUT, { recursive: true });
const logs = [];
const browser = await chromium.launch();
const hook = async (page) => {
  page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
  page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  page.on('requestfailed', r => logs.push('[reqfail] ' + r.url() + ' ' + ((r.failure() || {}).errorText || '')));
  await page.route('**/*', async route => {
    const req = route.request();
    if (req.resourceType() !== 'document') return route.continue();
    const res = await route.fetch();
    let body = await res.text();
    if (!body.includes('window.__dev')) body = body.replace('cv.focus();requestAnimationFrame(frame);', DEV + '\ncv.focus();requestAnimationFrame(frame);');
    await route.fulfill({ response: res, body, headers: { ...res.headers(), 'content-type': 'text/html; charset=utf-8' } });
  });
};
const shot = async (page, name) => { await page.screenshot({ path: path.join(OUT, TAG + '-' + name + '.png') }); };

const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await hook(page);
await page.goto(URL_, { waitUntil: 'load' });
await page.waitForTimeout(1600);
await shot(page, 'title');
await page.keyboard.press('Enter'); await page.waitForTimeout(500);
await shot(page, 'menu');
await page.keyboard.press('Enter'); await page.waitForTimeout(600);
await page.keyboard.down('KeyZ');
await page.waitForTimeout(4000);
await shot(page, 'gameplay');
await page.evaluate(() => window.__dev.boss());
await page.waitForTimeout(1400);
await shot(page, 'boss');
await page.evaluate(() => window.__dev.win());
await page.waitForTimeout(5200);
await shot(page, 'clear');
await page.keyboard.press('Enter');
await page.waitForTimeout(1800);
await page.keyboard.down('KeyZ');
await page.waitForTimeout(3000);
await shot(page, 'nivel2');
const lvl = await page.evaluate(() => 'ok');
await page.keyboard.up('KeyZ');

const mctx = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const mp = await mctx.newPage();
await hook(mp);
await mp.goto(URL_, { waitUntil: 'load' });
await mp.waitForTimeout(1400);
await mp.touchscreen.tap(187, 400);
await mp.waitForTimeout(600);
await mp.evaluate(() => window.__dev.jump(0));
await mp.waitForTimeout(2500);
await shot(mp, 'mobile');
const scroll = await mp.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight }));
logs.push('[info] mobile scroll ' + JSON.stringify(scroll));

fs.writeFileSync(path.join(OUT, TAG + '-consola.txt'), logs.join('\n'), 'utf8');
const bad = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
console.log('ERRORES_CONSOLA=' + bad.length + (bad.length ? '\n' + bad.join('\n') : ''));
await browser.close();
