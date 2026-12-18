// Đưa Sếp Đi Họp — game rules. DOM-free (chạy được trong node để bot test).
(function (root) {
  'use strict';
  var tune = root.tune;

  function rngFrom(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sgn(v) { return v < 0 ? -1 : 1; }

  // ---------- Road: centerline x(y), heading th(y) ----------
  var STEP = 4, Y0 = -900;
  function Road(len) {
    this.n = Math.ceil((len + 2400 - Y0) / STEP);
    this.th = new Float32Array(this.n);
    this.cx = new Float32Array(this.n);
  }
  Road.prototype.build = function (segs) {
    var i = 0, cur = 0, x = 0, self = this;
    function fill(n, from, to) {
      for (var k = 0; k < n && i < self.n; k++, i++) {
        var u = (k + 1) / n, s = u * u * (3 - 2 * u);
        var t = from + (to - from) * s;
        self.th[i] = t; self.cx[i] = x; x += Math.tan(t) * STEP;
      }
    }
    for (var s = 0; s < segs.length; s++) {
      fill(Math.max(1, Math.round(segs[s].len / STEP)), cur, segs[s].th);
      cur = segs[s].th;
    }
    while (i < this.n) fill(1, cur, cur);
  };
  Road.prototype.idx = function (y) {
    var f = (y - Y0) / STEP;
    if (f < 0) f = 0; if (f > this.n - 2) f = this.n - 2;
    return f;
  };
  Road.prototype.cxAt = function (y) {
    var f = this.idx(y), i = f | 0, u = f - i;
    return this.cx[i] + (this.cx[i + 1] - this.cx[i]) * u;
  };
  Road.prototype.thAt = function (y) {
    var f = this.idx(y), i = f | 0, u = f - i;
    return this.th[i] + (this.th[i + 1] - this.th[i]) * u;
  };

  // ---------- Vehicle kinds ----------
  var KINDS = {
    truck: { len: 78, wid: 32 },
    bus:   { len: 96, wid: 34 },
    car:   { len: 54, wid: 28 },
    moto:  { len: 34, wid: 16 },
    mai:   { len: 40, wid: 44 },   // xe máy chở cây mai
    dao:   { len: 40, wid: 44 }    // xe máy chở cành đào
  };

  var STREET_PAIRS = [
    ['Lê Lợi', 'Lê Lai'], ['Trần Phú', 'Trần Hưng Đạo'], ['Bà Triệu', 'Hai Bà Trưng'],
    ['Nguyễn Huệ', 'Nguyễn Trãi'], ['Hàm Nghi', 'Hàm Long'], ['Lý Thái Tổ', 'Lý Thường Kiệt'],
    ['Phan Bội Châu', 'Phan Chu Trinh'], ['Quang Trung', 'Trưng Trắc'], ['Lê Duẩn', 'Lê Thánh Tông'],
    ['Đinh Tiên Hoàng', 'Điện Biên Phủ'], ['Hoàng Diệu', 'Hoàng Văn Thụ'], ['Pasteur', 'Pháo Đài']
  ];

  var MAPS = {
    tap: {
      id: 'tap', name: 'Tập Lái – Sáng Thứ Hai', short: 'Tập lái', time: 55, len: 8200, W: 200,
      vmax: 290, twoWay: true, theme: 'deo',
      blurb: 'Đường quen đi làm. Cua nhẹ, ít xe. Làm quen cách lái và giữ sếp.'
    },
    deo: {
      id: 'deo', name: 'Siêu Khó – Đèo Địa Ngục', short: 'Đèo Địa Ngục', time: 74, len: 17400, W: 176,
      vmax: 330, twoWay: true, theme: 'deo',
      blurb: 'Vừa né xe, vừa ôm cua, vừa giữ sếp ngồi yên. Sếp văng khỏi xe thì cuộc họp kết thúc sớm.'
    },
    tet: {
      id: 'tet', name: 'Giải Cứu Thưởng Tết', short: 'Thưởng Tết', time: 90, len: 23300, W: 200,
      vmax: 315, twoWay: false, theme: 'tet',
      blurb: '90 giây, 7 ngã ba. Nhớ đúng tên đường để đưa sếp tới ngân hàng. Lạc một ngã là thưởng Tết đi lạc theo.'
    }
  };

  var DEAD = 400;   // chiều dài nhánh ngõ cụt sau ngã ba

  function buildWorld(id, seed) {
    var M = MAPS[id], rng = rngFrom(seed * 7919 + id.length * 104729);
    var w = {
      id: id, M: M, len: M.len, W: M.W, road: new Road(M.len), junctions: [], vehicles: [],
      pots: [], rocks: [], signs: [], seed: seed
    };
    var segs = [{ len: 900 + 900, th: 0 }], y = 900, sign = rng() < 0.5 ? -1 : 1, k;
    if (id === 'tap') {
      while (y < M.len + 2400) {
        var cl = 380 + rng() * 300, amp = 0.18 + rng() * 0.2;
        if (y > M.len - 700) { segs.push({ len: 3000, th: 0 }); break; }
        segs.push({ len: cl, th: sign * amp }); segs.push({ len: 200 + rng() * 300, th: sign * amp });
        segs.push({ len: cl, th: 0 }); segs.push({ len: 300 + rng() * 400, th: 0 });
        y += cl * 2 + 900; sign = -sign;
      }
    } else if (id === 'deo') {
      var cur = 0;
      while (y < M.len + 2400) {
        if (y > M.len - 900) { segs.push({ len: 420, th: 0 }); segs.push({ len: 3000, th: 0 }); break; }
        var ramp = clamp(y / 6000, 0.35, 1);
        var tgt = sign * (0.38 + rng() * 0.36 * ramp + 0.06 * ramp);
        if (rng() < 0.18 * ramp) tgt = sign * 0.86;            // cua tay áo
        var ln = (Math.abs(tgt - cur) * 230 + 120) * (1.25 - 0.3 * ramp) + rng() * 80;
        segs.push({ len: ln, th: tgt }); y += ln; cur = tgt;
        var hold = 60 + rng() * 240; segs.push({ len: hold, th: tgt }); y += hold;
        if (rng() < 0.25) { var st = 150 + rng() * 250; segs.push({ len: 260, th: 0 }); segs.push({ len: st, th: 0 }); y += 260 + st; cur = 0; }
        sign = rng() < 0.8 ? -sign : sign;
      }
    } else if (id === 'tet') {
      var pairs = STREET_PAIRS.slice();
      for (k = pairs.length - 1; k > 0; k--) { var r = (rng() * (k + 1)) | 0, tmp = pairs[k]; pairs[k] = pairs[r]; pairs[r] = tmp; }
      var prevY = 0; segs = [];
      for (var j = 0; j < 7; j++) {
        var yj = 1700 + j * 3150;
        var sd = rng() < 0.5 ? -1 : 1;
        var pr = pairs[j], good = rng() < 0.5 ? 0 : 1;
        segs.push({ len: yj - prevY + (j === 0 ? 900 : 0), th: 0 });
        segs.push({ len: 210, th: sd * 0.7 }); segs.push({ len: 110, th: sd * 0.7 }); segs.push({ len: 210, th: 0 });
        prevY = yj + 530;
        w.junctions.push({ y: yj, side: sd, name: pr[good], other: pr[1 - good], passed: false });
      }
      segs.push({ len: 4000, th: 0 });
    }
    w.road.build(segs);
    var R = w.road;
    for (k = 0; k < w.junctions.length; k++) w.junctions[k].baseX = R.cxAt(w.junctions[k].y);

    var vid = 0;
    function addV(kind, yy, lo, vs, extra) {
      var K = KINDS[kind], v = {
        id: vid++, kind: kind, y: yy, lo: lo, off: 0, vs: vs, base: Math.abs(vs), cur: Math.abs(vs),
        len: K.len, wid: K.wid, dir: vs < 0 ? -1 : 1, x: 0, th: 0, gone: false,
        weave: 0, ph: rng() * 6.28, hue: (rng() * 360) | 0, cutIn: false, honk: 0
      };
      if (extra) for (var e in extra) v[e] = extra[e];
      w.vehicles.push(v); return v;
    }
    var lane = M.W / 4;
    if (M.twoWay) {
      var dens = id === 'deo' ? 1 : 2.6;
      y = id === 'deo' ? 1100 : 1400;
      while (y < M.len + 1600) {
        var ramp2 = id === 'deo' ? clamp(y / 9000, 0.4, 1) : 0.5;
        var kr = rng(), kind = kr < 0.3 ? 'bus' : kr < 0.65 ? 'truck' : 'car';
        var cut = id === 'deo' && rng() < 0.2 * ramp2;
        addV(kind, y, -lane + (cut ? 20 : 0), -(165 + rng() * 85), { cutIn: cut });
        y += (380 + rng() * 980 * (1.2 - 0.5 * ramp2)) * dens;
        if (id === 'deo' && rng() < 0.22 * ramp2) { addV('car', y - 120, -lane, -(190 + rng() * 40)); }
      }
      y = id === 'deo' ? 1700 : 2200;
      while (y < M.len - 400) {
        addV(rng() < 0.6 ? 'truck' : 'car', y, lane, 112 + rng() * 40);
        y += (id === 'deo' ? 1250 + rng() * 1200 : 4200 + rng() * 2000);
      }
      // đá lở
      if (id === 'deo') {
        y = 2600;
        while (y < M.len - 500) {
          var sideR = rng() < 0.55 ? 1 : -1;
          w.rocks.push({ y: y, lo: sideR * (lane + (rng() * 14 - 4)), r: 14 + rng() * 6, rot: rng() * 6 });
          y += 1100 + rng() * 1500;
        }
      }
      y = 1200;
      while (y < M.len - 200) {
        w.pots.push({ y: y, lo: (rng() * 2 - 1) * (M.W / 2 - 18), r: 10 + rng() * 4, hit: false });
        y += (id === 'deo' ? 260 + rng() * 520 : 700 + rng() * 900);
      }
    } else {
      // phố Tết một chiều
      y = 520;
      while (y < M.len + 600) {
        var kr2 = rng(), kd = kr2 < 0.58 ? 'moto' : kr2 < 0.78 ? 'car' : kr2 < 0.9 ? 'mai' : 'dao';
        var sp = kd === 'moto' ? 140 + rng() * 85 : kd === 'car' ? 150 + rng() * 55 : 105 + rng() * 35;
        var lim = M.W / 2 - KINDS[kd].wid / 2 - 6;
        addV(kd, y, (rng() * 2 - 1) * lim, sp, { weave: kd === 'moto' ? 6 + rng() * 16 : 0, decoyBias: rng() });
        y += 82 + rng() * 185;
      }
      y = 900;
      while (y < M.len - 300) {
        w.pots.push({ y: y, lo: (rng() * 2 - 1) * (M.W / 2 - 18), r: 10 + rng() * 3, hit: false });
        y += 650 + rng() * 900;
      }
    }
    return w;
  }

  // ---------- Simulation ----------
  function Sim(mapId, seed) {
    this.seed = seed >>> 0;
    this.w = buildWorld(mapId, this.seed);
    this.rng = rngFrom(this.seed ^ 0x9e3779b9);
    var R = this.w.road, M = this.w.M;
    this.p = {
      x: R.cxAt(0) + (M.twoWay ? M.W / 4 : M.W / 4), y: 0, phi: 0, v: 60,
      lean: 0, leanV: 0, a: 0, steer: 0, wallT: 0
    };
    this.t = 0; this.timeLeft = M.time; this.status = 'play'; this.reason = '';
    this.events = []; this.jIdx = 0; this.deadEnds = 0; this.msg = null; this.maxLean = 0;
  }

  Sim.prototype.roadsAt = function (y) {
    // trả danh sách đường có mặt tại y: [{cx, th, decoy:j}]
    var R = this.w.road, out = [{ cx: R.cxAt(y), th: R.thAt(y), decoy: -1 }];
    var J = this.w.junctions;
    for (var j = 0; j < J.length; j++) {
      var jy = J[j].y;
      if (y >= jy && y <= jy + DEAD) {
        out.push({ cx: 2 * J[j].baseX - out[0].cx, th: -out[0].th, decoy: j });
      }
    }
    return out;
  };

  Sim.prototype.vehiclePos = function (v) {
    var R = this.w.road, cx = R.cxAt(v.y), th = R.thAt(v.y);
    var lo = v.lo + v.off + (v.weave ? Math.sin(this.t * 1.3 + v.ph) * v.weave : 0);
    if (v.inDecoy >= 0 && v.inDecoy !== undefined) {
      var J = this.w.junctions[v.inDecoy];
      cx = 2 * J.baseX - cx; th = -th;
    }
    v.x = cx + lo / Math.cos(th);
    v.th = th;
  };

  Sim.prototype.updateVehicles = function (dt) {
    var V = this.w.vehicles, p = this.p, R = this.w.road, J = this.w.junctions, rocks = this.w.rocks;
    // sắp theo y để xét xe phía trước
    V.sort(function (a, b) { return a.y - b.y; });
    for (var i = 0; i < V.length; i++) {
      var v = V[i]; if (v.gone) continue;
      var want = v.base;
      if (v.dir > 0) {
        for (var k = i + 1; k < V.length; k++) {
          var u = V[k], dy = u.y - v.y;
          if (dy > (v.len + u.len) / 2 + 70) break;
          if (u.gone || u.dir < 0 || (u.inDecoy | 0) !== (v.inDecoy | 0)) continue;
          if (Math.abs((u.lo + u.off) - (v.lo + v.off)) < (u.wid + v.wid) / 2 + 4) want = Math.min(want, u.cur * (dy < (v.len + u.len) / 2 + 20 ? 0.8 : 1));
        }
        // không húc người chơi từ phía sau
        var pdy = p.y - v.y;
        if (pdy > 0 && pdy < v.len / 2 + 80 && Math.abs(p.x - v.x) < v.wid / 2 + 22) want = Math.min(want, p.v * 0.9);
      }
      v.cur += clamp(want - v.cur, -260 * dt, 120 * dt);
      // tránh đá lở: lách vào giữa đường
      var offT = 0;
      for (var r = 0; r < rocks.length; r++) {
        var rk = rocks[r], ahead = (rk.y - v.y) * v.dir;
        if (ahead > -v.len && ahead < 190 && Math.abs(rk.lo - v.lo) < 34) { offT = -sgn(rk.lo) * 44; if (v.dir < 0) v.honk = 0.4; }
      }
      v.off += clamp(offT - v.off, -70 * dt, 70 * dt);
      var th = R.thAt(v.y);
      v.y += v.dir * v.cur * Math.cos(th) * dt;
      // phố Tết: một số xe rẽ vào ngõ
      if (J.length) {
        v.inDecoy = -1;
        for (var j = 0; j < J.length; j++) {
          if (v.y >= J[j].y && v.y <= J[j].y + DEAD && (((v.decoyBias * 997 + j * 0.37) % 1) < 0.42)) {
            v.inDecoy = j;
            if (v.y > J[j].y + DEAD - 40) v.gone = true;
          }
        }
      }
      if (v.honk > 0) v.honk -= dt;
      this.vehiclePos(v);
    }
  };

  function hitCircles(p, v) {
    // xe = chuỗi vòng tròn theo chiều dài, người chơi = 2 vòng
    var n = Math.max(1, Math.ceil(v.len / v.wid)), rv = v.wid / 2;
    var hx = Math.sin(v.th), hy = Math.cos(v.th);
    var px1 = Math.sin(p.phi), py1 = Math.cos(p.phi);
    for (var a = 0; a < n; a++) {
      var o = n === 1 ? 0 : -v.len / 2 + rv + (v.len - 2 * rv) * a / (n - 1);
      var vx = v.x + hx * o, vy = v.y + hy * o;
      for (var b = -1; b <= 1; b += 2) {
        var qx = p.x + px1 * 12 * b, qy = p.y + py1 * 12 * b;
        var dx = qx - vx, dy = qy - vy, rr = rv + 9;
        if (dx * dx + dy * dy < rr * rr) return true;
      }
    }
    return false;
  }

  Sim.prototype.step = function (dt, inp) {
    if (this.status !== 'play') return;
    var p = this.p, M = this.w.M, R = this.w.road, T = tune;
    this.t += dt; this.timeLeft -= dt;
    if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
    // tốc độ
    if (inp.B) p.v = Math.max(0, p.v - T.brake * dt);
    else p.v = Math.min(M.vmax, p.v + T.accel * dt * (1 - 0.45 * p.v / M.vmax));
    // lái
    var th = R.thAt(p.y), phi0 = p.phi;
    var st = (inp.R ? 1 : 0) - (inp.L ? 1 : 0);
    p.steer = st;
    if (st) p.phi += st * T.steerRate * dt;
    else {
      var tha = R.thAt(p.y + p.v * 0.3);
      p.phi += clamp(tha - p.phi, -T.assist * dt, T.assist * dt);
    }
    p.phi = th + clamp(p.phi - th, -T.maxHead, T.maxHead);
    p.phi = clamp(p.phi, -1.4, 1.4);
    // gia tốc ngang (ly tâm) -> sếp nghiêng ngược lại
    var spd = Math.max(p.v, 0);
    p.a = spd * (p.phi - phi0) / dt;
    p.x += Math.sin(p.phi) * spd * dt;
    p.y += Math.cos(p.phi) * spd * dt;

    // va lề / dải phân cách / ngõ cụt
    var roads = this.roadsAt(p.y), best = roads[0], bd = 1e9;
    for (var i = 0; i < roads.length; i++) {
      var hwi = M.W / 2 / Math.cos(roads[i].th), d = Math.abs(p.x - roads[i].cx) / hwi;
      if (d < bd) { bd = d; best = roads[i]; }
    }
    var hw = M.W / 2 / Math.cos(best.th) - 11, dd = p.x - best.cx;
    if (p.wallT > 0) p.wallT -= dt;
    if (Math.abs(dd) > hw) {
      var side = sgn(dd);
      p.x = best.cx + side * hw;
      var rel = p.phi - best.th, into = side * rel;
      if (into > 0) {
        var imp = spd * Math.sin(into);
        p.phi = best.th - side * Math.min(0.2, into * 0.4);
        p.leanV += side * imp * T.wallKick;
        p.v *= 0.82;
        if (imp > 25 && p.wallT <= 0) { this.events.push({ type: 'wall', x: p.x, y: p.y, imp: imp }); p.wallT = 0.25; }
      }
    }
    if (best.decoy >= 0) {
      var Jd = this.w.junctions[best.decoy];
      if (p.y > Jd.y + DEAD - 16) {
        this.deadEnds++;
        this.timeLeft -= T.deadEndPenalty;
        this.events.push({ type: 'deadend', x: p.x, y: p.y, j: best.decoy });
        this.msg = { text: 'Ngõ cụt! Quay đầu mất ' + T.deadEndPenalty + ' giây', t: 2.2, bad: true };
        p.y = Jd.y - 170; p.x = R.cxAt(p.y) + M.W / 4; p.phi = 0; p.v = 40; p.lean *= 0.4; p.leanV = 0;
        var V = this.w.vehicles;
        for (var q = 0; q < V.length; q++) if (V[q].y > p.y - 260 && V[q].y < Jd.y + DEAD + 40) V[q].y += 900;
      }
    }
    // ngã ba đã qua đúng
    var J = this.w.junctions;
    while (this.jIdx < J.length && p.y > J[this.jIdx].y + DEAD) {
      J[this.jIdx].passed = true;
      this.events.push({ type: 'ding', j: this.jIdx });
      this.msg = { text: 'Đúng đường! ' + (this.jIdx + 1) + '/7', t: 1.2, bad: false };
      this.jIdx++;
    }

    // ổ gà
    var pots = this.w.pots;
    for (var k = 0; k < pots.length; k++) {
      var pt = pots[k]; if (pt.hit || Math.abs(pt.y - p.y) > 30) continue;
      var px = R.cxAt(pt.y) + pt.lo / Math.cos(R.thAt(pt.y));
      var dx = px - p.x, dy = pt.y - p.y;
      if (dx * dx + dy * dy < (pt.r + 7) * (pt.r + 7)) {
        pt.hit = true;
        p.leanV += (this.rng() < 0.5 ? -1 : 1) * T.potKick * (0.55 + 0.45 * spd / M.vmax);
        p.v *= 0.9;
        this.events.push({ type: 'pot', x: p.x, y: p.y });
      }
    }

    // sếp
    var acc = -T.leanK * p.lean + T.leanG * p.lean * p.lean * p.lean - T.leanC * p.leanV - T.leanKA * p.a;
    p.leanV += acc * dt; p.lean += p.leanV * dt;
    var al = Math.abs(p.lean); if (al > this.maxLean) this.maxLean = al;
    if (al >= 1) return this.end('lose', 'fall');

    this.updateVehicles(dt);
    var Vs = this.w.vehicles;
    for (var m = 0; m < Vs.length; m++) {
      var v = Vs[m]; if (v.gone || Math.abs(v.y - p.y) > 80) continue;
      if (hitCircles(p, v)) { this.crashWith = v; return this.end('lose', 'crash'); }
    }
    var rocks = this.w.rocks;
    for (var r = 0; r < rocks.length; r++) {
      var rk = rocks[r]; if (Math.abs(rk.y - p.y) > 50) continue;
      var rx = R.cxAt(rk.y) + rk.lo / Math.cos(R.thAt(rk.y));
      for (var b = -1; b <= 1; b += 2) {
        var qx = p.x + Math.sin(p.phi) * 12 * b - rx, qy = p.y + Math.cos(p.phi) * 12 * b - rk.y;
        if (qx * qx + qy * qy < (rk.r + 8) * (rk.r + 8)) { this.crashWith = { kind: 'rock' }; return this.end('lose', 'rock'); }
      }
    }
    if (p.y >= this.w.len) return this.end('win', '');
    if (this.timeLeft <= 0) { this.timeLeft = 0; return this.end('lose', 'time'); }
  };

  // Bản sao nhẹ cho bot lập kế hoạch (dùng chung đường, sao chép phần thay đổi)
  Sim.prototype.clone = function () {
    var c = Object.create(Sim.prototype), w = this.w, k;
    for (k in this) c[k] = this[k];
    c.p = Object.assign({}, this.p);
    c.w = Object.assign({}, w);
    c.w.vehicles = w.vehicles.filter(function (v) { return Math.abs(v.y - c.p.y) < 1600; }).map(function (v) { return Object.assign({}, v); });
    c.w.pots = w.pots.map(function (v) { return Object.assign({}, v); });
    c.w.junctions = w.junctions.map(function (v) { return Object.assign({}, v); });
    c.events = []; c.msg = null;
    c.rng = rngFrom((this.seed ^ ((this.t * 977) | 0)) >>> 0);
    return c;
  };

  Sim.prototype.end = function (status, reason) {
    this.status = status; this.reason = reason;
    this.events.push({ type: status, reason: reason });
  };

  var api = { Sim: Sim, MAPS: MAPS, KINDS: KINDS, DEAD: DEAD, rngFrom: rngFrom, clamp: clamp };
  root.DS = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
