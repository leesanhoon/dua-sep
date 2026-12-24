// Đưa Sếp Đi Họp — thế giới 3D (Three.js), góc nhìn sau lưng.
(function (root) {
  'use strict';
  var THREE = root.THREE, DS = root.DS;
  var G = {};
  var R3, scene, camera, hemi, sun, floor;
  var worlds = [], cur = null, tmpC = new THREE.Color(), tmpV = new THREE.Vector3();
  var BOX = new THREE.BoxGeometry(1, 1, 1);
  var SPH = new THREE.IcosahedronGeometry(1, 2);
  var LOWSPH = new THREE.IcosahedronGeometry(1, 1);
  var ROCK = new THREE.IcosahedronGeometry(1, 0);
  var CONE = new THREE.ConeGeometry(1, 1, 7); CONE.translate(0, 0.5, 0);
  var CYL = new THREE.CylinderGeometry(1, 1, 1, 8); CYL.translate(0, 0.5, 0);
  var WHEEL = new THREE.CylinderGeometry(1, 1, 1, 12); WHEEL.rotateZ(Math.PI / 2);
  var DISC = new THREE.CircleGeometry(1, 14); DISC.rotateX(-Math.PI / 2);
  var PLANE = new THREE.PlaneGeometry(1, 1);
  var mats = {};
  function M(col) { return mats[col] || (mats[col] = new THREE.MeshLambertMaterial({ color: col })); }
  var dummy = new THREE.Object3D();
  function rnd(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
  var FONT = '"Be Vietnam Pro",sans-serif';

  // ---------- init ----------
  G.init = function (canvas) {
    var dpr = window.devicePixelRatio || 1;
    R3 = new THREE.WebGLRenderer({ canvas: canvas, antialias: dpr < 2, powerPreference: 'high-performance' });
    R3.setPixelRatio(Math.min(dpr, 1.6));
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(80, 0.5, 3, 6000);
    hemi = new THREE.HemisphereLight(0xe6f0ff, 0x56604a, 2.1); scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff0d8, 2.0); sun.position.set(-0.45, 1, 0.3); scene.add(sun);
    floor = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.MeshLambertMaterial({ color: 0x2d4a33 }));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    scene.fog = new THREE.Fog(0x9fb6b0, 600, 3200);
    G.player = buildPlayer(); scene.add(G.player.root);
    G.ready = true;
  };
  var pace = null; // tự chỉnh độ nét theo tốc độ thật của máy (pace.js)
  G.pace = function (dt) { if (!pace) pace = PACE({ get: function () { return R3.getPixelRatio(); }, set: function (k) { R3.setPixelRatio(k); } }); pace.tick(document.hidden ? 1 : dt); };
  G.resize = function (w, h) {
    R3.setSize(w, h, true);
    camera.aspect = w / h;
    var vf = 2 * Math.atan(Math.tan(26 * Math.PI / 180) / camera.aspect) * 180 / Math.PI;
    G.baseFov = Math.max(58, Math.min(92, vf));
    camera.fov = G.baseFov; camera.updateProjectionMatrix();
  };

  // ---------- textures ----------
  function ctex(w, h, draw, rep) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(8, R3.capabilities.getMaxAnisotropy());
    return t;
  }
  function roadTex(hw, theme) {
    return ctex(256, 512, function (g, w, h) {
      g.fillStyle = theme === 'tet' ? '#5d5f64' : '#4e5055'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 3500; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      for (i = 0; i < 6; i++) { g.fillStyle = 'rgba(25,25,28,.25)'; g.beginPath(); g.ellipse(40 + Math.random() * (w - 80), 40 + Math.random() * (h - 80), 8 + Math.random() * 20, 10 + Math.random() * 28, 0, 0, 6.3); g.fill(); }
      var full = 2 * hw + 8, u = function (o) { return (o + hw + 4) / full * w; };
      g.fillStyle = '#ece8dc';
      g.fillRect(u(-hw + 2), 0, 3.5 / full * w + 1, h); g.fillRect(u(hw - 5.5), 0, 3.5 / full * w + 1, h);
      g.fillStyle = theme === 'tet' ? '#f2f2ec' : '#f2c230';
      for (var y = 0; y < h; y += h / 3) g.fillRect(u(-1.8), y, 3.6 / full * w + 1, h / 3 * 0.55);
    }, true);
  }
  function rockTex() {
    return ctex(256, 256, function (g, w, h) {
      g.fillStyle = '#7d6c59'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 70; i++) { g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,240,220' : '40,30,20') + ',' + (0.06 + Math.random() * 0.1) + ')'; g.fillRect(Math.random() * w, 0, 2 + Math.random() * 7, h); }
      for (i = 0; i < 110; i++) { g.fillStyle = 'rgba(30,22,16,' + (0.1 + Math.random() * 0.22) + ')'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 3 + Math.random() * 9, 6 + Math.random() * 22, 0, 0, 6.3); g.fill(); }
      for (i = 0; i < 45; i++) { g.fillStyle = 'rgba(72,112,56,' + (0.3 + Math.random() * 0.4) + ')'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 3 + Math.random() * 9, 0, 6.3); g.fill(); }
    }, true);
  }
  function railTex() {
    return ctex(32, 128, function (g, w, h) {
      g.fillStyle = '#eef0f2'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#d23b32'; g.fillRect(0, 0, w, h / 2);
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(w * 0.55, 0, w * 0.12, h);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, w * 0.12, h);
    }, true);
  }
  function facadeTex() {
    return ctex(128, 256, function (g, w, h) {
      g.fillStyle = '#f4efe6'; g.fillRect(0, 0, w, h);
      for (var f = 0; f < 4; f++) {
        var y = 14 + f * 52;
        g.fillStyle = '#3d4a5a'; g.fillRect(16, y, 40, 30); g.fillRect(72, y, 40, 30);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(18, y + 2, 12, 26); g.fillRect(74, y + 2, 12, 26);
        g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(8, y + 36, w - 16, 4);
      }
      g.fillStyle = '#5a4a3a'; g.fillRect(20, h - 44, w - 40, 44);
      g.fillStyle = '#e8b04a'; g.fillRect(20, h - 44, w - 40, 3);
    });
  }
  function textTex(w, h, bg, fg, parts, size, border) {
    return ctex(w, h, function (g) {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      if (border) { g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24); }
      g.fillStyle = fg; g.textBaseline = 'middle';
      // chữ tự thu nhỏ cho vừa ô (mỗi phần có tối đa w/phần số phần)
      var maxW = w / parts.length - 40;
      for (var i = 0; i < parts.length; i++) {
        var fs = size; g.font = '800 ' + fs + 'px ' + FONT;
        while (g.measureText(parts[i][0]).width > maxW && fs > 20) { fs -= 2; g.font = '800 ' + fs + 'px ' + FONT; }
        g.textAlign = parts[i][2] || 'center'; g.fillText(parts[i][0], parts[i][1] * w, h / 2 + 4);
      }
      if (parts.length === 2) { g.fillStyle = fg; g.fillRect(w / 2 - 3, 24, 6, h - 48); }
    });
  }
  var _curveTex = {};
  function curveTex(dir) {
    if (_curveTex[dir]) return _curveTex[dir];
    return _curveTex[dir] = ctex(128, 128, function (g) {
      g.fillStyle = '#c4271f'; g.beginPath(); g.moveTo(64, 6); g.lineTo(124, 116); g.lineTo(4, 116); g.closePath(); g.fill();
      g.fillStyle = '#f7d21e'; g.beginPath(); g.moveTo(64, 26); g.lineTo(106, 104); g.lineTo(22, 104); g.closePath(); g.fill();
      g.strokeStyle = '#1c1c1c'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath();
      g.moveTo(64 - 8 * dir, 96); g.lineTo(64 - 8 * dir, 70); g.quadraticCurveTo(64 - 8 * dir, 54, 64 + 14 * dir, 54); g.stroke();
      g.fillStyle = '#1c1c1c'; g.beginPath(); g.moveTo(64 + 24 * dir, 54); g.lineTo(64 + 10 * dir, 44); g.lineTo(64 + 10 * dir, 64); g.fill();
    });
  }
  var shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false });

  // ---------- geometry along the road ----------
  function at(road, y, off, mirror) {
    var cx = road.cxAt(y), th = road.thAt(y);
    if (mirror !== undefined) { cx = 2 * mirror - cx; th = -th; }
    return { x: cx + off / Math.cos(th), z: -y, ry: -th };
  }
  function ribbonGeo(road, y0, y1, off0, off1, h0, h1, o) {
    o = o || {};
    var st = o.step || 8, n = Math.max(2, Math.ceil((y1 - y0) / st) + 1), vs = o.v || 240;
    var pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
    var u0 = o.u0 || 0, u1 = o.u1 === undefined ? 1 : o.u1;
    for (var i = 0; i < n; i++) {
      var y = Math.min(y1, y0 + i * st), cx = road.cxAt(y), th = road.thAt(y);
      if (o.mirror !== undefined) { cx = 2 * o.mirror - cx; th = -th; }
      var k = 1 / Math.cos(th);
      pos[i * 6] = cx + off0 * k; pos[i * 6 + 1] = h0; pos[i * 6 + 2] = -y;
      pos[i * 6 + 3] = cx + off1 * k; pos[i * 6 + 4] = h1; pos[i * 6 + 5] = -y;
      uv[i * 4] = u0; uv[i * 4 + 1] = y / vs; uv[i * 4 + 2] = u1; uv[i * 4 + 3] = y / vs;
      if (i < n - 1) { var a = i * 2, b = a + 1, c = a + 2, d = a + 3; if (o.flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // Chia dải dài thành từng khúc 600 để camera chỉ vẽ khúc nằm trong tầm nhìn (frustum culling).
  var CH = 600;
  function addRibbon(W, y0, y1, off0, off1, h0, h1, mat, o) {
    for (var a = y0; a < y1; a += CH) {
      var g = ribbonGeo(W.w.road, a, Math.min(y1, a + CH + 2), off0, off1, h0, h1, o); W.disp.push(g);
      W.grp.add(new THREE.Mesh(g, mat));
    }
  }
  function texMat(W, t, extra) {
    W.disp.push(t);
    var m = new THREE.MeshLambertMaterial(Object.assign({ map: t }, extra || {})); W.disp.push(m); return m;
  }
  function inst(W, geo, mat, list) {
    if (!list.length) return null;
    var buckets = {};
    for (var b = 0; b < list.length; b++) { var key = Math.floor(-list[b].z / CH); (buckets[key] || (buckets[key] = [])).push(list[b]); }
    for (var k in buckets) inst1(W, geo, mat, buckets[k]);
  }
  function inst1(W, geo, mat, list) {
    var im = new THREE.InstancedMesh(geo, mat, list.length);
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      dummy.position.set(a.x, a.y, a.z); dummy.rotation.set(a.rx || 0, a.ry || 0, a.rz || 0); dummy.scale.set(a.sx, a.sy, a.sz);
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
      if (a.col !== undefined) im.setColorAt(i, tmpC.set(a.col));
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    W.grp.add(im); return im;
  }
  function place(W, obj, p, h) { obj.position.set(p.x, h || 0, p.z); obj.rotation.y = p.ry; W.grp.add(obj); return obj; }
  function signPlane(W, tex, w, h) {
    var m = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, fog: true }); W.disp.push(m);
    var pl = new THREE.Mesh(PLANE, m); pl.scale.set(w, h, 1); return pl;
  }

  // ---------- Đèo ----------
  function buildDeo(W) {
    var w = W.w, road = w.road, hw = w.W / 2, y0 = -900, y1 = w.len + 1800, i, y, p;
    W.env = { fog: 0xa9bdb6, near: 500, far: 3000, floorY: -380, floorCol: 0x2f4c35, hemi: 2.1, sun: 2.0 };
    addRibbon(W, y0, y1, -hw - 4, hw + 4, 0, 0, texMat(W, roadTex(hw, 'deo')));
    addRibbon(W, y0, y1, -hw - 18, -hw - 4, 0.3, 0.3, M('#5b4c3e'));
    var rk = texMat(W, rockTex());
    addRibbon(W, y0, y1, -hw - 18, -hw - 48, 0, 270, rk, { flip: true, u0: 0, u1: 2, v: 170 });
    addRibbon(W, y0, y1, -hw - 1600, -hw - 48, 270, 270, M('#4f6d3b'));
    var rail = texMat(W, railTex(), { side: THREE.DoubleSide });
    addRibbon(W, y0, y1, hw + 8, hw + 8, 0, 15, rail, { u0: 0, u1: 1, v: 80 });
    addRibbon(W, y0, y1, hw + 4, hw + 10, 0.2, 0.2, M('#6e6a62'));
    addRibbon(W, y0, y1, hw + 10, hw + 320, 0, -385, rk, { u0: 0, u1: 3, v: 170 });
    // cây dưới thung lũng + trên vách
    var trees = [], greens = ['#2f5f39', '#3a6d40', '#2a5233', '#46773f', '#335c2f'];
    for (y = y0; y < y1; y += 30) {
      for (i = 0; i < 2; i++) {
        var r = rnd(y, i), off = hw + 330 + r * 1500; p = at(road, y + rnd(i, y) * 30, off);
        var s = 18 + rnd(y + 3, i) * 18;
        trees.push({ x: p.x, y: -385, z: p.z, sx: s, sy: s * (2.6 + r), sz: s, col: greens[(rnd(i, y + 7) * 5) | 0] });
      }
      if (rnd(y, 9) < 0.7) {
        p = at(road, y, -hw - 90 - rnd(y, 11) * 1200); s = 16 + rnd(y, 12) * 16;
        trees.push({ x: p.x, y: 270, z: p.z, sx: s, sy: s * 2.8, sz: s, col: greens[(rnd(y, 13) * 5) | 0] });
      }
    }
    if (A) {
      // cụm thông thật: mỗi cụm 5 cây, cao ~ s*2.8
      var pin = trees.map(function (t) { return { x: t.x, y: t.y, z: t.z, sx: t.sy * 1.1, sy: t.sy, sz: t.sy * 1.1, ry: rnd(t.x, t.z) * 6.28, col: tmpC.set(t.col).lerp(new THREE.Color(1, 1, 1), 0.55).getHex() }; });
      // thưa bớt (mỗi cụm đã có 5 cây)
      // gần đường: cụm thông thật; xa: hình nón (nhìn xa giống nhau, rẻ hơn nhiều)
      var near = [], far = [];
      trees.forEach(function (t, k) {
        var d = Math.abs(t.x - road.cxAt(-t.z));
        if (d < 750) { if (k % 2 === 0) near.push(pin[k]); } else far.push(t);
      });
      inst(W, A.pines, VMAT, near); inst(W, CONE, M('#ffffff'), far);
    } else inst(W, CONE, M('#ffffff'), trees);
    var mts = [];
    for (y = y0; y < y1 + 2000; y += 650) {
      p = at(road, y, hw + 2200 + rnd(y, 1) * 900); var R = 500 + rnd(y, 2) * 400;
      mts.push({ x: p.x, y: -400, z: p.z, sx: R, sy: 700 + rnd(y, 3) * 600, sz: R, col: rnd(y, 4) < 0.5 ? '#5f7f77' : '#6c8a80' });
    }
    inst(W, CONE, M('#ffffff'), mts);
    // biển cua gắt
    for (y = 200; y < w.len; y += 200) {
      var d = road.thAt(y + 260) - road.thAt(y + 40);
      if (Math.abs(d) < 0.55) continue;
      p = at(road, y, -hw - 28);
      var grp = new THREE.Group();
      var post = new THREE.Mesh(CYL, M('#9aa0a6')); post.scale.set(1.6, 34, 1.6); grp.add(post);
      var sg = signPlane(W, curveTex(d > 0 ? 1 : -1), 30, 30); sg.position.y = 46; grp.add(sg);
      place(W, grp, p);
    }
    buildHazards(W);
    buildFinish(W, 'PHÒNG HỌP', '#5b6f8a');
  }

  function buildHazards(W) {
    var w = W.w, road = w.road, list = [], i, p;
    for (i = 0; i < w.rocks.length; i++) {
      var rk = w.rocks[i]; p = at(road, rk.y, rk.lo);
      list.push({ x: p.x, y: rk.r * 0.55, z: p.z, sx: rk.r * 1.15, sy: rk.r * 0.9, sz: rk.r, ry: rk.rot, rx: rk.rot * 0.7, col: '#8c7f70' });
      for (var k = 0; k < 4; k++) list.push({ x: p.x + (rnd(k, i) - 0.5) * rk.r * 3, y: 2, z: p.z + (rnd(i, k) - 0.5) * rk.r * 3, sx: 3, sy: 2.5, sz: 3, col: '#6f6458' });
    }
    if (A) {
      var big = [], small = [];
      for (i = 0; i < w.rocks.length; i++) {
        var rq = w.rocks[i], pq = at(road, rq.y, rq.lo);
        big.push({ x: pq.x, y: 0, z: pq.z, sx: rq.r * 1.9, sy: rq.r * 1.9, sz: rq.r * 1.9, ry: rq.rot * 3, col: 0xd8cfc4 });
        for (var k2 = 0; k2 < 3; k2++) small.push({ x: pq.x + (rnd(k2, i) - 0.5) * rq.r * 3.2, y: 0, z: pq.z + (rnd(i, k2) - 0.5) * rq.r * 3.2, sx: 5, sy: 5, sz: 5, ry: k2 * 2, col: 0xc7bdb0 });
      }
      inst(W, A.rock, VMAT, big.concat(small));
    } else inst(W, ROCK, M('#ffffff'), list);
    var pots = [];
    for (i = 0; i < w.pots.length; i++) { var pt = w.pots[i]; p = at(road, pt.y, pt.lo); pots.push({ x: p.x, y: 0.4, z: p.z, sx: pt.r, sy: 1, sz: pt.r * 0.75, ry: p.ry + 0.3 }); }
    inst(W, DISC, M('#26262a'), pots);
  }

  function buildFinish(W, label, col) {
    var w = W.w, road = w.road, hw = w.W / 2, p = at(road, w.len, 0);
    var ck = ctex(256, 32, function (g) { for (var i = 0; i < 16; i++) for (var j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(i * 16, j * 16, 16, 16); } });
    var gm = new THREE.Group();
    var line = new THREE.Mesh(PLANE, texMat(W, ck)); line.rotation.x = -Math.PI / 2; line.scale.set(2 * hw, 18, 1); line.position.y = 0.5; gm.add(line);
    var postM = M('#e8e4d8');
    [-1, 1].forEach(function (s) { var po = new THREE.Mesh(BOX, postM); po.scale.set(8, 120, 8); po.position.set(s * (hw + 10), 60, 0); gm.add(po); });
    var ban = signPlane(W, textTex(1024, 160, '#c8202a', '#ffd447', [[label, 0.5]], 96, '#ffd447'), 2 * hw + 28, 34); ban.position.y = 112; gm.add(ban);
    place(W, gm, p);
    var b = at(road, w.len + 360, 0), bld = new THREE.Group();
    var body = new THREE.Mesh(BOX, M(col)); body.scale.set(2 * hw + 260, 240, 160); body.position.y = 120; bld.add(body);
    var top = new THREE.Mesh(BOX, M('#e9e2d0')); top.scale.set(2 * hw + 280, 14, 170); top.position.y = 246; bld.add(top);
    for (var i = -3; i <= 3; i++) { var c = new THREE.Mesh(CYL, M('#efe9dc')); c.scale.set(7, 150, 7); c.position.set(i * 46, 0, 92); bld.add(c); }
    var lab = signPlane(W, textTex(1024, 180, '#1d2a3f', '#ffd447', [[label, 0.5]], 110), 2 * hw + 40, 46); lab.position.set(0, 186, 82); bld.add(lab);
    place(W, bld, b);
  }

  // ---------- Phố Tết ----------
  var SHOPS = ['TIỆM VÀNG', 'BÁNH CHƯNG', 'HOA TẾT', 'CÀ PHÊ', 'PHỞ BÒ', 'MỨT TẾT', 'LÌ XÌ', 'QUẦN ÁO TẾT'];
  function buildTet(W) {
    var w = W.w, road = w.road, hw = w.W / 2, J = w.junctions, DEAD = DS.DEAD, y0 = -900, y1 = w.len + 1600, i, j, y, p;
    W.env = { fog: 0xe9cfa8, near: 700, far: 3000, floorY: -0.5, floorCol: 0x9b8a74, hemi: 2.0, sun: 2.2 };
    var rt = texMat(W, roadTex(hw, 'tet')), side = M('#cdbfa8'), curb = M('#a29c92');
    addRibbon(W, y0, y1, -hw, hw, 0, 0, rt);
    // vỉa hè chính: chia đoạn, chừa lối vào nhánh
    function zones(sideSign) {
      var out = [], s = y0;
      for (var q = 0; q < J.length; q++) { if (-J[q].side === sideSign) { out.push([s, J[q].y - 6]); s = J[q].y + DEAD + 10; } }
      out.push([s, y1]); return out;
    }
    [-1, 1].forEach(function (sg) {
      zones(sg).forEach(function (zn) {
        if (zn[1] - zn[0] < 10) return;
        if (sg < 0) { addRibbon(W, zn[0], zn[1], -hw - 34, -hw - 2, 2.5, 2.5, side); addRibbon(W, zn[0], zn[1], -hw - 2, -hw - 2, 0, 2.5, curb, { flip: true }); }
        else { addRibbon(W, zn[0], zn[1], hw + 2, hw + 34, 2.5, 2.5, side); addRibbon(W, zn[0], zn[1], hw + 2, hw + 2, 0, 2.5, curb); }
      });
    });
    // nhánh ngõ cụt
    var brMat = texMat(W, roadTex(hw, 'tet'), { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    for (j = 0; j < J.length; j++) {
      var Jj = J[j], m = Jj.baseX, os = -Jj.side;
      addRibbon(W, Jj.y + 2, Jj.y + DEAD + 30, -hw, hw, 0, 0, brMat, { mirror: m });
      if (os < 0) addRibbon(W, Jj.y + 20, Jj.y + DEAD + 30, -hw - 34, -hw - 2, 2.5, 2.5, side, { mirror: m });
      else addRibbon(W, Jj.y + 20, Jj.y + DEAD + 30, hw + 2, hw + 34, 2.5, 2.5, side, { mirror: m });
      // tường ngõ cụt
      p = at(road, Jj.y + DEAD + 8, 0, m);
      // cuối ngõ là dãy nhà chắn ngang (nhìn từ xa giống phố bình thường, không lộ đâu là ngõ cụt)
      var wall = new THREE.Group();
      var wb = new THREE.Mesh(BOX, W.facade || (W.facade = texMat(W, facadeTex()))); wb.scale.set(2 * hw + 80, 150 + rnd(j, 3) * 60, 60); wb.position.set(0, wb.scale.y / 2, -30); wall.add(wb);
      place(W, wall, p);
      // phía trước người chơi cũng có toà nhà ở cuối tầm nhìn đường đúng, để hai nhánh trông giống nhau

    }
    // nhà phố
    var houses = [], shops = SHOPS.map(function () { return []; }), flags = [];
    var cols = ['#f3d9a4', '#f2c6b4', '#cfe3d6', '#f6e7c8', '#e9c8d6', '#d8dde8', '#f0d2a0', '#c9dbe8'];
    function inZone(yy, sg) { for (var q = 0; q < J.length; q++) if (yy > J[q].y - 60 && yy < J[q].y + DEAD + 220 && (-J[q].side === sg || yy < J[q].y + 40)) return J[q]; return null; }
    function house(yy, sg, mirror, seedK) {
      var wd = 62 + rnd(yy, seedK) * 34, dp = 90, ht = 70 + rnd(seedK, yy) * 150;
      var pp = at(road, yy + wd / 2, sg * (hw + 34 + dp / 2), mirror);
      houses.push({ x: pp.x, y: ht / 2, z: pp.z, sx: wd - 4, sy: ht, sz: dp, ry: pp.ry, side: sg, col: cols[(rnd(yy, seedK + 3) * cols.length) | 0] });
      if (rnd(yy, seedK + 5) < 0.75) {
        var k = (rnd(seedK, yy + 9) * SHOPS.length) | 0, ps = at(road, yy + wd / 2, sg * (hw + 34 - 1), mirror);
        shops[k].push({ x: ps.x, y: 26, z: ps.z, sx: wd - 14, sy: 14, sz: 1, ry: ps.ry + sg * Math.PI / 2 });
      }
      if (rnd(yy, seedK + 8) < 0.3) { var pf = at(road, yy + wd / 2, sg * (hw + 36), mirror); flags.push({ x: pf.x, y: ht * 0.6, z: pf.z, sx: 1, sy: 1, sz: 1, ry: pf.ry + sg * Math.PI / 2 }); }
      return wd;
    }
    [-1, 1].forEach(function (sg) {
      var yy = y0;
      while (yy < y1) {
        if (inZone(yy, sg)) { yy += 30; continue; }
        yy += house(yy, sg, undefined, sg + 10);
      }
    });
    for (j = 0; j < J.length; j++) {
      var yy2 = J[j].y + 60, os2 = -J[j].side;
      while (yy2 < J[j].y + DEAD - 20) yy2 += house(yy2, os2, J[j].baseX, j + 40);
    }
    if (A) {
      // nhà phố Kenney: chọn mẫu theo vị trí, xoay mặt tiền ra đường, tô màu pastel
      var BN = ['building-a', 'building-h', 'building-i', 'building-e', 'building-k'], byB = {};
      houses.forEach(function (hh) {
        var k3 = BN[(rnd(hh.x * 0.01, hh.z * 0.01) * BN.length) | 0], bb = A.bld[k3], bs = bb.geo.boundingBox.getSize(new THREE.Vector3());
        var sgn = hh.side, wd = hh.sx + 4, dp = hh.sz, sc = wd / bs.x;
        (byB[k3] || (byB[k3] = [])).push({ x: hh.x, y: 0, z: hh.z, sx: sc, sy: Math.max(sc * 0.8, hh.sy / bs.y), sz: dp / bs.z, ry: hh.ry - sgn * Math.PI / 2, col: tmpC.set(hh.col).lerp(new THREE.Color(1, 1, 1), 0.35).getHex() });
      });
      for (var bk in byB) inst(W, A.bld[bk].geo, A.bld[bk].mat, byB[bk]);
    } else {
      var hm = W.facade || (W.facade = texMat(W, facadeTex()));
      inst(W, BOX, hm, houses);
    }
    for (i = 0; i < SHOPS.length; i++) {
      var stx = textTex(512, 96, '#b81d24', '#ffd447', [[SHOPS[i], 0.5]], 54);
      W.disp.push(stx);
      var smat = new THREE.MeshLambertMaterial({ map: stx }); W.disp.push(smat);
      inst(W, PLANE, smat, shops[i]);
    }
    // cờ đỏ sao vàng
    var flagTex = ctex(96, 64, function (g) {
      g.fillStyle = '#da251d'; g.fillRect(0, 0, 96, 64); g.fillStyle = '#ffde00'; g.beginPath();
      for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 8 : 20; g.lineTo(48 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill();
    });
    var fmat = new THREE.MeshLambertMaterial({ map: flagTex, side: THREE.DoubleSide }); W.disp.push(flagTex, fmat);
    var flagGeo = new THREE.PlaneGeometry(24, 16); flagGeo.translate(12, 0, 0); W.disp.push(flagGeo);
    inst(W, flagGeo, fmat, flags);
    // mai/đào trên vỉa hè + dây lồng đèn
    var trunks = [], crowns = [], lanterns = [], wirePts = [];
    function nearJ(yy) { for (var q = 0; q < J.length; q++) if (yy > J[q].y - 140 && yy < J[q].y + DEAD + 120) return true; return false; }
    for (y = y0; y < y1; y += 140) {
      if (nearJ(y)) continue;
      [-1, 1].forEach(function (sg) {
        var pp = at(road, y + rnd(y, sg) * 40, sg * (hw + 18)), mai = rnd(y, sg + 4) > 0.45, R = 13 + rnd(sg, y) * 5;
        trunks.push({ x: pp.x, y: 2.5, z: pp.z, sx: 2.2, sy: 20, sz: 2.2 });
        crowns.push({ x: pp.x, y: 26 + R * 0.4, z: pp.z, sx: R, sy: R * 0.8, sz: R, col: mai ? (rnd(y, 7) < 0.5 ? '#ffd21f' : '#ffc400') : (rnd(y, 8) < 0.5 ? '#ff9ab8' : '#f7739a') });
      });
    }
    for (y = y0 + 70; y < y1; y += 280) {
      if (nearJ(y)) continue;
      var a = at(road, y, -hw - 30), b = at(road, y, hw + 30);
      var prev = null;
      for (var n = 0; n <= 10; n++) {
        var u = n / 10, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, h = 150 - 4 * 16 * u * (1 - u);
        if (prev) wirePts.push(prev[0], prev[1], prev[2], x, h, z);
        prev = [x, h, z];
        if (n > 0 && n < 10) lanterns.push({ x: x, y: h - 9, z: z, sx: 5.5, sy: 7, sz: 5.5, col: n % 3 === 1 ? '#ffcf3a' : '#e0262d' });
      }
    }
    inst(W, CYL, M('#5a3a24'), trunks);
    inst(W, LOWSPH, M('#ffffff'), crowns);
    inst(W, SPH, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x551008 }), lanterns);
    var wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wirePts, 3)); W.disp.push(wg);
    W.grp.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x3a2a20 })));
    // biển chỉ đường
    for (j = 0; j < J.length; j++) {
      var Jq = J[j], left = Jq.side < 0 ? Jq.name : Jq.other, right = Jq.side < 0 ? Jq.other : Jq.name;
      p = at(road, Jq.y - 430, 0);
      var gt = new THREE.Group(), pm = M('#3c6e3c');
      [-1, 1].forEach(function (s) { var po = new THREE.Mesh(BOX, pm); po.scale.set(5, 100, 5); po.position.set(s * (hw + 20), 50, 0); gt.add(po); });
      var bar = new THREE.Mesh(BOX, pm); bar.scale.set(2 * hw + 46, 5, 5); bar.position.y = 100; gt.add(bar);
      var pl = signPlane(W, textTex(1024, 200, '#1d5fb0', '#ffffff', [['← ' + left, 0.25], [right + ' →', 0.75]], 74, '#ffffff'), 2 * hw + 20, 40);
      pl.position.y = 78; gt.add(pl);
      var num = signPlane(W, textTex(256, 96, '#ffd447', '#1d2a3f', [['NGÃ BA ' + (j + 1) + '/7', 0.5]], 46), 56, 21); num.position.y = 110; gt.add(num);
      place(W, gt, p);
      // bảng tên ở đầu mỗi nhánh
      [[undefined, Jq.name], [Jq.baseX, Jq.other]].forEach(function (br) {
        // bảng tên đặt trên vỉa hè phía ngoài của mỗi nhánh, sau chỗ tách
        var outSide = br[0] === undefined ? Jq.side : -Jq.side;
        var pq = at(road, Jq.y + 230, outSide * (hw + 20), br[0]), gq = new THREE.Group();
        var plate = signPlane(W, textTex(512, 110, '#1d5fb0', '#ffffff', [[br[1], 0.5]], 56, '#ffffff'), 90, 20);
        plate.position.y = 70; gq.add(plate);
        var po = new THREE.Mesh(BOX, pm); po.scale.set(4, 70, 4); po.position.set(0, 35, -1); gq.add(po);
        place(W, gq, pq);
      });
    }
    buildHazards(W);
    buildFinish(W, 'NGÂN HÀNG', '#c9a24a');
  }

  // ---------- mô hình 3D tải sẵn (Kenney CC0, Quaternius CC0, s1pierro CC-BY) ----------
  var A = null;
  var MODEL_NAMES = ['scooter', 'boss', 'man', 'rock', 'car-sedan', 'car-taxi', 'car-suv', 'car-van', 'car-truck', 'car-police',
    'car-hatchback-sports', 'car-delivery', 'car-garbage-truck', 'building-a', 'building-e', 'building-h', 'building-i', 'building-k', 'pines'];
  G.load = function (onProgress) {
    var L = new THREE.GLTFLoader(), done = 0, out = {};
    return Promise.all(MODEL_NAMES.map(function (n) {
      return L.loadAsync('models/' + n + '.glb').then(function (gl) { out[n] = gl; done++; if (onProgress) onProgress(done / MODEL_NAMES.length); });
    })).then(function () { A = prepAssets(out); G.assetsReady = true; });
  };
  // đưa thuộc tính về Float32 (mô hình đã nén số nguyên) rồi biến đổi sang toạ độ thế giới
  function floatGeo(geo, mat4) {
    var src = geo.index ? geo.toNonIndexed() : geo, out = new THREE.BufferGeometry();
    ['position', 'normal', 'uv'].forEach(function (k) {
      var a = src.attributes[k]; if (!a) return;
      var n = a.itemSize, arr = new Float32Array(a.count * n);
      for (var i = 0; i < a.count; i++) { arr[i * n] = a.getX(i); arr[i * n + 1] = a.getY(i); if (n > 2) arr[i * n + 2] = a.getZ(i); }
      out.setAttribute(k, new THREE.BufferAttribute(arr, n));
    });
    if (mat4) out.applyMatrix4(mat4);
    return out;
  }
  function mergeGeos(list) {
    var n = 0, i, k; for (i = 0; i < list.length; i++) n += list[i].attributes.position.count;
    var out = new THREE.BufferGeometry(), keys = ['position', 'normal', 'color', 'uv'];
    keys.forEach(function (key) {
      if (!list.every(function (gg) { return gg.attributes[key]; })) return;
      var sz = list[0].attributes[key].itemSize, arr = new Float32Array(n * sz), o = 0;
      for (k = 0; k < list.length; k++) { arr.set(list[k].attributes[key].array, o); o += list[k].attributes[key].array.length; }
      out.setAttribute(key, new THREE.BufferAttribute(arr, sz));
    });
    if (!out.attributes.normal) out.computeVertexNormals();
    out.computeBoundingSphere(); out.computeBoundingBox();
    return out;
  }
  function paint(geo, col) {
    var n = geo.attributes.position.count, arr = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3)); return geo;
  }
  // gộp cả cảnh glTF thành 1 lưới màu theo đỉnh (bỏ texture), có thể đổi màu theo tên vật liệu
  function bakeColor(gl, recolor) {
    gl.scene.updateMatrixWorld(true);
    var parts = [];
    gl.scene.traverse(function (m) {
      if (!m.isMesh) return;
      var g2 = floatGeo(m.geometry, m.matrixWorld);
      var c = new THREE.Color().copy(m.material.color);
      if (recolor && recolor[m.material.name]) c.set(recolor[m.material.name]);
      parts.push(paint(g2, c));
    });
    return mergeGeos(parts);
  }
  // nhân vật có xương: đặt vào một tư thế rồi "đóng băng" thành lưới tĩnh
  function bakePose(gl, clipName, tFrac, recolor) {
    var sc = THREE.SkeletonUtils.clone(gl.scene), mixer = new THREE.AnimationMixer(sc);
    var clip = gl.animations.filter(function (a) { return a.name.indexOf(clipName) >= 0; })[0];
    if (clip) { var act = mixer.clipAction(clip); act.play(); mixer.update(clip.duration * tFrac); }
    sc.updateMatrixWorld(true);
    var parts = [], v = new THREE.Vector3(), hips = new THREE.Vector3();
    sc.traverse(function (m) {
      if (m.isBone && m.name === 'Hips') m.getWorldPosition(hips);
      if (!m.isSkinnedMesh && !m.isMesh) return;
      var g2 = floatGeo(m.geometry), P = g2.attributes.position;
      for (var i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i);
        if (m.isSkinnedMesh) {
          // dùng trọng số xương của hình gốc (cùng thứ tự đỉnh sau toNonIndexed)
          m.applyBoneTransform(m.geometry.index ? m.geometry.index.getX(i) : i, v);
        }
        v.applyMatrix4(m.matrixWorld); P.setXYZ(i, v.x, v.y, v.z);
      }
      g2.deleteAttribute('normal'); g2.computeVertexNormals();
      var c = new THREE.Color().copy(m.material.color);
      if (recolor && recolor[m.material.name]) c.set(recolor[m.material.name]);
      parts.push(paint(g2, c));
    });
    var geo = mergeGeos(parts);
    geo.translate(-hips.x, -hips.y, -hips.z); geo.computeBoundingBox(); geo.computeBoundingSphere();
    return geo;
  }
  function texturedGeo(gl) {
    gl.scene.updateMatrixWorld(true);
    var parts = [], mat = null;
    gl.scene.traverse(function (m) { if (m.isMesh) { parts.push(floatGeo(m.geometry, m.matrixWorld)); mat = mat || m.material; } });
    var geo = mergeGeos(parts);
    return { geo: geo, mat: mat };
  }
  function normalizeFoot(geo) { // tâm x,z = 0, đáy y = 0
    geo.computeBoundingBox(); var b = geo.boundingBox;
    geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    geo.computeBoundingBox(); geo.computeBoundingSphere(); return geo;
  }
  var CHAR_S = 7.2;    // người 4.84 đơn vị → cao ~35
  function prepAssets(R) {
    var a = { cars: {}, bld: {} };
    // xe tay ga: dài 197 → ~38, xoay đầu xe về -Z
    var sc = normalizeFoot(bakeColor(R.scooter));
    sc.scale(0.19, 0.19, 0.19); sc.rotateY(Math.PI); normalizeFoot(sc);
    a.scooter = sc;
    a.scooterSize = sc.boundingBox.getSize(new THREE.Vector3());
    // tư thế ngồi của sếp và tài xế; xoay mặt về -Z (hướng xe chạy)
    function sit(gl, rec, clip, tf) { var gg = bakePose(gl, clip || 'Man_Sitting', tf === undefined ? 0.98 : tf, rec); gg.scale(CHAR_S, CHAR_S, CHAR_S); gg.rotateY(Math.PI); gg.computeBoundingBox(); gg.computeBoundingSphere(); return gg; }
    a.sit = sit;
    a.R = R;
    a.boss = sit(R.boss, { TieTexture: '#c0262d', Details: '#e9e4d8' });
    a.bossDown = sit(R.boss, { TieTexture: '#c0262d', Details: '#e9e4d8' }, 'Man_Death', 0.98);
    a.driver = sit(R.man, { Shirt: '#2f8a4f', Shirt2: '#e8e2d0' });
    // đá: 3 tảng, cỡ ~0.3 → đơn vị 1
    a.pines = normalizeFoot(bakeColor(R.pines)); var ps = 1 / a.pines.boundingBox.max.y; a.pines.scale(ps, ps, ps); normalizeFoot(a.pines);
    var rk = normalizeFoot(bakeColor(R.rock)); var rs = 1 / 0.3; rk.scale(rs, rs * 1.7, rs); normalizeFoot(rk); a.rock = rk;
    // ô tô Kenney (texture màu): đầu xe hướng +Z → xoay về -Z
    MODEL_NAMES.forEach(function (n) {
      if (n.indexOf('car-') === 0) { var t = texturedGeo(R[n]); t.geo.rotateY(Math.PI); normalizeFoot(t.geo); t.mat.side = THREE.FrontSide; a.cars[n] = t; }
      if (n.indexOf('building-') === 0) { var b = texturedGeo(R[n]); normalizeFoot(b.geo); a.bld[n] = b; }
    });
    return a;
  }
  // xe máy giao thông: xe + người lái màu áo theo hue
  var motoCache = {};
  function motoGeo(hue) {
    var key = Math.round(hue / 24) % 15;
    if (motoCache[key]) return motoCache[key];
    var rider = A.sit(A.R.man, { Shirt: hsl(hue, 0.55, 0.5), Shirt2: hsl(hue + 120, 0.3, 0.75), Hair: hsl(hue * 7, 0.3, 0.2) });
    rider.translate(0, A.scooterSize.y * 0.62, 3);
    var g2 = mergeGeos([A.scooter.clone(), rider]);
    return motoCache[key] = g2;
  }

  // ---------- xe ----------
  function hsl(h, s, l) { return '#' + tmpC.setHSL(((Math.round(h / 24) * 24) % 360) / 360, s, l).getHexString(); }
  function part(geo, mat, sx, sy, sz, x, y, z, par) { var m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); par.add(m); return m; }
  function wheels(g, xs, zs, r, w) { var mt = M('#1b1b1b'); for (var i = 0; i < xs.length; i++) for (var k = 0; k < zs.length; k++) part(WHEEL, mt, w, r, r, xs[i], r, zs[k], g); }
  var CAR_SETS = { car: ['car-sedan', 'car-taxi', 'car-suv', 'car-hatchback-sports', 'car-van', 'car-police', 'car-sedan', 'car-taxi'], truck: ['car-delivery', 'car-garbage-truck', 'car-truck', 'car-delivery'], bus: ['car-delivery', 'car-garbage-truck'] };
  function buildVehicle(kind, hue) {
    var g = new THREE.Group(), K = DS.KINDS[kind], L = K.len, Wd = K.wid, dark = M('#253241');
    var sh = new THREE.Mesh(DISC, shadowMat); sh.scale.set(Wd * 0.68, 1, L * 0.56); sh.position.y = 0.6; g.add(sh);
    var hb = Math.round(hue / 24) % 15;
    if (A && CAR_SETS[kind]) {
      var set = CAR_SETS[kind], name = set[hb % set.length], t = A.cars[name], sz = t.geo.boundingBox.getSize(tmpV);
      var sx = Wd / sz.x, sz2 = L / sz.z, mm = new THREE.Mesh(t.geo, t.mat);
      mm.scale.set(sx, (sx + sz2) / 2, sz2); g.add(mm);
      g.userData.key = kind + '|' + hb; return g;
    }
    if (A) {
      g.add(new THREE.Mesh(motoGeo(hue), VMAT));
      if (kind === 'mai' || kind === 'dao') {
        var R0 = Wd / 2, cm = M(kind === 'mai' ? '#ffcc1a' : '#ff8fb1');
        part(LOWSPH, cm, R0, R0 * 0.85, R0, 0, 36, L * 0.35, g);
        part(LOWSPH, cm, R0 * 0.6, R0 * 0.55, R0 * 0.6, R0 * 0.5, 46, L * 0.25, g);
        part(CYL, M('#5a3a24'), 1.5, 26, 1.5, 0, 10, L * 0.35, g);
      }
      g.userData.key = kind + '|' + hb;
      return flatten(g);
    }
    if (kind === 'car') {
      part(BOX, M(hsl(hue, 0.6, 0.48)), Wd, 11, L, 0, 9, 0, g);
      part(BOX, M(hsl(hue, 0.55, 0.58)), Wd * 0.84, 10, L * 0.46, 0, 19.5, L * 0.06, g);
      part(BOX, dark, Wd * 0.8, 8, 1, 0, 19, -L * 0.17, g); part(BOX, dark, Wd * 0.8, 7, 1, 0, 19, L * 0.29, g);
      part(BOX, M('#fff6c4'), 5, 3, 1, -Wd / 2 + 4, 10, -L / 2, g); part(BOX, M('#fff6c4'), 5, 3, 1, Wd / 2 - 4, 10, -L / 2, g);
      part(BOX, M('#c22'), 5, 3, 1, -Wd / 2 + 4, 10, L / 2, g); part(BOX, M('#c22'), 5, 3, 1, Wd / 2 - 4, 10, L / 2, g);
      wheels(g, [-Wd / 2, Wd / 2], [-L * 0.3, L * 0.3], 5, 3);
    } else if (kind === 'truck') {
      part(BOX, M(hsl(hue, 0.5, 0.42)), Wd, 28, L * 0.24, 0, 18, -L / 2 + L * 0.12, g);
      part(BOX, dark, Wd * 0.86, 11, 1, 0, 25, -L / 2 - 0.2, g);
      part(BOX, M('#d9d3c4'), Wd + 2, 36, L * 0.72, 0, 23, L / 2 - L * 0.36, g);
      part(BOX, M('#b8b2a3'), Wd + 2.4, 3, L * 0.72, 0, 6.5, L / 2 - L * 0.36, g);
      wheels(g, [-Wd / 2, Wd / 2], [-L * 0.36, L * 0.2, L * 0.38], 6, 4);
    } else if (kind === 'bus') {
      part(BOX, M(hue % 2 ? '#2e8a55' : '#2f6fb3'), Wd, 36, L, 0, 22, 0, g);
      part(BOX, dark, Wd + 0.6, 10, L * 0.9, 0, 30, L * 0.02, g);
      part(BOX, dark, Wd * 0.88, 14, 1, 0, 28, -L / 2 - 0.2, g);
      part(BOX, M('#f1efe8'), Wd + 0.4, 4, L, 0, 18, 0, g);
      wheels(g, [-Wd / 2, Wd / 2], [-L * 0.34, L * 0.32], 6, 4);
    } else {
      part(BOX, M('#222'), 6, 8, L * 0.92, 0, 8, 0, g);
      part(BOX, M(hsl(hue, 0.55, 0.45)), 10, 8, L * 0.5, 0, 12, 0, g);
      wheels(g, [0], [-L * 0.38, L * 0.38], 5, 3);
      part(BOX, M(hsl(hue + 120, 0.45, 0.5)), 12, 16, 9, 0, 24, 2, g);
      part(SPH, M(hsl(hue + 200, 0.6, 0.5)), 6, 6, 6, 0, 36, 1, g);
      if (kind === 'mai' || kind === 'dao') {
        var R = Wd / 2;
        part(LOWSPH, M(kind === 'mai' ? '#ffcc1a' : '#ff8fb1'), R, R * 0.85, R, 0, 32, L * 0.32, g);
        part(CYL, M('#5a3a24'), 1.5, 22, 1.5, 0, 8, L * 0.32, g);
      }
    }
    g.userData.key = kind + '|' + (Math.round(hue / 24) % 15);
    return flatten(g);
  }
  // Gộp mọi khối của một xe thành 1 lưới (màu theo đỉnh) để mỗi xe chỉ tốn 2 lần vẽ thay vì ~15.
  var VMAT = new THREE.MeshLambertMaterial({ vertexColors: true });
  var flatCache = {};
  function flatten(g) {
    var key = g.userData.key, out = new THREE.Group(); out.userData.key = key;
    var geo = flatCache[key];
    if (!geo) {
      g.updateMatrixWorld(true);
      var pos = [], nor = [], col = [], c = new THREE.Color();
      g.children.forEach(function (m) {
        if (!m.isMesh || m.material === shadowMat) return;
        if (m.material === VMAT && !m.geometry.attributes.color) return;
        var src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        src.applyMatrix4(m.matrix);
        if (!src.attributes.normal) src.computeVertexNormals();
        var P = src.attributes.position.array, N = src.attributes.normal.array, C = src.attributes.color ? src.attributes.color.array : null;
        c.copy(m.material.color || tmpC.set(0xffffff));
        for (var i = 0; i < P.length; i += 3) { pos.push(P[i], P[i + 1], P[i + 2]); nor.push(N[i], N[i + 1], N[i + 2]); if (C) col.push(C[i], C[i + 1], C[i + 2]); else col.push(c.r, c.g, c.b); }
        src.dispose();
      });
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.computeBoundingSphere();
      flatCache[key] = geo;
    }
    out.add(new THREE.Mesh(geo, VMAT));
    var sh = g.children[0]; out.add(sh);
    return out;
  }
  function takeV(W, v) {
    var key = v.kind + '|' + (Math.round(v.hue / 24) % 15), pool = W.pool[key] || (W.pool[key] = []);
    var g = pool.pop(); if (!g) { g = buildVehicle(v.kind, v.hue); W.grp.add(g); }
    g.visible = true; return g;
  }
  function releaseV(W, g) { g.visible = false; (W.pool[g.userData.key] || (W.pool[g.userData.key] = [])).push(g); }

  // ---------- người chơi + sếp ----------
  function buildPlayer() {
    var rootG = new THREE.Group(), bike = new THREE.Group(); rootG.add(bike);
    var sh = new THREE.Mesh(DISC, shadowMat); sh.scale.set(11, 1, 26); sh.position.y = 0.6; rootG.add(sh);
    wheels(bike, [0], [-17, 16], 6.5, 4);
    part(BOX, M('#e1262c'), 12, 10, 30, 0, 13, 0, bike);
    part(BOX, M('#b51b20'), 13, 16, 6, 0, 17, -16, bike);
    part(BOX, M('#2a2a2a'), 11, 4, 22, 0, 19, 4, bike);
    part(BOX, M('#555'), 30, 2, 2, 0, 27, -15, bike);
    part(SPH, new THREE.MeshBasicMaterial({ color: 0xfff6c4 }), 3, 3, 2, 0, 20, -19.5, bike);
    part(BOX, M('#c22'), 6, 3, 1, 0, 17, 18, bike);
    // người lái
    part(BOX, M('#2f6f4f'), 16, 18, 10, 0, 31, -3, bike);
    part(BOX, M('#2f6f4f'), 4, 4, 14, -8, 30, -10, bike); part(BOX, M('#2f6f4f'), 4, 4, 14, 8, 30, -10, bike);
    part(SPH, M('#ffcc33'), 7.5, 7.5, 7.5, 0, 45, -3, bike);
    part(BOX, M('#26314a'), 14, 6, 12, 0, 22, 0, bike);
    // sếp
    var boss = new THREE.Group(); boss.position.set(0, 21, 10); bike.add(boss);
    part(BOX, M('#26314a'), 20, 21, 12, 0, 11, 0, boss);
    var armL = part(BOX, M('#26314a'), 4.5, 15, 4.5, -12, 12, 0, boss), armR = part(BOX, M('#26314a'), 4.5, 15, 4.5, 12, 12, 0, boss);
    part(BOX, M('#f1c39a'), 6, 4, 6, 0, 22, 0, boss);
    var head = part(SPH, new THREE.MeshPhongMaterial({ color: 0xf1c39a, shininess: 90, specular: 0x777777 }), 8.5, 8.5, 8.5, 0, 30, 0, boss);
    var hair = new THREE.Mesh(new THREE.TorusGeometry(7.6, 2.3, 6, 16, Math.PI * 1.3), M('#3b2c22'));
    hair.rotation.set(Math.PI / 2, 0, Math.PI * -0.15 + Math.PI); hair.position.set(0, 27, 0.5); boss.add(hair);
    part(SPH, M('#e8b18a'), 2.2, 3, 2, -8.4, 29, 0, boss); part(SPH, M('#e8b18a'), 2.2, 3, 2, 8.4, 29, 0, boss);
    part(BOX, M('#111'), 18, 1.4, 1.4, 0, 31, -2, boss);
    var bag = part(BOX, M('#6b4226'), 4, 11, 15, 15, 4, 0, boss);
    void head;
    return { root: rootG, bike: bike, boss: boss, armL: armL, armR: armR, bag: bag, roll: 0, fall: null, crash: 0 };
  }

  // bản dùng mô hình thật (sau khi tải xong)
  var BOSS_SEAT = { x: 0, y: 17, z: 9 };
  function buildPlayerModel() {
    var rootG = new THREE.Group(), bike = new THREE.Group(); rootG.add(bike);
    var sh = new THREE.Mesh(DISC, shadowMat); sh.scale.set(12, 1, 24); sh.position.y = 0.6; rootG.add(sh);
    // xe đỏ cho người chơi (khác xe xanh của người đi đường)
    var sc = new THREE.Mesh(bakeScooterRed(), VMAT); bike.add(sc);
    var drv = new THREE.Mesh(A.driver, VMAT); drv.position.set(0, 16, -2); bike.add(drv);
    var helmet = part(SPH, M('#ffcc33'), 4.3, 3.9, 4.6, 0, 16 + 19.2, -3.2, bike); void helmet;
    var boss = new THREE.Group(); boss.position.set(BOSS_SEAT.x, BOSS_SEAT.y, BOSS_SEAT.z); bike.add(boss);
    var bm = new THREE.Mesh(A.boss, VMAT); boss.add(bm);
    var bag = part(BOX, M('#6b4226'), 3.5, 9, 12, 7.5, 2, 0, boss);
    var dum = new THREE.Object3D();
    return { root: rootG, bike: bike, boss: boss, bossMesh: bm, armL: dum, armR: dum, bag: bag, roll: 0, fall: null, crash: 0, model: true };
  }
  function bakeScooterRed() {
    var gl = A.R.scooter, rec = {};
    gl.scene.traverse(function (m) { if (m.isMesh && /blue/i.test(m.material.name)) rec[m.material.name] = m.material.name === 'HARDblue' ? '#ff6b5f' : '#d8262d'; });
    var gg = normalizeFoot(bakeColor(gl, rec)); gg.scale(0.19, 0.19, 0.19); gg.rotateY(Math.PI); return normalizeFoot(gg);
  }
  G.useModels = function () {
    if (!A) return;
    scene.remove(G.player.root);
    G.player = buildPlayerModel(); scene.add(G.player.root);
    worlds.forEach(disposeWorld); worlds = []; cur = null;
  };

  G.resetPlayer = function () {
    var P = G.player;
    if (P.boss.parent !== P.bike) { P.bike.add(P.boss); }
    if (P.model) { P.boss.position.set(BOSS_SEAT.x, BOSS_SEAT.y, BOSS_SEAT.z); P.bossMesh.geometry = A.boss; P.bag.visible = true; }
    else P.boss.position.set(0, 21, 10);
    P.boss.rotation.set(0, 0, 0); P.boss.scale.set(1, 1, 1);
    P.fall = null; P.crash = 0; P.crashCar = null; P.slide = 0; P.bike.rotation.set(0, 0, 0); P.bike.position.set(0, 0, 0); P.roll = 0;
  };
  function throwBoss(v, spin, p) {
    var P = G.player;
    // đặt xe đúng vị trí lúc va chạm (khung hình cuối có thể chưa vẽ) rồi mới tách sếp ra
    P.root.position.set(p.x, 0, -p.y); P.root.rotation.y = -p.phi;
    P.root.updateMatrixWorld(true);
    scene.attach(P.boss);
    P.fall = { v: v, spin: spin, landed: false };
  }
  G.fall = function (sim) {
    var p = sim.p, sg = p.lean < 0 ? -1 : 1;
    var rx = Math.cos(p.phi), rz = Math.sin(p.phi), fx = Math.sin(p.phi), fz = -Math.cos(p.phi);
    throwBoss(new THREE.Vector3(rx * sg * 150 + fx * p.v * 0.5, 170, rz * sg * 150 + fz * p.v * 0.5), sg * 7, p);
  };
  // tông xe / đâm đá: xe ngã nghiêng trượt tới, sếp bị hất văng qua phía trước
  G.crash = function (sim) {
    var P = G.player, p = sim.p, cw = sim.crashWith, side = 1;
    if (cw && cw.x !== undefined) side = cw.x > p.x ? -1 : 1;
    P.crash = 0.001; P.crashSide = side; P.slide = Math.max(60, p.v * 0.35);
    var fx = Math.sin(p.phi), fz = -Math.cos(p.phi), rx = Math.cos(p.phi), rz = Math.sin(p.phi), sp = Math.max(140, p.v * 0.75);
    throwBoss(new THREE.Vector3(fx * sp + rx * side * 50, 210, fz * sp + rz * side * 50), -9, p);
    if (cw && cw.id !== undefined && cur && cur.veh[cw.id]) P.crashCar = { g: cur.veh[cw.id], t: 0, dir: side * -1 };
  };

  // ---------- world cache ----------
  function disposeWorld(W) {
    scene.remove(W.grp);
    W.disp.forEach(function (d) { if (d && d.dispose) d.dispose(); });
    W.grp.traverse(function (o) { if (o.isInstancedMesh) o.dispose(); });
  }
  function ensure(w) {
    for (var i = 0; i < worlds.length; i++) if (worlds[i].w === w) { setWorld(worlds[i]); return worlds[i]; }
    var W = { w: w, grp: new THREE.Group(), disp: [], veh: {}, pool: {}, seen: 0 };
    if (w.M.theme === 'tet') buildTet(W); else buildDeo(W);
    scene.add(W.grp);
    worlds.push(W);
    while (worlds.length > 2) disposeWorld(worlds.shift());
    setWorld(W);
    return W;
  }
  function setWorld(W) {
    if (cur === W) return;
    for (var i = 0; i < worlds.length; i++) worlds[i].grp.visible = worlds[i] === W;
    cur = W; var e = W.env;
    scene.fog.color.setHex(e.fog); scene.fog.near = e.near; scene.fog.far = e.far;
    scene.background = scene.fog.color;
    floor.material.color.setHex(e.floorCol); floor.position.y = e.floorY;
    hemi.intensity = e.hemi; sun.intensity = e.sun;
    camera.far = e.far + 200; camera.updateProjectionMatrix();
  }
  G.prepare = function (sim) { ensure(sim.w); };

  // ---------- render ----------
  var camS = null, tmpV2 = new THREE.Vector2();
  G.render = function (sim, o) {
    var W = ensure(sim.w), p = sim.p, dt = o.dt || 1 / 60, P = G.player, i;
    // xe
    var V = sim.w.vehicles, seen = ++W.seen;
    for (i = 0; i < V.length; i++) {
      var v = V[i]; if (v.gone || Math.abs(v.y - p.y) > 2900) continue;
      var g = W.veh[v.id]; if (!g) g = W.veh[v.id] = takeV(W, v);
      g.userData.seen = seen;
      g.position.set(v.x, 0, -v.y); g.rotation.y = -(v.th + (v.dir < 0 ? Math.PI : 0));
    }
    for (var id in W.veh) if (W.veh[id].userData.seen !== seen) { releaseV(W, W.veh[id]); delete W.veh[id]; }
    // người chơi
    P.root.visible = o.showPlayer !== false;
    P.root.position.set(p.x, 0, -p.y); P.root.rotation.y = -p.phi;
    var targetRoll = -(p.steer || 0) * 0.2 * Math.min(1, p.v / 220);
    P.roll += (targetRoll - P.roll) * (1 - Math.exp(-dt * 8));
    if (P.crash > 0) {
      P.crash = Math.min(1, P.crash + dt * 3);
      var e1 = 1 - Math.pow(1 - P.crash, 3);
      P.bike.rotation.z = e1 * 1.4 * (P.crashSide || 1); P.bike.rotation.y = e1 * 0.5 * (P.crashSide || 1);
      if (P.slide > 0) { P.bike.position.z -= P.slide * dt; P.slide = Math.max(0, P.slide - 260 * dt); }
    } else P.bike.rotation.z = P.roll;
    if (P.crashCar) { // xe bị tông khựng lại và xoay nhẹ
      var cc = P.crashCar; cc.t = Math.min(1, cc.t + dt * 2.2);
      cc.g.rotation.y += cc.dir * 0.35 * dt * (1 - cc.t) * 2.2;
    }
    if (!P.fall) {
      var ln = p.lean;
      P.boss.position.x = ln * 10; P.boss.rotation.z = -ln * 0.75 - P.roll * 0.5;
      P.armL.rotation.z = ln < -0.3 ? (ln + 0.3) * 2.6 : Math.sin(o.t * 9) * Math.abs(ln) * 0.6;
      P.armR.rotation.z = ln > 0.3 ? (ln - 0.3) * 2.6 : -Math.sin(o.t * 9) * Math.abs(ln) * 0.6;
    } else {
      var f = P.fall; f.v.y -= 520 * dt; P.boss.position.addScaledVector(f.v, dt);
      if (P.boss.position.y < 2) {
        P.boss.position.y = 2; f.v.multiplyScalar(0.35); f.v.y = Math.abs(f.v.y) * 0.25; f.spin *= 0.3;
        if (P.model && !f.landed) { f.landed = true; P.bossMesh.geometry = A.bossDown; P.boss.rotation.set(0, P.boss.rotation.y, 0); P.bag.visible = false; }
      }
      if (!f.landed) { P.boss.rotation.x += f.spin * dt; P.boss.rotation.z += f.spin * 0.3 * dt; }
    }
    // camera
    if (!camS || camS.sim !== sim) camS = { sim: sim, h: p.phi, k: 0 };
    camS.h += (p.phi - camS.h) * (1 - Math.exp(-dt * 3.2));
    // sau khi thua: camera nâng lên, lùi lại và nhìn xuống hiện trường để cảnh tông xe nằm ở nửa trên (bảng kết quả ở nửa dưới)
    camS.k = (camS.k || 0) + (((o.over ? 1 : 0)) - (camS.k || 0)) * (1 - Math.exp(-dt * 2.2));
    var k = camS.k, D = 135 + 40 * k, Hc = 98 + 60 * k, L = 260 - 120 * k, sh = Math.sin(camS.h), ch = Math.cos(camS.h);
    var sk = o.shake || 0, jx = sk ? (Math.random() - 0.5) * sk : 0, jy = sk ? (Math.random() - 0.5) * sk : 0;
    camera.position.set(p.x - sh * D + jx, Hc + jy, -p.y + ch * D);
    camera.lookAt(p.x + sh * L, 0, -p.y - ch * L);
    var fv = G.baseFov + 7 * Math.min(1, p.v / sim.w.M.vmax);
    // đẩy khung hình lên để hiện trường nằm phía trên bảng kết quả
    var vo = Math.round(R3.domElement.height * 0.24 * k) / R3.getPixelRatio();
    if (Math.abs(fv - camera.fov) > 0.05 || camS.vo !== vo) {
      camera.fov = fv; camS.vo = vo;
      var sz = R3.getSize(tmpV2);
      if (vo > 0.5) camera.setViewOffset(sz.x, sz.y, 0, vo, sz.x, sz.y); else camera.clearViewOffset();
      camera.updateProjectionMatrix();
    }
    floor.position.x = p.x; floor.position.z = -p.y;
    R3.render(scene, camera);
  };
  G.project = function (x, h, y, W, H) {
    tmpV.set(x, h, -y).project(camera);
    return { x: (tmpV.x + 1) / 2 * W, y: (1 - tmpV.y) / 2 * H, front: tmpV.z < 1 };
  };
  G.bossHead = function () {
    var P = G.player; return P.boss.localToWorld(tmpV.set(0, 30, 0)).clone();
  };
  G.projectV = function (v3, W, H) { var q = v3.clone().project(camera); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H }; };
  G.info = function () { return R3 ? R3.info.render : null; };

  root.GFX3 = G;
})(window);
