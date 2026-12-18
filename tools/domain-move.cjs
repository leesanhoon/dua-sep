// node tools/domain-move.cjs  — kiểm chuyển duasep -> thuongtet trên link thật
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], executablePath: process.env.CHS });
  const ctx = await b.newContext(); const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.route('https://duasep.tanninh.id.vn/__seed', r => r.fulfill({ contentType: 'text/html', body: '<html></html>' }));
  await pg.goto('https://duasep.tanninh.id.vn/__seed');
  await pg.evaluate(() => localStorage.setItem('duasep', JSON.stringify({ stats: { deo: { plays: 9, wins: 1, best: 70.5, far: 1 } }, muted: false })));
  await pg.unroute('https://duasep.tanninh.id.vn/__seed');
  await pg.goto('https://duasep.tanninh.id.vn/?x=1', { timeout: 90000 }); await pg.waitForURL(/thuongtet/, { timeout: 30000 }); await pg.waitForTimeout(3000);
  const r1 = await pg.evaluate(() => ({ url: location.href, data: localStorage.getItem('duasep') }));
  console.log('with data:', r1.url, r1.data && JSON.parse(r1.data).stats.deo);
  const p2 = await (await b.newContext()).newPage();
  await p2.goto('https://duasep.tanninh.id.vn/og.png?y=2', { timeout: 60000 }); await p2.waitForURL(/thuongtet/, { timeout: 30000 });
  console.log('subpath:', p2.url());
  const p3 = await (await b.newContext()).newPage(); p3.on('pageerror', e => errs.push(e.message));
  await p3.goto('https://thuongtet.tanninh.id.vn/?manual=1&scene=play&map=tet', { timeout: 90000 });
  console.log('3d:', await p3.evaluate(() => { game.step(30, true); return { scene: game.scene, calls: GFX3.info().calls, title: document.title }; }));
  console.log('errors', errs);
  await b.close();
})();
