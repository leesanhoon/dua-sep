// Đưa Sếp Đi Họp — vẽ bằng canvas (không dùng file ảnh).
(function (root) {
  'use strict';
  var G = {};
  function rnd(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
  G.rnd = rnd;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  G.rr = rr;

  // ---------- road ribbons ----------
  // cam: {x,y,S,W,H,oy}. world->screen
  function sx(c, x) { return (x - c.x) * c.S + c.W / 2; }
  function sy(c, y) { return c.oy - (y - c.y) * c.S; }
  G.sx = sx; G.sy = sy;

  function ribbon(ctx, c, road, y0, y1, off0, off1, mirror) {
    // polygon between lateral offsets off0..off1 (world, horizontal-ish, scaled by 1/cos)
    var st = 10, ys = [], y;
    for (y = y0; y <= y1; y += st) ys.push(y); ys.push(y1);
    ctx.beginPath();
    for (var i = 0; i < ys.length; i++) {
      var cx = road.cxAt(ys[i]), th = road.thAt(ys[i]);
      if (mirror !== undefined) { cx = 2 * mirror - cx; th = -th; }
      var k = 1 / Math.cos(th);
      var X = sx(c, cx + off0 * k), Y = sy(c, ys[i]);
      if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    }
    for (i = ys.length - 1; i >= 0; i--) {
      cx = road.cxAt(ys[i]); th = road.thAt(ys[i]);
      if (mirror !== undefined) { cx = 2 * mirror - cx; th = -th; }
      k = 1 / Math.cos(th);
      ctx.lineTo(sx(c, cx + off1 * k), sy(c, ys[i]));
    }
    ctx.closePath();
  }
  function line(ctx, c, road, y0, y1, off, mirror) {
    ctx.beginPath();
    for (var y = y0, i = 0; y <= y1 + 0.1; y += 10, i++) {
      var cx = road.cxAt(y), th = road.thAt(y);
      if (mirror !== undefined) { cx = 2 * mirror - cx; th = -th; }
      var X = sx(c, cx + off / Math.cos(th)), Y = sy(c, y);
      if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    }
  }
  G.ribbon = ribbon; G.line = line;

  // ---------- Đèo ----------
  G.drawDeo = function (ctx, c, sim, t) {
    var w = sim.w, road = w.road, W = w.W, hw = W / 2;
    var yTop = c.y + (c.oy) / c.S + 40, yBot = c.y - (c.H - c.oy) / c.S - 40;
    // thung lũng (vực): nền xanh sẫm + cây trôi chậm (thị sai)
    var g = ctx.createLinearGradient(0, 0, c.W, 0);
    g.addColorStop(0, '#24402f'); g.addColorStop(1, '#1a3326');
    ctx.fillStyle = g; ctx.fillRect(0, 0, c.W, c.H);
    var par = 0.55, cell = 70;
    var px0 = c.x * par, py0 = c.y * par;
    var gx0 = Math.floor((px0 - c.W / 2 / c.S) / cell) - 1, gx1 = gx0 + Math.ceil(c.W / c.S / cell) + 3;
    var gy0 = Math.floor((py0 - (c.H - c.oy) / c.S) / cell) - 1, gy1 = gy0 + Math.ceil(c.H / c.S / cell) + 3;
    for (var gx = gx0; gx <= gx1; gx++) for (var gy = gy0; gy <= gy1; gy++) {
      var r1 = rnd(gx, gy); if (r1 < 0.25) continue;
      var tx = (gx + rnd(gy, gx) * 0.8) * cell, ty = (gy + rnd(gx + 9, gy) * 0.8) * cell;
      var X = (tx - px0) * c.S + c.W / 2, Y = c.oy - (ty - py0) * c.S, R = (12 + r1 * 16) * c.S;
      ctx.fillStyle = 'rgba(8,20,12,.35)'; ctx.beginPath(); ctx.arc(X + R * 0.3, Y + R * 0.3, R, 0, 6.3); ctx.fill();
      ctx.fillStyle = r1 > 0.7 ? '#3d6b45' : r1 > 0.5 ? '#355f3d' : '#2e5236';
      ctx.beginPath(); ctx.arc(X, Y, R, 0, 6.3); ctx.fill();
      ctx.fillStyle = 'rgba(160,210,140,.18)'; ctx.beginPath(); ctx.arc(X - R * 0.3, Y - R * 0.3, R * 0.5, 0, 6.3); ctx.fill();
    }
    // sương
    for (var f = 0; f < 4; f++) {
      var fy = ((f * 260 - c.y * 0.3 + t * 12) % 1040 + 1040) % 1040 - 120;
      var fg = ctx.createRadialGradient(c.W * (0.3 + 0.4 * rnd(f, 3)), fy, 10, c.W * (0.3 + 0.4 * rnd(f, 3)), fy, 260);
      fg.addColorStop(0, 'rgba(220,235,230,.20)'); fg.addColorStop(1, 'rgba(220,235,230,0)');
      ctx.fillStyle = fg; ctx.fillRect(0, fy - 260, c.W, 520);
    }
    // vách núi bên trái
    ribbon(ctx, c, road, yBot, yTop, -hw - 2600, -hw - 14);
    ctx.fillStyle = '#7a6a58'; ctx.fill();
    // lớp đá
    ctx.save(); ctx.clip();
    for (var yy = Math.floor(yBot / 46) * 46; yy < yTop; yy += 46) {
      var cxr = road.cxAt(yy), k = 1 / Math.cos(road.thAt(yy));
      for (var j = 0; j < 7; j++) {
        var ox = -hw * k - 34 - j * 44 - rnd(yy, j) * 20, X2 = sx(c, cxr + ox), Y2 = sy(c, yy + rnd(j, yy) * 30);
        var rw = (34 + rnd(yy, j + 3) * 26) * c.S;
        ctx.fillStyle = j % 2 ? '#8a7a66' : '#6c5d4d';
        ctx.beginPath(); ctx.ellipse(X2, Y2, rw, rw * 0.62, rnd(j, yy) * 3, 0, 6.3); ctx.fill();
        ctx.fillStyle = 'rgba(255,240,220,.12)';
        ctx.beginPath(); ctx.ellipse(X2 - rw * 0.2, Y2 - rw * 0.15, rw * 0.5, rw * 0.28, rnd(j, yy) * 3, 0, 6.3); ctx.fill();
        if (rnd(j + 5, yy) > 0.62) { ctx.fillStyle = '#4f7a3f'; ctx.beginPath(); ctx.arc(X2 + rw * 0.4, Y2, rw * 0.35, 0, 6.3); ctx.fill(); }
      }
    }
    ctx.restore();
    // bóng vách đổ lên đường
    ribbon(ctx, c, road, yBot, yTop, -hw - 14, -hw - 4); ctx.fillStyle = '#4a3f33'; ctx.fill();
    // mặt đường
    ribbon(ctx, c, road, yBot, yTop, -hw - 4, hw + 4); ctx.fillStyle = '#4b4d52'; ctx.fill();
    ribbon(ctx, c, road, yBot, yTop, -hw - 4, -hw + 14); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fill();
    // vết vá
    for (yy = Math.floor(yBot / 120) * 120; yy < yTop; yy += 120) {
      if (rnd(yy, 1) < 0.5) continue;
      var lo = (rnd(yy, 2) * 2 - 1) * hw * 0.7, cx3 = road.cxAt(yy) + lo / Math.cos(road.thAt(yy));
      ctx.fillStyle = 'rgba(30,30,34,.35)'; ctx.beginPath();
      ctx.ellipse(sx(c, cx3), sy(c, yy), (14 + rnd(yy, 3) * 20) * c.S, (8 + rnd(yy, 4) * 10) * c.S, rnd(yy, 5) * 3, 0, 6.3); ctx.fill();
    }
    ctx.lineWidth = 3 * c.S; ctx.strokeStyle = '#e8e4d8';
    line(ctx, c, road, yBot, yTop, -hw + 4); ctx.stroke();
    line(ctx, c, road, yBot, yTop, hw - 4); ctx.stroke();
    // vạch giữa: liền ở khúc cua (cấm vượt), đứt ở đoạn thẳng
    ctx.lineWidth = 3 * c.S; ctx.strokeStyle = '#f2c230'; ctx.setLineDash([22 * c.S, 18 * c.S]);
    ctx.lineDashOffset = c.y * c.S;
    line(ctx, c, road, yBot, yTop, 0); ctx.stroke(); ctx.setLineDash([]);
    // lan can bên vực
    ribbon(ctx, c, road, yBot, yTop, hw + 4, hw + 12); ctx.fillStyle = '#d9dde2'; ctx.fill();
    ribbon(ctx, c, road, yBot, yTop, hw + 12, hw + 18); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    for (yy = Math.floor(yBot / 40) * 40; yy < yTop; yy += 40) {
      var cx4 = road.cxAt(yy) + (hw + 8) / Math.cos(road.thAt(yy));
      ctx.fillStyle = (yy / 40) % 2 ? '#d23b32' : '#f4f4f4';
      ctx.fillRect(sx(c, cx4) - 4 * c.S, sy(c, yy) - 4 * c.S, 8 * c.S, 8 * c.S);
    }
    // cột mốc km
    for (yy = Math.floor(yBot / 1000) * 1000; yy < yTop; yy += 1000) {
      if (yy < 200) continue;
      var cx5 = road.cxAt(yy) + (hw + 30) / Math.cos(road.thAt(yy)), X5 = sx(c, cx5), Y5 = sy(c, yy);
      ctx.fillStyle = '#f4f1ea'; rr(ctx, X5 - 9 * c.S, Y5 - 11 * c.S, 18 * c.S, 22 * c.S, 7 * c.S); ctx.fill();
      ctx.fillStyle = '#d23b32'; rr(ctx, X5 - 9 * c.S, Y5 - 11 * c.S, 18 * c.S, 9 * c.S, 6 * c.S); ctx.fill();
    }
    // biển cảnh báo cua gắt
    drawCurveSigns(ctx, c, road, yBot, yTop, hw);
    drawFinish(ctx, c, road, w, 'PHÒNG HỌP');
  };

  function drawCurveSigns(ctx, c, road, yBot, yTop, hw) {
    for (var yy = Math.floor(yBot / 200) * 200; yy < yTop + 200; yy += 200) {
      var d = road.thAt(yy + 260) - road.thAt(yy + 40);
      if (Math.abs(d) < 0.55) continue;
      var cx = road.cxAt(yy) + (-hw - 30) / Math.cos(road.thAt(yy)), X = sx(c, cx), Y = sy(c, yy), s = c.S;
      ctx.save(); ctx.translate(X, Y);
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.moveTo(3 * s, -11 * s); ctx.lineTo(16 * s, 12 * s); ctx.lineTo(-10 * s, 12 * s); ctx.fill();
      ctx.fillStyle = '#f7d21e'; ctx.strokeStyle = '#c4271f'; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(0, -14 * s); ctx.lineTo(14 * s, 10 * s); ctx.lineTo(-14 * s, 10 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#1c1c1c'; ctx.lineWidth = 2.4 * s; ctx.beginPath();
      var sg = d > 0 ? 1 : -1;
      ctx.moveTo(-2 * sg * s, 7 * s); ctx.lineTo(-2 * sg * s, -1 * s); ctx.quadraticCurveTo(-2 * sg * s, -5 * s, 4 * sg * s, -5 * s); ctx.stroke();
      ctx.restore();
    }
  }

  function drawFinish(ctx, c, road, w, label) {
    var y = w.len, X = sx(c, road.cxAt(y)), Y = sy(c, y), s = c.S, hw = w.W / 2;
    if (Y < -200 || Y > c.H + 200) return;
    for (var i = -8; i < 8; i++) for (var j = 0; j < 2; j++) {
      ctx.fillStyle = (i + j) % 2 ? '#111' : '#fff';
      ctx.fillRect(X + i * hw / 8 * s, Y - j * 10 * s, hw / 8 * s + 1, 10 * s + 1);
    }
    // toà nhà đích
    var bw = 220 * s, bh = 120 * s;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(ctx, X - bw / 2 + 10 * s, Y - 90 * s - bh + 10 * s, bw, bh, 10 * s); ctx.fill();
    ctx.fillStyle = label === 'NGÂN HÀNG' ? '#c9a24a' : '#5b6f8a'; rr(ctx, X - bw / 2, Y - 90 * s - bh, bw, bh, 10 * s); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.12)'; rr(ctx, X - bw / 2 + 10 * s, Y - 90 * s - bh + 10 * s, bw - 20 * s, bh - 20 * s, 8 * s); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 ' + (20 * s | 0) + 'px "Be Vietnam Pro",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, X, Y - 90 * s - bh / 2);
  }
  G.drawFinish = drawFinish;

  // ---------- Phố Tết ----------
  G.drawTet = function (ctx, c, sim, t) {
    var w = sim.w, road = w.road, hw = w.W / 2, J = w.junctions, DEAD = root.DS.DEAD;
    var yTop = c.y + c.oy / c.S + 60, yBot = c.y - (c.H - c.oy) / c.S - 60;
    ctx.fillStyle = '#8b4a3a'; ctx.fillRect(0, 0, c.W, c.H);
    // ô mái nhà nền (khu dân cư nhìn từ trên)
    var cell = 64, gx0 = Math.floor((c.x - c.W / 2 / c.S) / cell) - 1, gx1 = gx0 + Math.ceil(c.W / c.S / cell) + 3;
    var gy0 = Math.floor(yBot / cell) - 1, gy1 = Math.ceil(yTop / cell) + 1;
    var roofs = ['#b5523b', '#9c4636', '#c46a45', '#7e5a4a', '#a8a39a', '#8d8a84'];
    for (var gx = gx0; gx <= gx1; gx++) for (var gy = gy0; gy <= gy1; gy++) {
      var X = sx(c, gx * cell), Y = sy(c, (gy + 1) * cell), S = cell * c.S;
      var r1 = rnd(gx, gy);
      ctx.fillStyle = roofs[(r1 * roofs.length) | 0];
      ctx.fillRect(X + 2, Y + 2, S - 4, S - 4);
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(X + 2, Y + S * 0.5, S - 4, S * 0.5 - 2);
      ctx.fillStyle = 'rgba(255,255,255,.10)';
      for (var l = 1; l < 5; l++) ctx.fillRect(X + 2, Y + l * S / 5, S - 4, 1.5);
      if (r1 > 0.72) { // bồn nước inox
        ctx.fillStyle = '#d8dde2'; ctx.beginPath(); ctx.arc(X + S * 0.3, Y + S * 0.35, S * 0.14, 0, 6.3); ctx.fill();
        ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.arc(X + S * 0.3, Y + S * 0.35, S * 0.06, 0, 6.3); ctx.fill();
      }
    }
    // các nhánh ngõ cụt (vẽ trước đường chính)
    for (var j = 0; j < J.length; j++) {
      var a = J[j].y - 40, b = J[j].y + DEAD + 30;
      if (b < yBot || a > yTop) continue;
      drawStreet(ctx, c, road, a, b + 40, hw, J[j].baseX);
      // tường ngõ cụt
      var ye = J[j].y + DEAD, cxe = 2 * J[j].baseX - road.cxAt(ye), Xe = sx(c, cxe), Ye = sy(c, ye), s = c.S;
      ctx.fillStyle = '#6d6a66'; ctx.fillRect(Xe - (hw + 18) * s, Ye - 34 * s, (hw * 2 + 36) * s, 30 * s);
      for (var q = -4; q < 4; q++) { ctx.fillStyle = q % 2 ? '#e8e1d2' : '#cf3a2e'; ctx.fillRect(Xe + q * hw / 4 * s, Ye - 6 * s, hw / 4 * s, 9 * s); }
      ctx.fillStyle = '#fff'; ctx.font = '800 ' + (14 * s | 0) + 'px "Be Vietnam Pro",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('NGÕ CỤT', Xe, Ye - 19 * s);
    }
    drawStreet(ctx, c, road, yBot, yTop, hw);
    // mai trên vỉa hè + dây lồng đèn ngang đường
    for (var yy = Math.floor(yBot / 150) * 150; yy < yTop; yy += 150) {
      if (inJ(J, yy, DEAD)) continue;
      var cx = road.cxAt(yy), k = 1 / Math.cos(road.thAt(yy));
      for (var sd = -1; sd <= 1; sd += 2) {
        var X2 = sx(c, cx + sd * (hw + 22) * k), Y2 = sy(c, yy + rnd(yy, sd) * 40);
        drawBlossom(ctx, X2, Y2, (13 + rnd(sd, yy) * 5) * c.S, rnd(yy, sd + 4) > 0.55 ? 'dao' : 'mai', yy * 7 + sd);
      }
    }
    for (yy = Math.floor(yBot / 300) * 300 + 150; yy < yTop; yy += 300) {
      if (inJ(J, yy, DEAD)) continue;
      var cx6 = road.cxAt(yy), k6 = 1 / Math.cos(road.thAt(yy)), Y6 = sy(c, yy);
      var xa = sx(c, cx6 - (hw + 26) * k6), xb = sx(c, cx6 + (hw + 26) * k6), sag = 16 * c.S;
      ctx.strokeStyle = 'rgba(40,20,10,.6)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(xa, Y6); ctx.quadraticCurveTo((xa + xb) / 2, Y6 + sag * 2, xb, Y6); ctx.stroke();
      for (var n = 1; n < 8; n++) {
        var u = n / 8, LX = xa + (xb - xa) * u, LY = Y6 + 4 * sag * u * (1 - u) + Math.sin(t * 2 + n) * 1.5;
        drawLantern(ctx, LX, LY, 6.5 * c.S);
      }
    }
    // biển chỉ đường trước mỗi ngã ba
    for (j = 0; j < J.length; j++) {
      var ys = J[j].y - 230;
      if (ys < yBot - 100 || ys > yTop + 100) continue;
      drawSign(ctx, c, road, ys, hw, J[j]);
    }
    drawFinish(ctx, c, road, w, 'NGÂN HÀNG');
  };
  function inJ(J, y, DEAD) { for (var j = 0; j < J.length; j++) if (y > J[j].y - 130 && y < J[j].y + DEAD + 90) return true; return false; }

  function drawStreet(ctx, c, road, y0, y1, hw, mirror) {
    ribbon(ctx, c, road, y0, y1, -hw - 30, hw + 30, mirror); ctx.fillStyle = '#c9bfae'; ctx.fill();
    ribbon(ctx, c, road, y0, y1, -hw - 2, hw + 2, mirror); ctx.fillStyle = '#9e9e9e'; ctx.fill();
    ribbon(ctx, c, road, y0, y1, -hw, hw, mirror); ctx.fillStyle = '#55575c'; ctx.fill();
    ctx.lineWidth = 2 * c.S; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.setLineDash([16 * c.S, 22 * c.S]); ctx.lineDashOffset = 0;
    line(ctx, c, road, y0, y1, 0, mirror); ctx.stroke(); ctx.setLineDash([]);
  }

  function drawBlossom(ctx, X, Y, R, kind, seed) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(X + R * 0.25, Y + R * 0.3, R, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#5a3a24'; ctx.beginPath(); ctx.arc(X, Y, R * 0.92, 0, 6.3); ctx.fill();
    var col = kind === 'mai' ? ['#ffd21f', '#ffbf00', '#fff07a'] : ['#ff9ab8', '#f7739a', '#ffd0de'];
    for (var i = 0; i < 16; i++) {
      var a = rnd(seed, i) * 6.28, d = Math.sqrt(rnd(i, seed)) * R * 0.85;
      ctx.fillStyle = col[i % 3]; ctx.beginPath(); ctx.arc(X + Math.cos(a) * d, Y + Math.sin(a) * d, R * 0.2, 0, 6.3); ctx.fill();
    }
  }
  G.drawBlossom = drawBlossom;
  function drawLantern(ctx, X, Y, R) {
    ctx.fillStyle = '#d81f26'; ctx.beginPath(); ctx.ellipse(X, Y + R, R * 0.8, R, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#ffcf3a'; ctx.fillRect(X - R * 0.45, Y, R * 0.9, R * 0.25); ctx.fillRect(X - R * 0.45, Y + R * 1.8, R * 0.9, R * 0.25);
    ctx.fillStyle = 'rgba(255,240,180,.35)'; ctx.beginPath(); ctx.ellipse(X - R * 0.25, Y + R * 0.8, R * 0.22, R * 0.5, 0, 0, 6.3); ctx.fill();
  }
  function drawSign(ctx, c, road, y, hw, J) {
    var s = c.S, cx = road.cxAt(y), X = sx(c, cx), Y = sy(c, y);
    var bw = Math.min(c.W - 16, 300 * s), bh = 46 * s;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(ctx, X - bw / 2 + 4, Y - bh / 2 + 5, bw, bh, 8 * s); ctx.fill();
    ctx.fillStyle = '#1d5fb0'; rr(ctx, X - bw / 2, Y - bh / 2, bw, bh, 8 * s); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * s; rr(ctx, X - bw / 2 + 4 * s, Y - bh / 2 + 4 * s, bw - 8 * s, bh - 8 * s, 6 * s); ctx.stroke();
    var left = J.side < 0 ? J.name : J.other, right = J.side < 0 ? J.other : J.name;
    ctx.fillStyle = '#fff'; ctx.font = '800 ' + (13 * s | 0) + 'px "Be Vietnam Pro",sans-serif'; ctx.textBaseline = 'middle';
    ctx.textAlign = 'left'; ctx.fillText('← ' + left, X - bw / 2 + 12 * s, Y);
    ctx.textAlign = 'right'; ctx.fillText(right + ' →', X + bw / 2 - 12 * s, Y);
  }

  // ---------- Xe ----------
  G.drawVehicle = function (ctx, c, v, t) {
    var X = sx(c, v.x), Y = sy(c, v.y), s = c.S;
    if (Y < -120 || Y > c.H + 120) return;
    ctx.save(); ctx.translate(X, Y); ctx.rotate(v.th + (v.dir < 0 ? Math.PI : 0));
    var L = v.len * s, Wd = v.wid * s, hue = v.hue;
    ctx.fillStyle = 'rgba(0,0,0,.32)'; rr(ctx, -Wd / 2 + 4 * s, -L / 2 + 6 * s, Wd, L, 6 * s); ctx.fill();
    if (v.kind === 'truck') {
      ctx.fillStyle = 'hsl(' + hue + ',45%,42%)'; rr(ctx, -Wd / 2, -L / 2, Wd, L * 0.26, 5 * s); ctx.fill();
      ctx.fillStyle = '#9fd0ea'; ctx.fillRect(-Wd / 2 + 3 * s, -L / 2 + 3 * s, Wd - 6 * s, L * 0.07);
      ctx.fillStyle = '#d9d3c4'; rr(ctx, -Wd / 2 - 1 * s, -L / 2 + L * 0.28, Wd + 2 * s, L * 0.72, 3 * s); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1;
      for (var i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-Wd / 2, -L / 2 + L * 0.28 + i * L * 0.12); ctx.lineTo(Wd / 2, -L / 2 + L * 0.28 + i * L * 0.12); ctx.stroke(); }
    } else if (v.kind === 'bus') {
      ctx.fillStyle = 'hsl(' + (hue % 2 ? 140 : 205) + ',55%,40%)'; rr(ctx, -Wd / 2, -L / 2, Wd, L, 7 * s); ctx.fill();
      ctx.fillStyle = '#f1efe8'; rr(ctx, -Wd / 2 + 3 * s, -L / 2 + 10 * s, Wd - 6 * s, L - 16 * s, 4 * s); ctx.fill();
      ctx.fillStyle = '#9fd0ea'; ctx.fillRect(-Wd / 2 + 3 * s, -L / 2 + 2 * s, Wd - 6 * s, 7 * s);
      ctx.fillStyle = '#8b9096'; for (i = 0; i < 3; i++) ctx.fillRect(-6 * s, -L / 2 + 22 * s + i * 22 * s, 12 * s, 10 * s);
    } else if (v.kind === 'car') {
      ctx.fillStyle = 'hsl(' + hue + ',60%,48%)'; rr(ctx, -Wd / 2, -L / 2, Wd, L, 9 * s); ctx.fill();
      ctx.fillStyle = '#2b3a48'; rr(ctx, -Wd / 2 + 3 * s, -L / 2 + 12 * s, Wd - 6 * s, L * 0.5, 5 * s); ctx.fill();
      ctx.fillStyle = 'hsl(' + hue + ',60%,58%)'; rr(ctx, -Wd / 2 + 4 * s, -L / 2 + 18 * s, Wd - 8 * s, L * 0.3, 4 * s); ctx.fill();
      ctx.fillStyle = '#fff6c4'; ctx.fillRect(-Wd / 2 + 2 * s, -L / 2, 6 * s, 3 * s); ctx.fillRect(Wd / 2 - 8 * s, -L / 2, 6 * s, 3 * s);
    } else {
      // xe máy (moto / mai / dao)
      ctx.fillStyle = '#222'; rr(ctx, -3 * s, -L / 2, 6 * s, L, 3 * s); ctx.fill();
      ctx.fillStyle = 'hsl(' + hue + ',55%,45%)'; rr(ctx, -6 * s, -L / 2 + 6 * s, 12 * s, L * 0.55, 5 * s); ctx.fill();
      ctx.fillStyle = 'hsl(' + ((hue + 120) % 360) + ',50%,50%)'; ctx.beginPath(); ctx.arc(0, -2 * s, 6.5 * s, 0, 6.3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(-2 * s, -4 * s, 2.5 * s, 0, 6.3); ctx.fill();
      if (v.kind === 'mai' || v.kind === 'dao') {
        ctx.restore(); ctx.save(); ctx.translate(X, Y); ctx.rotate(v.th);
        drawBlossom(ctx, 0, 10 * s, v.wid / 2 * s, v.kind, v.id);
      }
    }
    ctx.restore();
    if (v.honk > 0 && v.dir < 0) {
      ctx.fillStyle = '#fff'; ctx.font = '800 ' + (12 * s | 0) + 'px "Be Vietnam Pro",sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Bíp!', X, Y + v.len / 2 * s + 14 * s);
    }
  };

  G.drawRock = function (ctx, c, x, y, r, rot) {
    var X = sx(c, x), Y = sy(c, y), s = c.S;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(X + 4 * s, Y + 5 * s, r * s, r * 0.8 * s, 0, 0, 6.3); ctx.fill();
    ctx.save(); ctx.translate(X, Y); ctx.rotate(rot);
    ctx.fillStyle = '#8c7f70'; ctx.beginPath();
    for (var i = 0; i < 7; i++) { var a = i / 7 * 6.28, d = r * s * (0.8 + 0.25 * rnd(i, r)); ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(-r * 0.3 * s, -r * 0.3 * s, r * 0.4 * s, 0, 6.3); ctx.fill();
    ctx.restore();
    for (var k = 0; k < 4; k++) { ctx.fillStyle = '#6f6458'; ctx.beginPath(); ctx.arc(X + (rnd(k, x) - 0.5) * r * 3 * s, Y + (rnd(x, k) - 0.5) * r * 3 * s, 2.5 * s, 0, 6.3); ctx.fill(); }
  };
  G.drawPot = function (ctx, c, x, y, r) {
    var X = sx(c, x), Y = sy(c, y), s = c.S;
    ctx.fillStyle = '#2c2c30'; ctx.beginPath(); ctx.ellipse(X, Y, r * s, r * 0.7 * s, 0.3, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(X, Y + 1, r * s, r * 0.7 * s, 0.3, 0.2, 2.8); ctx.stroke();
  };

  // ---------- Người chơi + sếp ----------
  G.drawPlayer = function (ctx, c, p, t, state) {
    var X = sx(c, p.x), Y = sy(c, p.y), s = c.S;
    ctx.save(); ctx.translate(X, Y); ctx.rotate(p.phi);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(ctx, -7 * s, -22 * s, 18 * s, 48 * s, 8 * s); ctx.fill();
    // xe
    ctx.fillStyle = '#1b1b1b'; rr(ctx, -3.5 * s, -24 * s, 7 * s, 48 * s, 3 * s); ctx.fill();
    ctx.fillStyle = '#e1262c'; rr(ctx, -8 * s, -14 * s, 16 * s, 30 * s, 7 * s); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; rr(ctx, -6 * s, -12 * s, 4 * s, 24 * s, 2 * s); ctx.fill();
    ctx.strokeStyle = '#333'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(-13 * s, -15 * s); ctx.lineTo(13 * s, -15 * s); ctx.stroke();
    ctx.fillStyle = '#fff6c4'; ctx.beginPath(); ctx.arc(0, -22 * s, 3 * s, 0, 6.3); ctx.fill();
    // người lái (mũ bảo hiểm xanh)
    ctx.fillStyle = '#2f6f4f'; rr(ctx, -9 * s, -10 * s, 18 * s, 12 * s, 6 * s); ctx.fill();
    ctx.fillStyle = '#ffcc33'; ctx.beginPath(); ctx.arc(0, -8 * s, 7 * s, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(-2.5 * s, -10.5 * s, 2.5 * s, 0, 6.3); ctx.fill();
    // sếp
    var lean = state === 'fall' ? p.lean * 1.6 : p.lean;
    ctx.save(); ctx.translate(lean * 11 * s, 9 * s); ctx.rotate(lean * 0.55);
    ctx.fillStyle = '#26314a'; rr(ctx, -11 * s, -4 * s, 22 * s, 14 * s, 7 * s); ctx.fill();         // vai áo vest
    ctx.fillStyle = '#26314a'; rr(ctx, -13 * s + (lean < 0 ? -3 * s * Math.abs(lean) : 0), -12 * s, 5 * s, 12 * s, 2.5 * s); ctx.fill(); // tay
    rr(ctx, 8 * s + (lean > 0 ? 3 * s * lean : 0), -12 * s, 5 * s, 12 * s, 2.5 * s); ctx.fill();
    ctx.fillStyle = '#c8202a'; ctx.beginPath(); ctx.moveTo(-2 * s, -2 * s); ctx.lineTo(2 * s, -2 * s); ctx.lineTo(0, 8 * s); ctx.fill(); // cà vạt
    ctx.fillStyle = '#f1c39a'; ctx.beginPath(); ctx.arc(0, 1 * s, 7.5 * s, 0, 6.3); ctx.fill();       // đầu hói
    ctx.fillStyle = '#3b2c22'; ctx.beginPath(); ctx.arc(0, 1 * s, 7.5 * s, 0.1, 3.04); ctx.lineTo(-6 * s, 2 * s); ctx.arc(0, 1 * s, 5.5 * s, 3.04, 0.1, true); ctx.fill(); // vành tóc
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-2 * s, -2 * s, 3 * s, 2 * s, -0.5, 0, 6.3); ctx.fill(); // đầu bóng
    ctx.strokeStyle = '#111'; ctx.lineWidth = 1.4 * s; ctx.beginPath(); ctx.moveTo(-6 * s, -4.5 * s); ctx.lineTo(6 * s, -4.5 * s); ctx.stroke(); // gọng kính
    ctx.restore();
    ctx.restore();
    // bong bóng lời sếp
    var al = Math.abs(p.lean);
    if (state === 'play' && al > 0.5) {
      var txt = al > 0.8 ? 'ÁÁÁ!!' : al > 0.65 ? 'Chậm thôi!' : 'Ê ê...';
      bubble(ctx, X + 26 * s, Y - 30 * s, txt, s, al > 0.8);
    }
  };
  function bubble(ctx, X, Y, txt, s, hot) {
    ctx.font = '800 ' + (13 * s | 0) + 'px "Be Vietnam Pro",sans-serif';
    var w = ctx.measureText(txt).width + 14 * s, h = 22 * s;
    ctx.fillStyle = hot ? '#ffe1dc' : '#fff'; rr(ctx, X, Y - h, w, h, 8 * s); ctx.fill();
    ctx.beginPath(); ctx.moveTo(X + 6 * s, Y - 1); ctx.lineTo(X - 4 * s, Y + 7 * s); ctx.lineTo(X + 14 * s, Y - 1); ctx.fill();
    ctx.fillStyle = hot ? '#b3201b' : '#222'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, X + 7 * s, Y - h / 2);
  }
  G.bubble = bubble;

  root.GFX = G;
})(window);
