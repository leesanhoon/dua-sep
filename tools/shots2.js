const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], executablePath: process.env.CHS });
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5 });
  const out = process.argv[3];
  await pg.goto(process.argv[2] + '/?manual=1&scene=play&map=tet&seed=3', { timeout: 90000 }); await pg.evaluate(() => Promise.all([document.fonts.ready, game.ready]));
  await pg.evaluate(() => { const s = game.state, J = s.w.junctions[2]; s.p.y = J.y - 760; s.p.x = s.w.road.cxAt(s.p.y) + 40; s.p.v = 200; game.step(30, true); });
  await pg.screenshot({ path: out + '/junction.png' });
  await pg.evaluate(() => { const s = game.state, J = s.w.junctions[2]; for (let i = 0; i < 40; i++) { game.hold(J.side < 0 ? 'ArrowLeft' : 'ArrowRight', true); game.step(1, false); } game.hold('ArrowLeft', false); game.hold('ArrowRight', false); game.step(25, true); });
  await pg.screenshot({ path: out + '/junction2.png' });
  await pg.goto(process.argv[2] + '/?manual=1&scene=play&map=deo&seed=4', { timeout: 90000 }); await pg.evaluate(() => Promise.all([document.fonts.ready, game.ready]));
  await pg.evaluate(() => { const s = game.state; s.p.y = 3000; s.p.x = s.w.road.cxAt(3000) + 40; s.p.v = 250; game.step(20, true); s.p.lean = 0.75; s.p.leanV = 0; game.step(1, true); });
  await pg.screenshot({ path: out + '/lean.png' });
  await pg.evaluate(() => { const s = game.state; s.p.lean = 0.99; s.p.leanV = 4; game.step(30, true); });
  await pg.screenshot({ path: out + '/fall.png' });
  await b.close();
})();
