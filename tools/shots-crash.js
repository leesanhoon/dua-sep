// Chụp chuỗi cảnh tông xe để kiểm hiệu ứng: node tools/shots-crash.js <base> <outdir>
const { chromium } = require(process.env.PW || 'playwright-core');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], executablePath: process.env.CHS });
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const out = process.argv[3];
  for (const m of ['deo', 'tet']) {
    await pg.goto(process.argv[2] + '/?manual=1&scene=play&map=' + m + '&seed=5', { timeout: 90000 });
    await pg.evaluate(() => Promise.all([document.fonts.ready, game.ready]));
    // chạy thẳng tới khi đâm vào xe/đá
    const r = await pg.evaluate(() => { const s = game.state; for (let i = 0; i < 4000 && game.scene === 'play'; i++) { game.hold('ArrowLeft', false); game.step(1, false); } return { scene: game.scene, reason: s.reason }; });
    console.log(m, JSON.stringify(r));
    const frames = [[2, 'a'], [20, 'b'], [45, 'c'], [80, 'd']];
    let done = 0;
    for (const [f, tag] of frames) { await pg.evaluate(n => { for (let i = 0; i < n; i++) game.step(1, true); }, f - done); done = f; await pg.screenshot({ path: `${out}/crash-${m}-${tag}.png`, timeout: 120000 }); }
  }
  console.log('errors', errs);
  await b.close();
})();
