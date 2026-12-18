// Bot lập kế hoạch (thử trước nhiều lối lái trên bản sao) — chứng minh map qua được.
// node tools/planbot.js <map> <n>
require('../game/config.js');
var DS = require('../game/logic.js');
var B = require('./bot.js');

var ACTS = [];
['N', 'L', 'R'].forEach(function (s) { [false, true].forEach(function (b) { ACTS.push({ L: s === 'L', R: s === 'R', B: b }); }); });
// thêm hướng "lái sang làn kia" cho bot gốc
function score(c, start) {
  if (c.status === 'lose') return -1e6 + c.t * 1000;
  if (c.status === 'win') return 1e7;
  return c.p.y - start - 600 * Math.max(0, Math.abs(c.p.lean) - 0.5) - 120 * Math.abs(c.p.lean);
}
function plan(sim, mem) {
  var best = null, bs = -Infinity, dt = 1 / 60;
  var lanes = sim.w.M.twoWay ? [sim.w.M.W / 4, -sim.w.M.W / 4, 0] : [55, -55, 0];
  for (var li = 0; li < lanes.length; li++) {
    for (var a = 0; a < ACTS.length; a++) {
      var c = sim.clone(), m2 = { lane: lanes[li] }, start = c.p.y;
      for (var i = 0; i < 18 && c.status === 'play'; i++) c.step(dt, ACTS[a]);
      for (i = 0; i < 90 && c.status === 'play'; i++) { var inp = B.bot(c, 1, m2); m2.lane = lanes[li]; c.step(dt, inp); }
      var sc = score(c, start) + (li === 0 ? 30 : 0);
      if (sc > bs) { bs = sc; best = ACTS[a]; }
    }
  }
  return best;
}
function run(map, seed) {
  var s = new DS.Sim(map, seed), dt = 1 / 60, cur = { L: 0, R: 0, B: 0 };
  for (var i = 0; i < 60 * 200 && s.status === 'play'; i++) {
    if (i % 6 === 0) cur = plan(s);
    s.step(dt, cur);
  }
  return { st: s.status, why: s.reason, y: Math.round(s.p.y / s.w.len * 100), t: s.timeLeft.toFixed(1), lean: s.maxLean.toFixed(2), kind: s.crashWith && s.crashWith.kind };
}
if (require.main === module) {
  var map = process.argv[2] || 'deo', n = +process.argv[3] || 10, wins = 0, why = {};
  for (var sd = 1; sd <= n; sd++) {
    var r = run(map, sd);
    if (r.st === 'win') wins++; else why[r.why] = (why[r.why] || 0) + 1;
    console.log(sd, JSON.stringify(r));
  }
  console.log(map, 'planbot win', wins + '/' + n, JSON.stringify(why));
}
module.exports = { run: run, plan: plan };
