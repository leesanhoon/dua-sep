// Bot chơi thử trong node: node tools/bot.js <map> <n> [skill]
// skill 0 = bot vụng (lái theo đường, không phanh vào cua), 1 = bot giỏi (biết đường, phanh, né xe)
require('../game/config.js');
var DS = require('../game/logic.js');

function bot(sim, skill, mem) {
  var p = sim.p, w = sim.w, R = w.road, M = w.M, lane = M.W / 4;
  var inp = { L: false, R: false, B: false };
  var look = 60 + p.v * 0.35;
  // chọn làn
  if (mem.lane === undefined) mem.lane = lane;
  var V = w.vehicles, block = null, blockOther = false, oncomingNear = false;
  if (skill > 0) {
    for (var i = 0; i < V.length; i++) {
      var v = V[i]; if (v.gone) continue;
      var dy = v.y - p.y; if (dy < -40 || dy > 520) continue;
      var vlo = (v.x - R.cxAt(v.y)) * Math.cos(R.thAt(v.y));
      var closing = v.dir < 0 ? p.v + v.cur : p.v - v.cur;
      var tt = (dy - v.len / 2) / Math.max(closing, 1);
      if (tt > 1.7) continue;
      if (Math.abs(vlo - mem.lane) < v.wid / 2 + 18) block = block || v;
      if (Math.abs(vlo - (-mem.lane)) < v.wid / 2 + 18 || v.dir < 0) { if (v.dir < 0 && tt < 1.9) oncomingNear = true; if (Math.abs(vlo + mem.lane) < v.wid / 2 + 18) blockOther = true; }
    }
    if (M.twoWay) {
      if (block && block.dir > 0 && !oncomingNear && mem.lane > 0) mem.lane = -lane;
      else if (mem.lane < 0 && (oncomingNear || !block)) mem.lane = lane;
    } else {
      if (block && !blockOther) mem.lane = -mem.lane;
      if (Math.abs(mem.lane) !== 55) mem.lane = 55;
    }
    // đá
    for (var r = 0; r < w.rocks.length; r++) {
      var rk = w.rocks[r], d2 = rk.y - p.y;
      if (d2 > -20 && d2 < 260 && Math.abs(rk.lo - mem.lane) < 40) { mem.lane = -sgn(rk.lo) * 12; }
    }
  }
  var yl = p.y + look;
  var tx = R.cxAt(yl) + mem.lane / Math.cos(R.thAt(yl));
  var want = Math.atan2(tx - p.x, look);
  if (skill > 0) want += 0.5 * p.lean + 0.12 * p.leanV;
  var e = want - p.phi;
  if (e > 0.04) inp.R = true; else if (e < -0.04) inp.L = true;
  if (skill > 0) {
    var curv = 0;
    for (var k = 1; k <= 6; k++) curv = Math.max(curv, Math.abs(R.thAt(p.y + k * 60) - R.thAt(p.y + (k - 1) * 60)) / 60);
    var vsafe = curv > 0 ? Math.min(M.vmax, 1.1 / (curv * 160) * 100 + 90) : M.vmax;
    if (p.v > vsafe || Math.abs(p.lean) > 0.55) inp.B = true;
    if (block && (block.dir < 0 || mem.lane > 0) && M.twoWay && (block.y - p.y) < 220 && oncomingNear) inp.B = true;
    if (block && !M.twoWay && blockOther && (block.y - p.y) < 150) inp.B = true;
  }
  return inp;
}
function sgn(v) { return v < 0 ? -1 : 1; }

function run(map, seed, skill) {
  var s = new DS.Sim(map, seed), mem = {}, dt = 1 / 60;
  for (var i = 0; i < 60 * 200 && s.status === 'play'; i++) s.step(dt, bot(s, skill, mem));
  return { st: s.status, why: s.reason, y: Math.round(s.p.y / s.w.len * 100), t: s.timeLeft.toFixed(1), lean: s.maxLean.toFixed(2), de: s.deadEnds, kind: s.crashWith && s.crashWith.kind };
}
if (require.main === module) {
  var map = process.argv[2] || 'deo', n = +process.argv[3] || 20, skill = +(process.argv[4] || 1);
  var wins = 0, why = {}, prog = 0;
  for (var sd = 1; sd <= n; sd++) {
    var r = run(map, sd, skill);
    if (r.st === 'win') wins++; else why[r.why + (r.kind ? ':' + r.kind : '')] = (why[r.why + (r.kind ? ':' + r.kind : '')] || 0) + 1;
    prog += r.y;
    if (process.env.V) console.log(sd, JSON.stringify(r));
  }
  console.log(map, 'skill', skill, 'win', wins + '/' + n, 'avg progress', (prog / n).toFixed(0) + '%', JSON.stringify(why));
}
module.exports = { bot: bot, run: run };
