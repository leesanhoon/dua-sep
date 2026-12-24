// Đưa Sếp Đi Họp — vòng lặp, giao diện, điều khiển, âm thanh.
(function () {
  'use strict';
  var DS = window.DS, G = window.GFX, G3 = window.GFX3, MAPS = DS.MAPS;
  var cv = document.getElementById('c'), ctx = cv.getContext('2d');
  var cv3 = document.getElementById('g3');
  G3.init(cv3);
  var Q = new URLSearchParams(location.search);
  var MANUAL = Q.get('manual') === '1';
  var FONT = '"Be Vietnam Pro",sans-serif';
  var W = 390, H = 780, DPR = 1, S = 1.5;

  var store = (function () { try { return JSON.parse(localStorage.getItem('duasep') || '{}'); } catch (e) { return {}; } })();
  function save() { try { localStorage.setItem('duasep', JSON.stringify(store)); } catch (e) {} }
  // Nhận thành tích chuyển từ địa chỉ cũ duasep.tanninh.id.vn (#nhan=<base64 JSON>)
  (function () {
    var m = /[#&]nhan=([^&]+)/.exec(location.hash); if (!m) return;
    try {
      var got = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1])))));
      var plays = function (o) { var n = 0; for (var k in (o && o.stats) || {}) n += o.stats[k].plays || 0; return n; };
      if (got && got.stats && plays(got) > plays(store)) { store = got; save(); }
    } catch (e) {}
    history.replaceState(null, '', location.pathname + location.search);
  })();
  store.stats = store.stats || {};
  store.muted = !!store.muted;

  var game = {
    scene: 'title', sim: null, mapId: 'deo', t: 0, endT: 0, cam: null, fx: [], shake: 0, flash: 0,
    keys: {}, touch: { L: false, R: false, B: false }, buttons: [], peek: 0, iris: 0, seed: 1
  };
  window.game = game;

  // ---------- layout ----------
  function resize() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var ar = 9 / 19.5;
    if (vw / vh > 0.62) { H = vh; W = Math.round(Math.min(vw, vh * 0.56)); } else { W = vw; H = vh; }
    W = Math.max(300, W); void ar;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv3.style.width = W + 'px'; cv3.style.height = H + 'px';
    G3.resize(W, H);
    S = W / 270;
  }
  window.addEventListener('resize', resize); resize();

  // ---------- audio ----------
  var AC = null, eng = null;
  function audio() {
    if (AC || store.muted) return;
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      var o = AC.createOscillator(), o2 = AC.createOscillator(), gn = AC.createGain(), f = AC.createBiquadFilter();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 520; gn.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(gn); gn.connect(AC.destination); o.start(); o2.start();
      eng = { o: o, o2: o2, g: gn };
    } catch (e) { AC = null; }
  }
  function beep(freq, dur, type, vol, slide) {
    if (!AC || store.muted) return;
    var o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(vol || 0.08, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol) {
    if (!AC || store.muted) return;
    var n = AC.sampleRate * dur | 0, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = vol || 0.2; s.buffer = b; s.connect(g); g.connect(AC.destination); s.start();
  }
  function engineSet(v, on) {
    if (!eng) return;
    var t0 = AC.currentTime;
    eng.o.frequency.setTargetAtTime(48 + v * 0.42, t0, 0.08); eng.o2.frequency.setTargetAtTime(24 + v * 0.21, t0, 0.08);
    eng.g.gain.setTargetAtTime(on && !store.muted ? 0.035 : 0, t0, 0.1);
  }

  // ---------- input ----------
  var KEYMAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowDown: 'B', KeyS: 'B', Space: 'B' };
  window.addEventListener('keydown', function (e) {
    audio();
    if (KEYMAP[e.code]) { game.keys[KEYMAP[e.code]] = true; e.preventDefault(); }
    press(e.code);
  });
  window.addEventListener('keyup', function (e) { if (KEYMAP[e.code]) game.keys[KEYMAP[e.code]] = false; });
  function press(code) {
    if (game.scene === 'play') {
      if (code === 'KeyP' || code === 'Escape') game.paused = !game.paused;
      if (code === 'KeyM') peekMap();
    } else if (game.scene === 'title') {
      if (code === 'Digit1') startBrief('tap'); if (code === 'Digit2') startBrief('deo'); if (code === 'Digit3') startBrief('tet');
      if (code === 'Enter') startBrief(game.mapId);
    } else if (game.scene === 'brief') {
      if (code === 'Enter' || code === 'Space') startPlay();
    } else if (game.scene === 'over' && game.t - game.endT > 0.6) {
      if (code === 'Enter' || code === 'Space' || code === 'KeyR') { startBrief(game.mapId); }
      if (code === 'Escape') game.scene = 'title'; game.demoReset = true;
    }
    if (code === 'KeyN') { store.muted = !store.muted; save(); if (store.muted) engineSet(0, false); else audio(); }
  }
  game.press = press;
  game.hold = function (code, on) { if (KEYMAP[code]) game.keys[KEYMAP[code]] = on; };

  var pointers = {};
  function ptPos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  cv.addEventListener('pointerdown', function (e) {
    audio(); var p = ptPos(e); pointers[e.pointerId] = p; cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    for (var i = game.buttons.length - 1; i >= 0; i--) {
      var b = game.buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        if (b.hold) { pointers[e.pointerId].hold = b.hold; game.touch[b.hold] = true; }
        else if (b.fn) b.fn();
        e.preventDefault(); return;
      }
    }
  });
  function releasePtr(e) {
    var p = pointers[e.pointerId]; if (!p) return;
    if (p.hold) {
      var still = false; for (var k in pointers) if (k != e.pointerId && pointers[k].hold === p.hold) still = true;
      if (!still) game.touch[p.hold] = false;
    }
    delete pointers[e.pointerId];
  }
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  cv.addEventListener('pointerup', releasePtr); cv.addEventListener('pointercancel', releasePtr);
  cv.addEventListener('pointermove', function (e) {
    var p = pointers[e.pointerId]; if (!p || !p.hold) return;
    var q = ptPos(e);
    for (var i = 0; i < game.buttons.length; i++) {
      var b = game.buttons[i];
      if (b.hold && q.x >= b.x && q.x <= b.x + b.w && q.y >= b.y && q.y <= b.y + b.h && b.hold !== p.hold) {
        game.touch[p.hold] = false; p.hold = b.hold; game.touch[b.hold] = true;
      }
    }
  });
  window.addEventListener('blur', function () { game.keys = {}; game.touch = { L: false, R: false, B: false }; if (game.scene === 'play') game.paused = true; });

  // ---------- scenes ----------
  function startBrief(id) {
    game.mapId = id; game.seed = (Math.random() * 1e9) | 0;
    if (Q.get('seed')) game.seed = +Q.get('seed');
    game.sim = new DS.Sim(id, game.seed); G3.resetPlayer();
    game.scene = 'brief'; game.t0 = game.t;
  }
  function startPlay() {
    if (!game.sim || game.sim.status !== 'play' || game.sim.t > 0) game.sim = new DS.Sim(game.mapId, game.seed);
    game.scene = 'play'; game.fx = []; game.shake = 0; game.flash = 0; game.paused = false; game.peek = 0; game.iris = 1;
    G3.resetPlayer(); G3.prepare(game.sim);
    game.cam = { x: game.sim.p.x, y: game.sim.p.y };
    var st = stat(game.mapId); st.plays++; save();
    beep(520, 0.1, 'square', 0.06); setTimeout(function () { beep(780, 0.14, 'square', 0.06); }, 120);
  }
  function stat(id) { return store.stats[id] = store.stats[id] || { plays: 0, wins: 0, best: null, far: 0 }; }
  function peekMap() {
    if (game.mapId !== 'tet' || game.peek > 0 || game.sim.status !== 'play') return;
    game.peek = 3; game.sim.timeLeft -= 4;
    game.sim.msg = { text: 'Xem lộ trình: trừ 4 giây', t: 1.5, bad: true };
  }

  // ---------- update ----------
  var DT = 1 / 60, acc = 0, last = 0;
  function update(dt) {
    game.t += dt;
    if (game.iris > 0) game.iris = Math.max(0, game.iris - dt * 1.6);
    if (game.scene === 'over') {
      if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 22);
      if (game.flash > 0) game.flash = Math.max(0, game.flash - dt * 1.6);
      for (var j = game.fx.length - 1; j >= 0; j--) { var q = game.fx[j]; q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy -= (q.g || 0) * dt; q.rot = (q.rot || 0) + (q.vr || 0) * dt; if (q.t <= 0) game.fx.splice(j, 1); }
    }
    if (game.scene !== 'play' || game.paused) { engineSet(0, false); return; }
    var sim = game.sim, inp = {
      L: !!(game.keys.L || game.touch.L), R: !!(game.keys.R || game.touch.R), B: !!(game.keys.B || game.touch.B)
    };
    if (game.peek > 0) game.peek -= dt;
    sim.step(dt, inp);
    engineSet(sim.p.v, sim.status === 'play');
    for (var i = 0; i < sim.events.length; i++) handleEvent(sim.events[i]);
    sim.events.length = 0;
    // camera
    var c = game.cam, p = sim.p;
    c.x += (p.x + Math.sin(p.phi) * 30 - c.x) * Math.min(1, dt * 6);
    c.y = p.y;
    // fx
    for (i = game.fx.length - 1; i >= 0; i--) {
      var f = game.fx[i]; f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy -= (f.g || 0) * dt; f.rot = (f.rot || 0) + (f.vr || 0) * dt;
      if (f.t <= 0) game.fx.splice(i, 1);
    }
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 30);
    if (game.flash > 0) game.flash = Math.max(0, game.flash - dt * 1.6);
  }
  function burst(x, y, n, col, sp) {
    // mảnh vỡ bay trên màn hình, quanh vị trí xe người chơi
    var q = G3.project(x, 20, y, W, H);
    for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, v = sp * (0.3 + Math.random()); game.fx.push({ kind: 'bit', x: q.x, y: q.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: -500, t: 0.8, T: 0.8, col: col, vr: (Math.random() - 0.5) * 12 }); }
  }
  function handleEvent(ev) {
    var sim = game.sim, p = sim.p;
    if (ev.type === 'wall') { game.shake = Math.min(10, ev.imp / 18); noise(0.12, 0.15); burst(ev.x, ev.y, 6, '#ccc', 120); }
    if (ev.type === 'pot') { game.shake = 5; beep(110, 0.12, 'triangle', 0.15, 60); }
    if (ev.type === 'deadend') { game.shake = 8; beep(200, 0.35, 'sawtooth', 0.1, 90); }
    if (ev.type === 'ding') { beep(880, 0.08, 'square', 0.06); setTimeout(function () { beep(1320, 0.12, 'square', 0.06); }, 80); }
    if (ev.type === 'lose' || ev.type === 'win') {
      game.scene = 'over'; game.endT = game.t; engineSet(0, false);
      var st = stat(game.mapId), prog = Math.min(1, p.y / sim.w.len);
      game.isBest = false;
      if (ev.type === 'win') {
        st.wins++; var tm = +(sim.t).toFixed(2);
        if (st.best === null || tm < st.best) { st.best = tm; game.isBest = true; }
        [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { beep(f, 0.18, 'square', 0.07); }, i * 120); });
        for (var k = 0; k < 60; k++) game.fx.push({ kind: 'conf', x: Math.random() * W, y: -20 - Math.random() * H * 0.5, vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 120, t: 3.5, T: 3.5, col: ['#ffd21f', '#e1262c', '#3aa1ff', '#3bd16f'][k % 4], vr: 6 });
      } else {
        if (prog > st.far) st.far = prog;
        if (ev.reason === 'crash' || ev.reason === 'rock') { game.shake = 16; game.flash = 1; noise(0.4, 0.35); burst(p.x, p.y, 18, '#ffcc33', 220); G3.crash(sim); }
        if (ev.reason === 'fall') { beep(700, 0.6, 'sawtooth', 0.08, 120); G3.fall(sim); }
        if (ev.reason === 'time') beep(300, 0.6, 'square', 0.08, 150);
      }
      save();
    }
  }

  // ---------- draw ----------
  function txt(s, x, y, size, col, align, weight) {
    ctx.font = (weight || 800) + ' ' + size + 'px ' + FONT; ctx.fillStyle = col; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
  }
  function wrap(s, x, y, maxW, size, lh, col, align, weight) {
    ctx.font = (weight || 400) + ' ' + size + 'px ' + FONT;
    var words = s.split(' '), lineS = '', yy = y;
    for (var i = 0; i < words.length; i++) {
      var tt = lineS ? lineS + ' ' + words[i] : words[i];
      if (ctx.measureText(tt).width > maxW && lineS) { txt(lineS, x, yy, size, col, align, weight); lineS = words[i]; yy += lh; } else lineS = tt;
    }
    if (lineS) txt(lineS, x, yy, size, col, align, weight);
    return yy + lh;
  }
  function panel(x, y, w, h, r, fill, stroke) {
    G.rr(ctx, x, y, w, h, r); ctx.fillStyle = fill || 'rgba(20,22,30,.82)'; ctx.fill();
    if (stroke !== false) { ctx.strokeStyle = stroke || 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.stroke(); }
  }
  function button(label, x, y, w, h, kind, fn, hold, sub) {
    var col = kind === 'go' ? ['#ffd447', '#f2a516', '#3a2600', '#8a5a00'] : kind === 'red' ? ['#ff6a5c', '#d8392c', '#fff', '#7a1710'] : ['#4b5874', '#323c52', '#fff', '#1a2030'];
    var down = hold && game.touch[hold];
    var oy = down ? 3 : 0;
    G.rr(ctx, x, y + 4, w, h, 12); ctx.fillStyle = col[3]; ctx.fill();
    var g = ctx.createLinearGradient(0, y + oy, 0, y + oy + h); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
    G.rr(ctx, x, y + oy, w, h, 12); ctx.fillStyle = g; ctx.fill();
    G.rr(ctx, x + 4, y + oy + 3, w - 8, h * 0.38, 9); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill();
    if (sub) { txt(label, x + w / 2, y + oy + h * 0.38, Math.min(20, h * 0.34), col[2]); txt(sub, x + w / 2, y + oy + h * 0.72, 12, col[2], 'center', 600); }
    else txt(label, x + w / 2, y + oy + h / 2 + 1, Math.min(20, h * 0.4), col[2]);
    game.buttons.push({ x: x, y: y, w: w, h: h, fn: fn, hold: hold });
  }

  var lastDraw = 0;
  function drawWorld(sim, opt) {
    var now = performance.now(), dt = Math.min(0.1, (now - lastDraw) / 1000 || 1 / 60); lastDraw = now;
    if (MANUAL) dt = 1 / 60;
    // quay chậm 0,7 giây đầu sau cú tông để thấy rõ chuyện gì xảy ra
    if (game.scene === 'over' && sim.status === 'lose' && game.t - game.endT < 0.7) dt *= 0.45;
    G3.render(sim, { t: game.t, dt: dt, shake: game.shake * 0.8, showPlayer: !(opt && opt.noPlayer), over: game.scene === 'over' && sim.status === 'lose' && sim.reason !== 'time' && game.t - game.endT > 0.9 });
    // bong bóng lời sếp
    var p = sim.p, al = Math.abs(p.lean);
    if (sim.status === 'play' && game.scene === 'play' && al > 0.5) {
      var hp = G3.projectV(G3.bossHead(), W, H);
      G.bubble(ctx, hp.x + 16, hp.y - 18, al > 0.8 ? 'ÁÁÁ!!' : al > 0.65 ? 'Chậm thôi!' : 'Ê ê...', 1.15, al > 0.8);
    }
    if (sim.status === 'lose' && sim.reason === 'fall' && game.t - game.endT < 1.4) {
      var hp2 = G3.projectV(G3.bossHead(), W, H);
      G.bubble(ctx, hp2.x + 12, hp2.y - 16, 'Á Á Á!!!', 1.2, true);
    }
    for (var i = 0; i < game.fx.length; i++) {
      var f = game.fx[i], a = f.t / f.T;
      if (f.kind === 'bit' || f.kind === 'conf') { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot || 0); ctx.globalAlpha = Math.min(1, a * 2); ctx.fillStyle = f.col; ctx.fillRect(-4, -3, 8, 6); ctx.restore(); }
    }
    ctx.globalAlpha = 1;
    // vệt gió khi chạy nhanh
    var sp = Math.max(0, (p.v - 230) / 100);
    if (sp > 0 && game.scene === 'play') {
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.22 * sp) + ')'; ctx.lineWidth = 2; ctx.beginPath();
      for (var k = 0; k < 8; k++) {
        var r1 = (k * 0.37 + game.t * 1.7) % 1, ang = k * 0.785 + 0.3, cx = W / 2, cy = H * 0.42;
        var d0 = W * (0.35 + r1 * 0.5), d1 = d0 + 40 + r1 * 60;
        ctx.moveTo(cx + Math.cos(ang) * d0, cy + Math.sin(ang) * d0 * 1.3); ctx.lineTo(cx + Math.cos(ang) * d1, cy + Math.sin(ang) * d1 * 1.3);
      }
      ctx.stroke();
    }
  }

  function drawHUD(sim) {
    var M = sim.w.M, pad = 10, top = 10 + (window.visualViewport ? 0 : 0);
    // thời gian
    var tl = Math.max(0, sim.timeLeft), low = tl < 10;
    panel(pad, top, 96, 44, 12);
    txt('GIỜ HỌP', pad + 48, top + 13, 10, '#c9cfdc', 'center', 600);
    txt(tl.toFixed(1) + 's', pad + 48, top + 31, 19, low && (game.t * 4 | 0) % 2 ? '#ff6a5c' : '#fff');
    // tiến độ
    var bx = pad + 106, bw = W - bx - pad - 48;
    panel(bx, top, bw, 44, 12);
    var prog = Math.max(0, Math.min(1, sim.p.y / sim.w.len));
    txt(M.short, bx + 10, top + 13, 10, '#c9cfdc', 'left', 600);
    txt(Math.round(prog * 100) + '%', bx + bw - 10, top + 13, 10, '#c9cfdc', 'right', 600);
    G.rr(ctx, bx + 10, top + 25, bw - 20, 9, 4.5); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
    G.rr(ctx, bx + 10, top + 25, Math.max(9, (bw - 20) * prog), 9, 4.5); ctx.fillStyle = '#ffd447'; ctx.fill();
    if (M.id === 'tet') for (var j = 0; j < sim.w.junctions.length; j++) {
      var jx = bx + 10 + (bw - 20) * sim.w.junctions[j].y / sim.w.len;
      ctx.fillStyle = sim.w.junctions[j].passed ? '#3bd16f' : '#fff'; ctx.beginPath(); ctx.arc(jx, top + 29.5, 3, 0, 6.3); ctx.fill();
    }
    // nút tạm dừng
    button(game.paused ? '▶' : 'II', W - pad - 40, top, 40, 40, 'grey', function () { game.paused = !game.paused; });
    // thanh thăng bằng sếp
    var my = top + 56, mw = W - pad * 2;
    panel(pad, my, mw, 40, 12);
    var lean = sim.p.lean, al = Math.abs(lean);
    txt('SẾP', pad + 12, my + 20, 12, '#fff', 'left');
    var lx = pad + 48, lw = mw - 60, lc = lx + lw / 2;
    var grd = ctx.createLinearGradient(lx, 0, lx + lw, 0);
    grd.addColorStop(0, '#d8392c'); grd.addColorStop(0.22, '#f2a516'); grd.addColorStop(0.36, '#3bd16f'); grd.addColorStop(0.64, '#3bd16f'); grd.addColorStop(0.78, '#f2a516'); grd.addColorStop(1, '#d8392c');
    G.rr(ctx, lx, my + 14, lw, 12, 6); ctx.fillStyle = grd; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(lc - 1, my + 11, 2, 18);
    var kx = lc + Math.max(-1, Math.min(1, lean)) * lw / 2;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(kx, my + 20, 9, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#f1c39a'; ctx.beginPath(); ctx.arc(kx, my + 20, 7, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#26314a'; ctx.fillRect(kx - 4, my + 17, 8, 1.6); // kính
    if (al > 0.65 && (game.t * 6 | 0) % 2) { ctx.strokeStyle = '#ff6a5c'; ctx.lineWidth = 2; G.rr(ctx, pad, my, mw, 40, 12); ctx.stroke(); }
    // tốc độ
    var kmh = Math.round(sim.p.v / 4.2);
    txt(kmh + ' km/h', W - pad - 4, my + 54, 13, '#fff', 'right');
    // thông báo
    if (sim.msg) {
      var mw2 = Math.min(W - 40, 300);
      panel(W / 2 - mw2 / 2, H * 0.28, mw2, 40, 12, sim.msg.bad ? 'rgba(160,30,24,.9)' : 'rgba(26,110,60,.9)');
      txt(sim.msg.text, W / 2, H * 0.28 + 20, 15, '#fff');
    }
    // nhắc lộ trình (map Tết): ngã sắp tới
    if (M.id === 'tet') {
      var nj = sim.jIdx < 7 ? sim.w.junctions[sim.jIdx] : null;
      if (nj && nj.y - sim.p.y < 900 && nj.y - sim.p.y > -40) {
        panel(pad, my + 46, 150, 30, 10);
        txt('Ngã ba ' + (sim.jIdx + 1) + '/7 sắp tới', pad + 75, my + 61, 12, '#ffd447');
      }
      button('Lộ trình', pad, H - 150 - safeB(), 94, 36, 'grey', peekMap, null);
    }
    if (game.peek > 0) drawRouteSheet(sim, W / 2 - 140, H * 0.3, 280, true);
    // nút điện thoại
    var bh = 84, by = H - bh - 14 - safeB(), gap = 10, side = (W - 20 - gap * 2) * 0.36, mid = W - 20 - gap * 2 - side * 2;
    button('◀', 10, by, side, bh, 'grey', null, 'L');
    button('PHANH', 10 + side + gap, by + 18, mid, bh - 18, 'red', null, 'B');
    button('▶', 10 + side + gap + mid + gap, by, side, bh, 'grey', null, 'R');
    if (game.paused) {
      ctx.fillStyle = 'rgba(8,10,16,.7)'; ctx.fillRect(0, 0, W, H);
      txt('Tạm dừng', W / 2, H * 0.36, 30, '#fff');
      game.buttons = [];
      button('Chơi tiếp', W / 2 - 100, H * 0.44, 200, 54, 'go', function () { game.paused = false; });
      button('Về menu', W / 2 - 100, H * 0.44 + 68, 200, 48, 'grey', function () { game.paused = false; game.scene = 'title'; game.demoReset = true; });
      button(store.muted ? 'Bật tiếng' : 'Tắt tiếng', W / 2 - 100, H * 0.44 + 128, 200, 44, 'grey', function () { press('KeyN'); });
    }
  }
  function safeB() { return H > 700 ? 12 : 0; }

  function drawRouteSheet(sim, x, y, w, small) {
    var J = sim.w.junctions, h = 64 + J.length * 32;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; G.rr(ctx, x + 5, y + 7, w, h, 10); ctx.fill();
    ctx.fillStyle = '#fbf3df'; G.rr(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 1; G.rr(ctx, x + 8, y + 8, w - 16, h - 16, 6); ctx.stroke();
    txt('LỘ TRÌNH TỚI NGÂN HÀNG', x + w / 2, y + 28, 14, '#8a1c14');
    for (var j = 0; j < J.length; j++) {
      var yy = y + 58 + j * 32;
      ctx.fillStyle = '#c8202a'; ctx.beginPath(); ctx.arc(x + 28, yy, 11, 0, 6.3); ctx.fill();
      txt('' + (j + 1), x + 28, yy + 1, 12, '#fff');
      txt(J[j].name, x + 48, yy + 1, 16, '#2a2118', 'left');
      txt(J[j].side < 0 ? '← rẽ trái' : 'rẽ phải →', x + w - 18, yy + 1, 12, '#6f604c', 'right', 600);
    }
    void small;
  }

  function drawTitle() {
    // nền: đèo chạy chậm phía sau
    if (!game.demo) { game.demo = new DS.Sim('deo', 7); game.demoCam = { x: 0, y: 0 }; }
    var d = game.demo; d.p.y += 150 / 60; d.p.v = 150; d.p.x = d.w.road.cxAt(d.p.y) + 44; d.p.phi = d.w.road.thAt(d.p.y + 40); d.t += 1 / 60;
    d.p.lean = Math.sin(game.t * 1.3) * 0.35; d.p.steer = 0;
    if (d.p.y > 15000) d.p.y = 0;
    if (game.demoReset) { G3.resetPlayer(); game.demoReset = false; }
    game.fx = [];
    drawWorld(d);
    ctx.fillStyle = 'rgba(10,12,20,.58)'; ctx.fillRect(0, 0, W, H);
    // logo
    var ly = H * 0.12, word = 'ĐƯA SẾP ĐI HỌP';
    ctx.save(); ctx.font = '800 ' + Math.min(38, W / 9.2) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var tw = ctx.measureText(word).width, x0 = W / 2 - tw / 2;
    for (var i = 0; i < word.length; i++) {
      var ch = word[i], cw = ctx.measureText(ch).width, cx = x0 + cw / 2, bob = Math.sin(game.t * 3 + i * 0.5) * 3;
      var rot = (ch === 'Ế') ? Math.sin(game.t * 2.2) * 0.35 : 0;
      ctx.save(); ctx.translate(cx, ly + bob); ctx.rotate(rot);
      ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = '#2a0d08'; ctx.strokeText(ch, 0, 3); ctx.strokeText(ch, 0, 0);
      ctx.fillStyle = i < 3 ? '#ffd447' : i < 7 ? '#ff6a5c' : '#fff'; ctx.fillText(ch, 0, 0);
      ctx.restore(); x0 += cw;
    }
    ctx.restore();
    txt('Chở sếp tới nơi. Sếp không được rơi.', W / 2, ly + 40, 14, '#e8ebf2', 'center', 600);
    if (!G3.assetsReady && !game.loadFail) {
      var lw = 160, lx = W / 2 - lw / 2, lyy = ly + 64;
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(lx, lyy, lw, 4);
      ctx.fillStyle = '#ffd447'; ctx.fillRect(lx, lyy, lw * game.loadP, 4);
      txt('Đang tải xe và phố... ' + Math.round(game.loadP * 100) + '%', W / 2, lyy + 16, 11, '#c9cfdc', 'center', 600);
    }
    // các map
    var cy = ly + 70, cw2 = W - 32, chh = Math.min(132, (H - cy - 150) / 3 - 10);
    var ids = ['tap', 'deo', 'tet'];
    for (var k = 0; k < 3; k++) {
      var M = MAPS[ids[k]], y = cy + k * (chh + 10), st = stat(M.id), hot = k > 0;
      panel(16, y, cw2, chh, 14, hot ? 'rgba(40,18,18,.88)' : 'rgba(22,28,40,.88)', hot ? 'rgba(255,106,92,.45)' : null);
      txt(M.name, 30, y + 22, 17, hot ? '#ffd447' : '#fff', 'left');
      var ny = wrap(M.blurb, 30, y + 46, cw2 - 140, 12.5, 17, '#d5d9e3', 'left', 400);
      var info = st.plays ? ('Đã chơi ' + st.plays + ' · thắng ' + st.wins + (st.best ? ' · nhanh nhất ' + st.best.toFixed(1) + 's' : ' · xa nhất ' + Math.round(st.far * 100) + '%')) : (k === 0 ? 'Nên chơi trước' : 'Mục tiêu: dưới 5% người thắng');
      txt(info, 30, Math.min(ny + 2, y + chh - 14), 11.5, hot ? '#ffb3a8' : '#9fe0b4', 'left', 600);
      (function (id) { button('CHƠI', 16 + cw2 - 98, y + chh / 2 - 24, 86, 48, k ? 'go' : 'grey', function () { startBrief(id); }); })(M.id);
    }
    var hy = cy + 3 * (chh + 10) + 6;
    wrap('Giữ ◀ ▶ để lái, PHANH để giảm tốc. Ôm cua gắt hay lách mạnh là sếp nghiêng; lách về phía sếp đang ngả để đỡ sếp.', W / 2, hy + 8, W - 50, 12.5, 18, '#c9cfdc', 'center', 400);
    button(store.muted ? 'Tiếng: tắt' : 'Tiếng: bật', W / 2 - 60, H - 56 - safeB(), 120, 40, 'grey', function () { press('KeyN'); });
    txt('Mô hình 3D: Kenney, Quaternius (CC0) · scooter: s1pierro (CC-BY)', W / 2, H - 8 - safeB(), 9, 'rgba(201,207,220,.7)', 'center', 400);
  }

  function drawBrief() {
    var sim = game.sim, M = sim.w.M;
    drawWorld(sim);
    ctx.fillStyle = 'rgba(10,12,20,.7)'; ctx.fillRect(0, 0, W, H);
    var y = H * 0.1;
    txt(M.name, W / 2, y, Math.min(24, W / 15), '#ffd447');
    y = wrap(M.blurb, W / 2, y + 34, W - 50, 14, 20, '#e8ebf2', 'center', 400);
    if (M.id === 'tet') {
      txt('Nhớ kỹ lộ trình. Lúc chạy, biển chỉ đường ghi cả hai tên.', W / 2, y + 6, 12.5, '#ffb3a8', 'center', 600);
      var sw = Math.min(300, W - 40);
      drawRouteSheet(sim, W / 2 - sw / 2, y + 24, sw);
      y = y + 24 + 64 + 7 * 32 + 14;
      txt('Rẽ sai: ngõ cụt, mất ' + window.tune.deadEndPenalty + ' giây. Xem lại giữa đường: mất 4 giây.', W / 2, y, 12, '#c9cfdc', 'center', 600);
    } else {
      var tips = M.id === 'deo'
        ? ['Vạch vàng là làn của xe ngược chiều. Vượt xe tải thì nhìn trước.', 'Thấy biển cua: PHANH trước khi vào cua, không phải trong cua.', 'Đá lở và ổ gà nằm sát mép đường. Ổ gà làm sếp xóc.', 'Đập lan can là sếp nghiêng mạnh.']
        : ['Thả nút thì xe tự bám đường.', 'Lách sang phía sếp đang ngả để kéo sếp về giữa.', 'Xe ngược chiều đi bên trái vạch vàng.'];
      y += 10;
      for (var i = 0; i < tips.length; i++) {
        panel(24, y, W - 48, 46, 10);
        wrap(tips[i], 40, y + 16, W - 80, 13, 17, '#fff', 'left', 600);
        y += 54;
      }
      // minh hoạ thanh thăng bằng
      y += 8;
      txt('Thanh SẾP chạm đỏ là sếp văng khỏi xe.', W / 2, y, 13, '#ffb3a8', 'center', 600);
    }
    txt('Thời gian: ' + M.time + ' giây', W / 2, H - 150 - safeB(), 15, '#fff');
    button('XUẤT PHÁT', W / 2 - 110, H - 128 - safeB(), 220, 58, 'go', startPlay);
    button('← Đổi map', W / 2 - 70, H - 60 - safeB(), 140, 40, 'grey', function () { game.scene = 'title'; game.demoReset = true; });
  }

  var LOSE = {
    fall: ['Sếp đã văng khỏi xe.', 'Cuộc họp kết thúc sớm.'],
    crash: ['Tông xe rồi!', 'Sếp đi họp bằng xe cấp cứu.'],
    rock: ['Đâm vào đá lở!', 'Sếp bảo: "Đá to thế mà không thấy à?"'],
    time: ['Hết giờ!', 'Sếp vào họp muộn, cả phòng nhìn.']
  };
  function drawOver() {
    var sim = game.sim, win = sim.status === 'win', st = stat(game.mapId);
    // Cho xem trọn cảnh tông xe / sếp văng (~1,6s) rồi mới hiện bảng kết quả ở nửa dưới; nửa trên vẫn thấy hiện trường.
    var hold = win ? 0.9 : (sim.reason === 'time' ? 0.6 : 1.6), el = game.t - game.endT - hold;
    if (el < 0) return;
    var a = Math.min(1, el * 3);
    var pw = Math.min(330, W - 30), ph = 300, px = W / 2 - pw / 2, py = Math.max(H * 0.2, H - ph - 72 - safeB());
    var gd = ctx.createLinearGradient(0, py - 140, 0, H);
    gd.addColorStop(0, 'rgba(8,10,16,0)'); gd.addColorStop(0.35, 'rgba(8,10,16,' + (0.55 * a) + ')'); gd.addColorStop(1, 'rgba(8,10,16,' + (0.8 * a) + ')');
    ctx.fillStyle = gd; ctx.fillRect(0, py - 140, W, H - py + 140);
    if (a < 1) { ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 40); }
    panel(px, py, pw, ph, 16, win ? 'rgba(24,60,36,.95)' : 'rgba(46,20,20,.95)', win ? '#3bd16f' : '#ff6a5c');
    if (win) {
      txt(game.mapId === 'tet' ? 'THƯỞNG TẾT ĐÃ VỀ!' : 'TỚI PHÒNG HỌP!', W / 2, py + 34, 22, '#ffd447');
      txt('Thiên tài lái sếp', W / 2, py + 66, 15, '#fff');
      txt(sim.t.toFixed(2) + ' giây', W / 2, py + 108, 34, '#fff');
      txt(game.isBest ? 'Kỷ lục mới của bạn!' : 'Nhanh nhất: ' + st.best.toFixed(2) + 's', W / 2, py + 142, 13, '#9fe0b4', 'center', 600);
      txt('Sếp nghiêng nhiều nhất: ' + Math.round(sim.maxLean * 100) + '%', W / 2, py + 166, 12, '#d5d9e3', 'center', 600);
      txt('Chụp màn hình này khoe dưới bài nhé!', W / 2, py + 196, 13, '#ffd447', 'center', 600);
    } else {
      var L = LOSE[sim.reason] || LOSE.crash;
      txt(L[0], W / 2, py + 36, 22, '#ff8a7e');
      txt(L[1], W / 2, py + 66, 14, '#fff', 'center', 600);
      var prog = Math.min(1, sim.p.y / sim.w.len);
      txt(Math.round(prog * 100) + '%', W / 2, py + 112, 38, '#fff');
      txt('quãng đường đã đi', W / 2, py + 142, 12, '#d5d9e3', 'center', 600);
      txt('Xa nhất: ' + Math.round(st.far * 100) + '% · đã thử ' + st.plays + ' lần', W / 2, py + 166, 12, '#d5d9e3', 'center', 600);
      if (game.mapId === 'tet' && sim.deadEnds) txt('Lạc vào ngõ cụt ' + sim.deadEnds + ' lần', W / 2, py + 188, 12, '#ffb3a8', 'center', 600);
      else txt('Sếp vẫn đang đợi đấy!', W / 2, py + 188, 12, '#ffb3a8', 'center', 600);
    }
    button(win ? 'CHƠI LẠI' : 'THỬ LẠI', px + 20, py + ph - 82, pw - 40, 52, 'go', function () { startBrief(game.mapId); if (game.mapId !== 'tet') startPlay(); });
    button('Map khác', px + 20, py + ph + 14, (pw - 50) / 2, 42, 'grey', function () { game.scene = 'title'; game.demoReset = true; });
    button('Lưu ảnh', px + 30 + (pw - 50) / 2, py + ph + 14, (pw - 50) / 2, 42, 'grey', shareShot);
    if (a < 1) ctx.restore();
  }
  function shareShot() {
    cv.toBlob(function (b) {
      if (!b) return;
      var f = new File([b], 'dua-sep-di-hop.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: 'Đưa Sếp Đi Họp' }).catch(function () {}); return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click();
    });
  }

  function draw() {
    game.buttons = [];
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (game.scene === 'title') drawTitle();
    else if (game.scene === 'brief') drawBrief();
    else { drawWorld(game.sim); if (game.scene === 'play') drawHUD(game.sim); else { drawHUDLite(game.sim); drawOver(); } }
    if (game.flash) {
      // va chạm: viền đỏ quanh mép màn hình (không phủ trắng cả màn hình, để vẫn thấy cảnh tông xe)
      var hv = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7);
      hv.addColorStop(0, 'rgba(220,30,30,0)'); hv.addColorStop(1, 'rgba(220,30,30,' + (0.55 * game.flash) + ')');
      ctx.fillStyle = hv; ctx.fillRect(0, 0, W, H);
    }
    // vignette
    var v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.28)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    if (game.iris > 0) {
      var r = Math.max(W, H) * (1 - game.iris);
      ctx.fillStyle = '#0b0d14'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(W / 2, H * 0.62, Math.max(0.1, r), 0, 6.3, true); ctx.fill();
    }
  }
  function drawHUDLite(sim) {
    panel(10, 10, 96, 44, 12);
    txt('GIỜ HỌP', 58, 23, 10, '#c9cfdc', 'center', 600);
    txt(Math.max(0, sim.timeLeft).toFixed(1) + 's', 58, 41, 19, '#fff');
  }

  function frame(ts) {
    // Bước mô phỏng theo đúng thời gian khung hình (chia nhỏ ≤ 1/60s) để màn 90/120Hz không bị giật nhịp.
    G3.pace((ts - last) / 1000 || 0); var dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    var n = Math.max(1, Math.ceil(dt / DT - 0.001)), h = dt / n;
    if (dt > 0) for (var i = 0; i < n; i++) update(h);
    draw();
    requestAnimationFrame(frame);
  }
  game.step = function (n, doDraw) { for (var i = 0; i < n; i++) update(DT); if (doDraw !== false) draw(); };
  game.startBrief = startBrief; game.startPlay = startPlay;
  Object.defineProperty(game, 'state', { get: function () { return game.sim; } });

  // tải mô hình 3D; trong lúc tải vẫn chơi được bằng hình khối đơn giản
  game.loadP = 0;
  game.ready = G3.load(function (f) { game.loadP = f; }).then(function () {
    G3.useModels(); G3.modelsOn = true; if (game.sim) G3.resetPlayer();
    if (MANUAL) draw();
  }).catch(function (e) { console.warn('models', e); game.loadFail = true; });
  if (Q.get('scene') === 'play') { startBrief(Q.get('map') || 'deo'); startPlay(); game.iris = 0; }
  else if (Q.get('scene') === 'brief') startBrief(Q.get('map') || 'deo');
  if (MANUAL) draw(); else requestAnimationFrame(frame);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (MANUAL) draw(); });
})();
