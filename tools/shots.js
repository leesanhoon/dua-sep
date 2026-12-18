// node tools/shots.js <baseUrl> <outDir>  — chụp các cảnh + chạy bot planbot trong trình duyệt
const path = require('path');
const { chromium } = require(process.env.PW || 'playwright-core');
(async () => {
  const base = process.argv[2], out = process.argv[3];
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], executablePath: process.env.CHS });
  const errs = [];
  async function page(w, h) {
    const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5 });
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    return pg;
  }
  const pg = await page(390, 844);
  await pg.goto(base + '/?manual=1', { timeout: 90000 }); await pg.evaluate(() => Promise.all([document.fonts.ready, game.ready]));
  await pg.evaluate(() => game.step(30, true)); await pg.screenshot({ path: out + '/title.png' });
  for (const m of ['deo', 'tet']) {
    await pg.goto(base + '/?manual=1&scene=brief&map=' + m + '&seed=3', { timeout: 90000 }); await pg.evaluate(() => Promise.all([document.fonts.ready, game.ready]));
    await pg.evaluate(() => game.step(1, true)); await pg.screenshot({ path: out + '/brief-' + m + '.png' });
    await pg.goto(base + '/?manual=1&scene=play&map=' + m + '&seed=3', { timeout: 90000 }); await pg.evaluate(() => Promise.all([document.fonts.ready, game.ready]));
    // lái tay đơn giản rồi chụp giữa đường
    const r = await pg.evaluate((m) => {
      const s = game.state, R = s.w.road; let shot = 0;
      for (let i = 0; i < 60 * 9 && game.scene === 'play'; i++) {
        const want = Math.atan2(R.cxAt(s.p.y + 120) + s.w.W / 4 - s.p.x, 120);
        game.hold('ArrowRight', want - s.p.phi > 0.04); game.hold('ArrowLeft', want - s.p.phi < -0.04);
        game.hold('ArrowDown', s.p.v > 200);
        game.step(1, false);
      }
      game.step(1, true);
      return { scene: game.scene, y: s.p.y | 0, reason: s.reason };
    }, m);
    console.log(m, JSON.stringify(r));
    await pg.screenshot({ path: out + '/play-' + m + '.png' });
    // ép thua (sếp văng) để chụp màn kết
    await pg.evaluate(() => { const s = game.state; if (s.status === 'play') { s.p.lean = 0.99; s.p.leanV = 3; } game.step(80, true); });
    await pg.screenshot({ path: out + '/over-' + m + '.png' });
  }
  // thắng: dịch tới đích
  await pg.goto(base + '/?manual=1&scene=play&map=tet&seed=3', { timeout: 90000 });
  await pg.evaluate(() => { const s = game.state; s.p.y = s.w.len - 30; s.p.x = s.w.road.cxAt(s.p.y); s.jIdx = 7; s.w.vehicles = []; game.step(90, true); });
  await pg.screenshot({ path: out + '/win-tet.png' });
  // desktop
  const pd = await page(1920, 1080);
  await pd.goto(base + '/?manual=1&scene=play&map=deo&seed=5'); await pd.evaluate(() => Promise.all([document.fonts.ready, game.ready]));
  await pd.evaluate(() => game.step(120, true)); await pd.screenshot({ path: out + '/desktop.png' });
  // phông
  const fonts = await pd.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.weight + ':' + f.unicodeRange.slice(0, 12)));
  console.log('fonts', fonts.join(' | '));
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
