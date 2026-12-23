/* ==========================================================================
   Chest X-ray 3D: ported from the Dr.Share Bronchoscopy Atlas (2026-12-23).
   A 3D chest you can turn, and the chest X-ray it would give from that side. Everything is drawn by this
   file (no libraries, no photos): the lungs, heart and vessels come from a small 3D chest model, the ribs,
   spine and collar bones are added, and the picture is worked out ray by ray (a digitally reconstructed
   radiograph). It is a TEACHING SIMULATION, not a real patient X-ray. Nine cases: normal + eight diseases.
   Part 1 = glue (helpers the Atlas code expects), part 2 = the chest model, part 3 = the X-ray page.
   ========================================================================== */
(function () {
  'use strict';
  var App = window.App;
  /* the Atlas code appends arrays and skips null: make append() tolerant the same way */
  var nativeAppend = Element.prototype.append;
  if (!Element.prototype.__flatAppend) {
    Element.prototype.__flatAppend = true;
    Element.prototype.append = function () { return nativeAppend.apply(this, Array.prototype.slice.call(arguments).flat(Infinity).filter(function (k) { return k !== null && k !== undefined && k !== false; })); };
  }
  function build(el, attrs, kids) {
    for (var k in attrs || {}) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k.indexOf('on') === 0) el.addEventListener(k.slice(2), v); else if (k === 'html') el.innerHTML = v; else el.setAttribute(k, v === true ? '' : v);
    }
    (function put(c) { if (c === null || c === undefined || c === false) return; if (Array.isArray(c)) c.forEach(put); else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c))); })(kids);
    return el;
  }
  function h(tag, attrs) { return build(document.createElement(tag), attrs, Array.prototype.slice.call(arguments, 2)); }
  function L(list) { return list[{ en: 0, km: 1, fr: 2 }[App.lang()] || 0] || list[0]; }
  var ac = null;
  function play(kind) {      /* a short soft tone for right / wrong answers; silent if the browser blocks audio */
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = kind === 'good' ? 880 : 200;
      g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.06, ac.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.22);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.24);
    } catch (e) { /* no sound */ }
  }
  var views = {};
  window.XRUI = { h: h, L: L, sound: { play: play }, views: views };
  /* the page, used by the Tools hub (tools-ui.js) */
  App.chestXrayPage = function () { var root = h('div', { class: 'page xr-page' }); var off = views.chestx(root); if (typeof off === 'function') App.onLeave(off); return root; };
})();

/* ---------- part 2: the chest model (from the Atlas chestct.js, without the CT page) ---------- */(function () {
  const TAU = Math.PI * 2;
  const A = 1.0, BD = 0.62, INVB = 1 / BD, INVB2 = INVB * INVB, CAV = 0.935; /* chest half-width, half-depth, inner wall (ribs are at 1.0) */
  const SCENS = ['normal', 'pneumonia', 'effusion', 'pneumothorax', 'mass', 'copd', 'fibrosis', 'collapse', 'bronchiectasis'];
  /* ---------- small maths helpers ---------- */
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash3(ix, iy, iz) { let n = (Math.imul(ix, 73856093) ^ Math.imul(iy, 19349663) ^ Math.imul(iz, 83492791)) >>> 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
  function n3(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
    const a = hash3(ix, iy, iz), b = hash3(ix + 1, iy, iz), c = hash3(ix, iy + 1, iz), d = hash3(ix + 1, iy + 1, iz);
    const e = hash3(ix, iy, iz + 1), f = hash3(ix + 1, iy, iz + 1), g = hash3(ix, iy + 1, iz + 1), hh = hash3(ix + 1, iy + 1, iz + 1);
    const x1 = a + (b - a) * u, x2 = c + (d - c) * u, x3 = e + (f - e) * u, x4 = g + (hh - g) * u;
    const y1 = x1 + (x2 - x1) * v, y2 = x3 + (x4 - x3) * v;
    return y1 + (y2 - y1) * w;
  }
  function segD2(px, py, pz, ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz || 1e-9;
    let t = ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = px - (ax + dx * t), qy = py - (ay + dy * t), qz = pz - (az + dz * t);
    return qx * qx + qy * qy + qz * qz;
  }
  function worley(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let f1 = 9, f2 = 9;
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx, cy = iy + dy, cz = iz + dz;
      const px = cx + hash3(cx, cy, cz + 11) - x, py = cy + hash3(cx + 7, cy, cz) - y, pz = cz + hash3(cx, cy + 5, cz) - z;
      const d = Math.sqrt(px * px + py * py + pz * pz);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    return [f1, f2];
  }

  /* ---------- the model of the chest ---------- */
  const LUNG0 = { R: { cx: -0.52, cy: 0.22, cz: -0.03, rx: 0.66, ry: 0.64, rz: 0.64 }, L: { cx: 0.54, cy: 0.18, cz: -0.03, rx: 0.66, ry: 0.66, rz: 0.64 } };
  const LUNG_COPD = { R: Object.assign({}, LUNG0.R, { cy: 0.19, ry: 0.70 }), L: Object.assign({}, LUNG0.L, { cy: 0.15, ry: 0.72 }) };
  const HC = [0.14, 0.02, 0.2], HR = [0.36, 0.34, 0.3]; /* heart centre and radii */
  const HIL = [-0.20, 0.22, -0.20], HIL2 = [-0.20, 0.18, -0.34], PS = 0.7; /* right lung falls back and shrinks (pneumothorax) */
  const MS = [-0.60, 0.50, 0.02], MR = 0.115; /* the mass */
  const BU = [-0.60, 0.66, 0.10], BR = 0.13; /* the bulla */
  const CE = [-0.30, -0.18, -0.40]; /* the collapsed lobe */
  const SC = {
    normal: { vol: 'n' }, pneumonia: { vol: 'n', pna: true }, effusion: { vol: 'n', eff: true }, pneumothorax: { vol: 'n', ptx: true }, mass: { vol: 'n', mass: true },
    copd: { vol: 'n', copd: true, lung: LUNG_COPD }, fibrosis: { vol: 'f', fib: true }, collapse: { vol: 'n', col: true, hx: -0.05 }, bronchiectasis: { vol: 'd' }
  };
  const SC_KEY = { normal: 'normal', pneumonia: 'pneumonia', effusion: 'effusion', pneumothorax: 'pneumothorax', mass: 'mass', copd: 'copd', fibrosis: 'fibrosis', collapse: 'collapse', bronchiectasis: 'bronchiectasis' };

  /* the diaphragm for the X-ray pictures: a dome (apex height a, how fast it falls to the sides, how deep the sulcus is at the back) */
  const effLvl = rho => 0.0 + 0.45 * Math.pow(clamp((rho - 0.12) / 0.85, 0, 1), 1.8); /* top of the fluid when standing: rises toward the chest wall */
  const domeY = (d, x, z) => { const dx = (x - d.cx) / 0.55, zz = z - 0.08; return d.apex - d.a * dx * dx - (zz < 0 ? d.b * zz * zz / 0.42 : 0.25 * zz * zz); };
  function inLung(side, x, y, z, rho, P, hcx) {
    if (rho > CAV) return false;
    if (side === 1 ? x > -0.1 : x < 0.165) return false;
    const q = side === 1 ? P.R : P.L;
    const dx = (x - q.cx) / q.rx, dy = (y - 0.32 * z - q.cy) / q.ry, dz = (z - q.cz) / q.rz;
    if (dx * dx + dy * dy + dz * dz > 1) return false;
    if (q.dome && y < domeY(q.dome, x, z)) return false;
    const ex = (x - hcx) / (HR[0] * 1.06), ey = (y - HC[1]) / (HR[1] * 1.06), ez = (z - HC[2]) / (HR[2] * 1.06);
    return ex * ex + ey * ey + ez * ez >= 1;
  }
  const obl = (x, y, z) => (y + 0.95 * z - 0.1275) * 0.7252; /* oblique fissure: negative = lower lobe */
  const zf = (x, y) => -0.58 + 0.66 * sstep(0.22, -0.34, y) + 0.12 * Math.pow(clamp((-x - 0.5) / 0.4, 0, 1), 2); /* the top of the fluid */
  function fissure(side, x, y, z) {
    const d = obl(x, y, z), ad = Math.abs(d); let w = 0;
    if (ad < 0.0065) w = 1 - ad / 0.0065;
    if (side === 1 && d > 0.02 && x < -0.2) { const dh = Math.abs(y - 0.14 - 0.03 * z); if (dh < 0.0065) w = Math.max(w, 1 - dh / 0.0065); }
    return w;
  }

  /* vessels and airways in the middle of the chest: [from x,y,z, to x,y,z, radius squared, tag, density] */
  const cap = (a, b, r, tag, hu) => [a[0], a[1], a[2], b[0], b[1], b[2], r * r, tag, hu, r];
  const CAPS = [
    cap([-0.01, 0.20, 0.06], [-0.01, 0.57, 0.06], 0.072, 4, 42), cap([-0.01, 0.58, 0.06], [0.07, 0.60, -0.12], 0.064, 4, 42), cap([0.07, 0.60, -0.12], [0.13, 0.57, -0.32], 0.064, 4, 42),
    cap([0.13, 0.57, -0.33], [0.13, -0.75, -0.33], 0.066, 4, 42),
    cap([-0.03, 0.62, 0.14], [-0.10, 0.98, 0.10], 0.04, 4, 42), cap([0.08, 0.62, 0.02], [0.12, 0.98, 0.0], 0.033, 4, 42), cap([0.11, 0.60, -0.14], [0.17, 0.97, -0.12], 0.034, 4, 42),
    cap([-0.13, 0.12, 0.10], [-0.13, 0.62, 0.10], 0.045, 5, 38), cap([0.13, 0.65, 0.20], [0.14, 0.98, 0.22], 0.04, 5, 38), cap([-0.15, 0.62, 0.17], [-0.16, 0.98, 0.20], 0.04, 5, 38),
    cap([0.10, 0.14, 0.22], [0.10, 0.33, 0.20], 0.068, 6, 40), cap([0.10, 0.30, 0.18], [0.30, 0.26, -0.14], 0.055, 6, 40), cap([0.05, 0.27, -0.04], [-0.30, 0.24, -0.12], 0.055, 6, 40),
    cap([0.03, -0.75, -0.31], [0.03, 0.96, -0.31], 0.034, 8, 36)
  ];

  /* ---------- the airway and vessel tree (made once, drawn into a volume) ---------- */
  const VX = 0.012, VOX0 = -1.10, VOY0 = -0.66, VOZ0 = -0.70, NX = 184, NY = 148, NZ = 118;
  let TREE = null;
  const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const vnorm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function makeTree() {
    TREE = [];
    const rnd = rng(20261222), hcx = HC[0];
    const add = (a, b, r, r2, gen) => TREE.push({ a, b, r, r2, gen });
    const inside = e => {
      const rho = Math.sqrt(e[0] * e[0] + e[2] * e[2] * INVB2);
      if (rho > 0.9) return false;
      return inLung(e[0] < 0.03 ? 1 : 2, e[0], e[1], e[2], rho, LUNG0, hcx);
    };
    const rot = (v, k, ang) => { const c = Math.cos(ang), s = Math.sin(ang), d = v[0] * k[0] + v[1] * k[1] + v[2] * k[2], kv = vcross(k, v); return [v[0] * c + kv[0] * s + k[0] * d * (1 - c), v[1] * c + kv[1] * s + k[1] * d * (1 - c), v[2] * c + kv[2] * s + k[2] * d * (1 - c)]; };
    function grow(p, dir, r, gen) {
      if (r < 0.0038 || gen > 12) return;
      let len = 0.2 * Math.pow(r / 0.03, 0.55) * (0.8 + 0.4 * rnd()), q = null;
      for (let t = 0; t < 4; t++) {
        const e = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len];
        if (inside(e)) { q = e; break; }
        len *= 0.55;
      }
      if (!q) return;
      add(p, q, r, r * 0.93, gen);
      const rc = r * 0.79, kids = rnd() < 0.55 && r > 0.006 ? 3 : 2;
      for (let c = 0; c < kids; c++) {
        let k = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5];
        const dot = k[0] * dir[0] + k[1] * dir[1] + k[2] * dir[2]; k = vnorm([k[0] - dir[0] * dot, k[1] - dir[1] * dot, k[2] - dir[2] * dot]);
        let d2 = rot(dir, k, c === 2 ? 0.9 + 0.5 * rnd() : (0.35 + 0.35 * rnd()) * (c ? 1 : -1));
        const out = vnorm(vsub(q, p[0] < 0.03 ? [-0.2, 0.25, -0.2] : [0.25, 0.25, -0.24]));
        d2 = vnorm([d2[0] + out[0] * 0.5, d2[1] + out[1] * 0.5, d2[2] + out[2] * 0.5]);
        grow(q, d2, c === 2 ? r * 0.6 : rc, gen + 1);
      }
    }
    add([0, 1.02, -0.18], [0, 0.50, -0.22], 0.060, 0.060, 0);
    add([0, 0.50, -0.22], [-0.17, 0.40, -0.21], 0.048, 0.044, 0);
    add([0, 0.50, -0.22], [0.19, 0.37, -0.22], 0.044, 0.041, 0);
    add([0.19, 0.37, -0.22], [0.30, 0.28, -0.24], 0.041, 0.038, 0);
    add([-0.17, 0.40, -0.21], [-0.27, 0.12, -0.22], 0.041, 0.038, 0);
    [[[-0.17, 0.40, -0.21], [-0.45, 0.55, 0.0], 0.030], [[-0.27, 0.12, -0.22], [-0.50, 0.00, 0.30], 0.027], [[-0.27, 0.12, -0.22], [-0.42, -0.30, -0.35], 0.034],
      [[0.19, 0.37, -0.22], [0.50, 0.60, 0.0], 0.030], [[0.30, 0.28, -0.24], [0.52, 0.00, 0.28], 0.026], [[0.30, 0.28, -0.24], [0.45, -0.28, -0.35], 0.033]].forEach(sd => grow(sd[0], vnorm(vsub(sd[1], sd[0])), sd[2], 1));
    /* many small vessels spread through the lung edge, like the fine dots of a real lung CT */
    for (let k = 0, got = 0; got < 3600 && k < 60000; k++) {
      const sd = rnd() < 0.5 ? 1 : 2, px = sd === 1 ? -0.95 + 0.83 * rnd() : 0.17 + 0.78 * rnd(), py = -0.5 + 1.35 * rnd(), pz = -0.55 + 1.1 * rnd(), p = [px, py, pz];
      if (!inside(p)) continue;
      const hil = sd === 1 ? [-0.2, 0.25, -0.2] : [0.25, 0.25, -0.24];
      const d = vnorm([px - hil[0] + (rnd() - 0.5) * 0.6, py - hil[1] + (rnd() - 0.5) * 0.6, pz - hil[2] + (rnd() - 0.5) * 0.6]), len = 0.05 + 0.04 * rnd(), e = [px + d[0] * len, py + d[1] * len, pz + d[2] * len];
      if (!inside(e)) continue;
      TREE.push({ a: p, b: e, r: 0.0046, r2: 0.0042, gen: 9, fill: true }); got++;
    }
  }
  const fibrotic = (y, rho) => sstep(0.12, -0.28, y) * (0.25 + 0.75 * sstep(0.58, 0.9, rho));
  function stamp(arr, cx, cy, cz, rad, v) {
    const ix0 = Math.max(0, Math.floor((cx - rad - VOX0) / VX - 0.5)), ix1 = Math.min(NX - 1, Math.ceil((cx + rad - VOX0) / VX + 0.5));
    const iy0 = Math.max(0, Math.floor((cy - rad - VOY0) / VX - 0.5)), iy1 = Math.min(NY - 1, Math.ceil((cy + rad - VOY0) / VX + 0.5));
    const iz0 = Math.max(0, Math.floor((cz - rad - VOZ0) / VX - 0.5)), iz1 = Math.min(NZ - 1, Math.ceil((cz + rad - VOZ0) / VX + 0.5));
    for (let iz = iz0; iz <= iz1; iz++) for (let iy = iy0; iy <= iy1; iy++) for (let ix = ix0; ix <= ix1; ix++) {
      const dx = VOX0 + (ix + 0.5) * VX - cx, dy = VOY0 + (iy + 0.5) * VX - cy, dz = VOZ0 + (iz + 0.5) * VX - cz;
      const cov = (rad - Math.sqrt(dx * dx + dy * dy + dz * dz)) / VX + 0.5;
      if (cov > 0) { const val = Math.round(v * (cov > 1 ? 1 : cov)), idx = (iz * NY + iy) * NX + ix; if (val > arr[idx]) arr[idx] = val; }
    }
  }
  const VOLS = {};
  function ensureVol(kind) {
    if (VOLS[kind]) return VOLS[kind];
    if (!TREE) makeTree();
    const VW = new Uint8Array(NX * NY * NZ), LU = new Uint8Array(NX * NY * NZ), rnd = rng(777);
    for (const sg of TREE) {
      let m = 1, plug = false;
      const my = (sg.a[1] + sg.b[1]) / 2;
      if (sg.gen >= 2 && !sg.fill) {
        if (kind === 'd' && my < 0.08 && sg.r > 0.006) { m = 2.4; plug = rnd() < 0.22; }
        else if (kind === 'f') { const mx = (sg.a[0] + sg.b[0]) / 2, mz = (sg.a[2] + sg.b[2]) / 2; if (fibrotic(my, Math.sqrt(mx * mx + mz * mz * INVB2)) > 0.35) m = 1.7; }
      }
      const dx = sg.b[0] - sg.a[0], dy = sg.b[1] - sg.a[1], dz = sg.b[2] - sg.a[2], len = Math.sqrt(dx * dx + dy * dy + dz * dz), n = Math.max(1, Math.ceil(len / 0.005));
      let ref = Math.abs(dy) < 0.8 * len ? [0, 1, 0] : [1, 0, 0];
      let off = vnorm(vcross([dx, dy, dz], ref)); if (sg.gen % 2) off = [-off[0], -off[1], -off[2]];
      for (let i = 0; i <= n; i++) {
        const t = i / n, cx = sg.a[0] + dx * t, cy = sg.a[1] + dy * t, cz = sg.a[2] + dz * t, r = (sg.r + (sg.r2 - sg.r) * t), R = r * m;
        if (sg.fill) { stamp(VW, cx, cy, cz, 0.0072, 175); continue; }
        stamp(VW, cx, cy, cz, R > 0.0072 ? R : 0.0072, R > 0.0072 ? 255 : 130 + 125 * (R / 0.0072));
        if (R >= 0.008 && !plug) stamp(LU, cx, cy, cz, R * (sg.gen === 0 ? 0.78 : 0.62), 255);
        if (sg.gen >= 1) { const o = R + r * 0.75, ra = r * 0.78; stamp(VW, cx + off[0] * o, cy + off[1] * o, cz + off[2] * o, ra > 0.0072 ? ra : 0.0072, ra > 0.0072 ? 255 : 130 + 125 * (ra / 0.0072)); }
      }
    }
    return (VOLS[kind] = { VW, LU });
  }
  let VWs = 0, LUs = 0;
  function sampleVol(V, x, y, z) {
    const fx = (x - VOX0) / VX - 0.5, fy = (y - VOY0) / VX - 0.5, fz = (z - VOZ0) / VX - 0.5;
    if (fx < 0 || fy < 0 || fz < 0 || fx >= NX - 1 || fy >= NY - 1 || fz >= NZ - 1) { VWs = LUs = 0; return; }
    const ix = fx | 0, iy = fy | 0, iz = fz | 0, tx = fx - ix, ty = fy - iy, tz = fz - iz, i0 = (iz * NY + iy) * NX + ix, sy = NX, sz = NX * NY;
    const a = V.VW, b = V.LU;
    const w000 = (1 - tx) * (1 - ty) * (1 - tz), w100 = tx * (1 - ty) * (1 - tz), w010 = (1 - tx) * ty * (1 - tz), w110 = tx * ty * (1 - tz);
    const w001 = (1 - tx) * (1 - ty) * tz, w101 = tx * (1 - ty) * tz, w011 = (1 - tx) * ty * tz, w111 = tx * ty * tz;
    VWs = (a[i0] * w000 + a[i0 + 1] * w100 + a[i0 + sy] * w010 + a[i0 + sy + 1] * w110 + a[i0 + sz] * w001 + a[i0 + sz + 1] * w101 + a[i0 + sz + sy] * w011 + a[i0 + sz + sy + 1] * w111) / 255;
    LUs = (b[i0] * w000 + b[i0 + 1] * w100 + b[i0 + sy] * w010 + b[i0 + sy + 1] * w110 + b[i0 + sz] * w001 + b[i0 + sz + 1] * w101 + b[i0 + sz + sy] * w011 + b[i0 + sz + sy + 1] * w111) / 255;
  }

  /* ---------- what is at each point of the chest (in CT numbers, Hounsfield units) ---------- */
  let TAG = 0;
  function spineHU(x, y, z) {
    const bx = x / 0.105, bz = (z + 0.47) / 0.088, d = bx * bx + bz * bz;
    if (d < 1) { TAG = 9; return d > 0.7 ? 430 : 230; }
    const cx = x / 0.062, cz = (z + 0.606) / 0.05, e = cx * cx + cz * cz;
    if (e < 0.36) { TAG = 9; return 24; }
    if (e < 1) { TAG = 9; return 320; }
    if (z < -0.56 && z > -0.66 && Math.abs(z + 0.61) < 0.016 && Math.abs(x) < 0.3 && Math.abs(x) > 0.05) { TAG = 9; return 300; }
    if (Math.abs(x) < 0.02 && z < -0.64 && z > -0.8) { TAG = 9; return 300; }
    return -9999;
  }
  function wallHU(x, y, z, rho, mus, nz, nb) {
    const th = Math.atan2(x, z * INVB), ath = Math.abs(th);
    if (!nb && rho > 0.955 && rho < 1.045 && ath > 0.14 && ath < 2.93) {
      const v = y - 0.075 * (1 - Math.cos(th)), k = Math.round((0.78 - v) / 0.135);
      if (k >= 0 && k <= 9 && Math.abs(v - (0.78 - 0.135 * k)) < 0.021) { TAG = 11; return 470 + nz * 60; }
    }
    if (!nb && ath > 1.75 && ath < 2.75 && rho > 1.045 && rho < 1.095 && rho < mus && y > -0.05 && y < 0.85) { TAG = 19; return 380 + nz * 50; }
    if (rho > mus) { TAG = 21; return -100 + nz * 24; }
    TAG = 20; return 46 + nz * 13;
  }
  function innerHU(x, y, z, rho, S, nz, V) {
    if (x > -0.36 && x < 0.40 && z > -0.45) {
      for (let i = 0; i < CAPS.length; i++) { const c = CAPS[i]; if (segD2(x, y, z, c[0], c[1], c[2], c[3], c[4], c[5]) < c[6]) { TAG = c[7]; return c[8] + nz * 12; } }
    }
    const hcx = HC[0] + (S.hx || 0), ex = (x - hcx) / HR[0], ey = (y - HC[1]) / HR[1], ez = (z - HC[2]) / HR[2], hd = ex * ex + ey * ey + ez * ez;
    if (hd < 1) { TAG = 3; return hd > 0.82 ? -78 + nz * 25 : 40 + nz * 9; }
    const P = S.lung || LUNG0, side = x < 0.03 ? 1 : 2;
    let inL = false, air = false, bx = x, by = y, bz = z, brho = rho;
    if (side === 1 ? x <= -0.1 : x >= 0.165) {
      if (S.ptx && side === 1) {
        air = inLung(1, x, y, z, rho, P, hcx);
        bx = HIL[0] + (x - HIL2[0]) / PS; by = HIL[1] + (y - HIL2[1]) / PS; bz = HIL[2] + (z - HIL2[2]) / PS;
        brho = Math.sqrt(bx * bx + bz * bz * INVB2);
        inL = inLung(1, bx, by, bz, brho, P, hcx);
      } else inL = inLung(side, x, y, z, rho, P, hcx);
    }
    if (air && !inL) { TAG = 18; return -1000 + nz * 12; }
    if (!inL) {
      sampleVol(V, x, y, z);
      if (LUs > 0.5) { TAG = y > 0.5 && x > -0.09 && x < 0.09 ? 7 : (x < 0 ? 24 : 25); return -1000; }
      if (VWs > 0.45) { TAG = y > 0.5 && x > -0.09 && x < 0.09 ? 7 : 0; return 34 + nz * 10; }
      if (S.xr && (side === 1 ? x <= -0.1 : x >= 0.165) && y < 0.1) { /* under the dome of the diaphragm: liver on the right; stomach (with its gas bubble) and spleen on the left */
        const dq = (side === 1 ? P.R : P.L).dome;
        if (dq && y < domeY(dq, x, z)) {
          if (side === 2) { const gq = (x - 0.52) / 0.17, gr = (y - domeY(dq, 0.52, 0.1) + 0.075) / 0.07, gs = (z - 0.1) / 0.22; if (gq * gq + gr * gr + gs * gs < 1) { TAG = 14; return -900; } }
          TAG = side === 1 ? 12 : 13; return side === 1 ? 58 : 46;
        }
      }
      if (y < -0.20) {
        let q = (x + 0.45) / 0.62, r = (y + 0.50) / 0.30, s = (z - 0.05) / 0.55;
        if (q * q + r * r + s * s < 1 && x < 0.17) { TAG = 12; return 58 + nz * 10; }
        q = (x - 0.62) / 0.17; r = (y + 0.50) / 0.20; s = (z + 0.30) / 0.20;
        if (q * q + r * r + s * s < 1) { TAG = 13; return 48 + nz * 10; }
        q = (x - 0.38) / 0.25; r = (y + 0.60) / 0.20; s = (z - 0.22) / 0.20;
        if (q * q + r * r + s * s < 1) { TAG = 14; return 26 + nz * 12; }
      }
      if (y < -0.36) return 22 + nz * 15;
      return (Math.abs(x - 0.03) < 0.2 ? -85 : 38) + nz * 25;
    }
    /* inside a lung */
    TAG = side;
    if (S.eff && side === 1) { const f = zf(x, y); if (z < f) { TAG = 15; return 8 + nz * 7; } }
    if (S.effU && side === 1 && y < effLvl(rho)) { TAG = 15; return 8 + nz * 7; } /* standing up the fluid sits at the bottom and climbs the chest wall (meniscus) */
    let hu = -850 - 38 * clamp(bz / 0.55, -1, 1) + (nz - 0.5) * 90;
    if (S.ptx && side === 1) hu += S.xr ? 330 : 190;
    sampleVol(V, bx, by, bz);
    let vw = VWs; const lu = LUs;
    if (S.copd) vw *= 0.7;
    hu = mix(hu, 36, vw > 1 ? 1 : vw);
    const fw = fissure(side, bx, by, bz); if (fw > 0) hu = mix(hu, -640, fw);
    if (S.eff && side === 1) { const q = z - zf(x, y); if (q < 0.09) hu = mix(hu, 24, 0.85 * (1 - q / 0.09)); }
    if (S.pna && side === 1) {
      const xo = S.xr ? 0.2 : 0, d = obl(x, y, z), top = 0.10 + xo * 0.6 + 0.14 * n3(x * 3, y * 3, z * 3); /* on the X-ray picture the whole lower zone is hazy, not only the back */
      const w = sstep(0.004, -0.012, d) * (1 - sstep(top, top + 0.07, y)) * (1 - sstep(0.02 + xo + 0.10 * n3(x * 4 + 2, y * 4, z * 4), 0.17 + xo + 0.10 * n3(x * 4 + 2, y * 4, z * 4), z));
      const gg = (d < 0.01 ? 1 : 0) * sstep(top + 0.22, top + 0.05, y) * (1 - w) * sstep(0.40, 0.55, n3(x * 7, y * 7, z * 7));
      if (w > 0.01) { hu = mix(hu, 40 + (nz - 0.5) * 30, w); if (w > 0.5) TAG = 17; }
      if (gg > 0) hu = mix(hu, -520, gg * 0.9);
    }
    if (S.mass && side === 1) {
      const mk = S.xr ? 1.25 : 1, dx = x - MS[0], dy = y - MS[1], dz = z - MS[2], dd = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dd < 0.2 * mk && dd > 1e-6) {
        const ix = dx / dd, iy = dy / dd, iz = dz / dd, sp = Math.max(0, n3(ix * 6 + 9, iy * 6 + 3, iz * 6 + 1) - 0.52);
        const re = MR * mk * (0.9 + 0.35 * n3(ix * 2.5 + 3, iy * 2.5 + 1, iz * 2.5 + 7) + 1.9 * sp), w = sstep(re * 1.06, re * 0.94, dd);
        if (w > 0) { hu = mix(hu, 42 + (nz - 0.5) * 26, w); if (dd < 0.45 * MR * mk) hu = mix(hu, 14, w * 0.9); if (w > 0.5) TAG = 16; }
      }
    }
    if (S.copd) {
      const U = sstep(-0.3, 0.7, y), e = 0.6 * n3(x * 15, y * 15, z * 15) + 0.4 * n3(x * 33 + 5, y * 33, z * 33);
      if (e > 0.66 - 0.17 * U) hu = -968 + (nz - 0.5) * 20; else hu -= 28;
      const bd = Math.sqrt((x - BU[0]) * (x - BU[0]) + (y - BU[1]) * (y - BU[1]) + (z - BU[2]) * (z - BU[2]));
      if (side === 1 && bd < BR + 0.012) { if (bd < BR - 0.007) { hu = -992 + nz * 8; TAG = 22; } else hu = -250; }
    }
    if (S.fib) {
      const wf = fibrotic(y, rho);
      if (wf > 0.3) {
        if (wf > 0.62) {
          const wl = worley(x * 22, y * 22, z * 22);
          if (wl[1] - wl[0] < 0.2) hu = -250 + (nz - 0.5) * 80; else hu = -945 + (nz - 0.5) * 25;
          TAG = 23;
        } else {
          const r = n3(x * 30, y * 30, z * 30), ridge = 1 - Math.abs(2 * r - 1);
          hu = ridge > 0.8 - 0.1 * wf ? -380 + (nz - 0.5) * 60 : hu * 0.86 - 60;
        }
      }
    }
    if (S.col && side === 1) {
      const ex2 = (x - CE[0]) / 0.19, ey2 = (y - CE[1]) / 0.32, ez2 = (z - CE[2]) / 0.155, dd = Math.sqrt(ex2 * ex2 + ey2 * ey2 + ez2 * ez2), w = sstep(1.05, 0.9, dd);
      if (w > 0) { hu = mix(hu, 46 + (nz - 0.5) * 24, w); if (w > 0.5) TAG = 17; }
    }
    if (lu > 0) hu = mix(hu, -1000, lu > 1 ? 1 : lu);
    return hu;
  }
  function huAt(x, y, z, S, nz, V) {
    TAG = 0;
    const rho = Math.sqrt(x * x + z * z * INVB2);
    if (rho > 1.2) return -1000;
    if (!S.nb && z < -0.36 && x > -0.32 && x < 0.32) { const hs = spineHU(x, y, z); if (hs > -900) return hs + nz * 24; }
    if (!S.nb && z > 0.535 && z < 0.645 && y > 0.1 && y < 0.84 && Math.abs(x) < (y > 0.7 ? 0.12 : 0.07)) { TAG = 10; return 340 + nz * 50; }
    if (!S.nb && y > 0.78 && y < 0.97) {
      const ax = Math.abs(x);
      if (segD2(ax, y, z, 0.04, 0.86, 0.52, 0.95, 0.90, 0.12) < 0.0009) { TAG = 19; return 430 + nz * 50; }
    }
    if (rho > 1.185) { TAG = 21; return 30; }
    let mus = 1.06; if (z < 0) mus += 0.075 * clamp(-z / 0.45, 0, 1) * (x < 0.55 && x > -0.55 ? 1 : 0.35);
    if (rho > CAV) return wallHU(x, y, z, rho, mus, nz, S.nb);
    return innerHU(x, y, z, rho, S, nz, V);
  }

  /* ---------- 3D shapes ---------- */
  const RIB_Y = Array.from({ length: 10 }, (_, k) => 0.78 - 0.135 * k);
  const MESHES = {};
  function meshFor(side, S) {
    const key = side + (S.lung ? 'c' : '') + (S.ptx && side === 1 ? 'p' : '') + (S.hx ? 'h' : '') + (S.xk || '');
    if (MESHES[key]) return MESHES[key];
    const P = S.lung || LUNG0, q = side === 1 ? P.R : P.L, nu = 28, nv = 18, verts = [], hcx = HC[0] + (S.hx || 0);
    for (let j = 0; j <= nv; j++) {
      const v = Math.PI * j / nv, cv = Math.cos(v), sv = Math.sin(v);
      for (let i = 0; i < nu; i++) {
        const u = TAU * i / nu;
        const tp = cv > 0 ? 1 - 0.3 * cv * cv : 1 + 0.08 * cv * cv; /* narrower at the top (apex), a little wider at the base */
        let px = q.cx + q.rx * sv * Math.cos(u) * tp, pz = q.cz + q.rz * sv * Math.sin(u) * tp;
        const yy = q.cy + q.ry * cv, rr = Math.sqrt(px * px + pz * pz * INVB2);
        if (rr > CAV * 0.985) { const k = CAV * 0.985 / rr; px *= k; pz *= k; }
        px = side === 1 ? Math.min(px, -0.105) : Math.max(px, 0.17);
        let py = yy + 0.32 * pz;
        if (q.dome) py = Math.max(py, domeY(q.dome, px, pz));
        const ex = (px - hcx) / (HR[0] * 1.06), ey = (py - HC[1]) / (HR[1] * 1.06), ez = (pz - HC[2]) / (HR[2] * 1.06), dd = Math.sqrt(ex * ex + ey * ey + ez * ez);
        if (dd < 1 && dd > 1e-6) { px = hcx + ex / dd * HR[0] * 1.06; py = HC[1] + ey / dd * HR[1] * 1.06; pz = HC[2] + ez / dd * HR[2] * 1.06; }
        if (S.ptx && side === 1) { px = HIL2[0] + PS * (px - HIL[0]); py = HIL2[1] + PS * (py - HIL[1]); pz = HIL2[2] + PS * (pz - HIL[2]); }
        verts.push([px, py, pz]);
      }
    }
    return (MESHES[key] = { nu, nv, verts });
  }
  let HEART = null;
  function heartMesh() {
    if (HEART) return HEART;
    const nu = 24, nv = 14, verts = [];
    for (let j = 0; j <= nv; j++) { const v = Math.PI * j / nv; for (let i = 0; i < nu; i++) { const u = TAU * i / nu; verts.push([HC[0] + HR[0] * Math.sin(v) * Math.cos(u), HC[1] + HR[1] * Math.cos(v), HC[2] + HR[2] * Math.sin(v) * Math.sin(u)]); } }
    return (HEART = { nu, nv, verts });
  }
  /* colour of a patch of lung in the 3D view (the case you chose) */
  function patch3(scen, side, px, py, pz) {
    if (scen === 'pneumonia' && side === 1 && obl(px, py, pz) < 0 && py < 0.16) return [150, 58, 64];
    if (scen === 'effusion' && side === 1 && pz < zf(px, py)) return [96, 150, 214];
    if (scen === 'collapse' && side === 1) { const e = Math.sqrt(((px - CE[0]) / 0.21) ** 2 + ((py - CE[1]) / 0.34) ** 2 + ((pz - CE[2]) / 0.17) ** 2); if (e < 1.15) return [110, 122, 156]; }
    if (scen === 'mass' && side === 1 && Math.hypot(px - MS[0], py - MS[1], pz - MS[2]) < 0.3) return [110, 36, 60];
    if (scen === 'copd') { if (side === 1 && Math.hypot(px - BU[0], py - BU[1], pz - BU[2]) < 0.26) return [190, 230, 250]; if (py > 0.25) return [150, 200, 230]; }
    if (scen === 'fibrosis' && py < -0.05) return [160, 146, 118];
    if (scen === 'bronchiectasis' && py < 0.06) return [182, 150, 214];
    if (scen === 'pneumothorax' && side === 1) return [236, 190, 196];
    return null;
  }


  /* the X-ray pictures use the same chest, with taller lungs that a dome-shaped diaphragm cuts off, and the patient standing up */
  const XDOME = { normal: [-0.10, -0.17, 0.30, 0.22], copd: [-0.30, -0.36, 0.14, 0.12], fibrosis: [-0.01, -0.08, 0.30, 0.22], collapse: [0.04, -0.17, 0.30, 0.22] };
  function xLung(k) {
    const d = XDOME[k] || XDOME.normal, big = k === 'copd';
    const R = Object.assign({}, LUNG0.R, big ? { cy: 0.04, ry: 0.85 } : { cy: 0.10, ry: 0.76 }), Lq = Object.assign({}, LUNG0.L, big ? { cy: 0.02, ry: 0.87 } : { cy: 0.08, ry: 0.78 });
    R.dome = { cx: -0.52, apex: d[0], a: d[2], b: d[3] }; Lq.dome = { cx: 0.55, apex: d[1], a: d[2], b: d[3] };
    return { R, L: Lq };
  }
  const XSC = {};
  function xScene(k) {
    if (XSC[k]) return XSC[k];
    const s = Object.assign({}, SC[k], { xr: true, nb: true, xk: k, lung: xLung(k) });
    if (k === 'effusion') { s.eff = false; s.effU = true; }
    return (XSC[k] = s);
  }
  /* the chest model, shared with the X-ray engine (xray.js) */
  let EMPTY = null;
  window.CHESTMODEL = {
    A, BD, SCENS, huAt, ensureVol, xScene, meshFor, heartMesh, patch3, domeY, effLvl, CE, MS, MR, BU, BR, HC, HR, CAPS,
    emptyVol: () => EMPTY || (EMPTY = { VW: new Uint8Array(NX * NY * NZ), LU: new Uint8Array(NX * NY * NZ) }),
    getTree: () => { if (!TREE) makeTree(); return TREE; },
    grid: { VX, VOX0, VOY0, VOZ0, NX, NY, NZ }
  };
})();

/* ---------- part 3: the X-ray page (from the Atlas xray.js) ---------- */
/* Chest X-ray 3D: a chest you can turn, and the chest X-ray it would give from that side (front, side or any angle).
   It uses the same chest model as "Chest scan 3D" (chestct.js): the soft parts (lungs, heart, vessels, fluid, masses) come from that model,
   the ribs, spine, breastbone and collar bones are added here, and the picture is made by adding up how much each ray is held back on its way through
   the chest (a "digitally reconstructed radiograph"). It is a teaching simulation, not a real patient X-ray. Nine cases: normal and eight common diseases. */
(function () {
  const { h, views, L, sound } = window.XRUI;
  const M = window.CHESTMODEL;
  if (!M) return;
  const TAU = Math.PI * 2, BD = M.BD, INVB2 = 1 / (BD * BD);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ---------- words: [English, Khmer, French] ---------- */
  const TXT = {
    title: ['Chest X-ray 3D', 'X-ray ទ្រូង 3D', 'Radiographie du thorax 3D'],
    sub: ['Turn the 3D chest and see the chest X-ray it would give from that side: from the front (PA), from the side, or at any angle. The 3D chest and the film are simulations drawn by this app. Most cases also have a real X-ray photo (free licence, with credit) on the Real X-ray tab.', 'បង្វិលទ្រូង 3D ហើយមើលរូបថតកាំរស្មី X ទ្រូងដែលវានឹងបង្ហាញពីជ្រុងនោះ៖ ពីមុខ (PA) ពីចំហៀង ឬមុំណាមួយ។ ទ្រូង 3D និងហ្វីលជាការក្លែងធ្វើដែលគូរដោយកម្មវិធីនេះ។ ករណីភាគច្រើនមានរូបថត X-ray ពិតផងដែរ (អាជ្ញាប័ណ្ណសេរី មានដាក់ឈ្មោះម្ចាស់) នៅផ្ទាំង «X-ray ពិត»។', 'Tournez le thorax en 3D et voyez la radiographie qu\'il donnerait sous cet angle : de face (PA), de profil ou sous n\'importe quel angle. Le thorax en 3D et le film sont des simulations dessinées par cette application. La plupart des cas ont aussi une vraie radiographie (licence libre, avec crédit) dans l\'onglet « Vraie radiographie ».'],
    draft: ['Simulation · draft for review', 'ការក្លែងធ្វើ · សេចក្តីព្រាង ត្រូវពិនិត្យ', 'Simulation · brouillon à relire'],
    case: ['Case', 'ករណី', 'Cas'], random: ['Random case', 'ករណីចៃដន្យ', 'Cas au hasard'],
    hint: ['Drag the chest to turn it. The dashed lines are the X-ray beam; the picture forms on the plate in front of you.', 'អូសទ្រូងដើម្បីបង្វិល។ បន្ទាត់ដាច់ៗគឺកាំរស្មី X ហើយរូបភាពកើតលើបន្ទះនៅពីមុខអ្នក។', 'Faites glisser le thorax pour le tourner. Les pointillés sont le faisceau de rayons X ; l\'image se forme sur la plaque devant vous.'],
    vPA: ['Front (PA)', 'ពីមុខ (PA)', 'Face (PA)'], vAP: ['Back (AP)', 'ពីក្រោយ (AP)', 'Dos (AP)'], vLL: ['Left side', 'ខាងឆ្វេង', 'Profil gauche'], vRL: ['Right side', 'ខាងស្តាំ', 'Profil droit'], vOb: ['Oblique', 'ទ្រេត', 'Oblique'],
    auto: ['Auto turn', 'បង្វិលដោយខ្លួនឯង', 'Rotation auto'], angle: ['Angle', 'មុំ', 'Angle'],
    nPA: ['PA view (from the front)', 'ទិដ្ឋភាព PA (ពីមុខ)', 'Vue PA (de face)'], nAP: ['AP view (from the back)', 'ទិដ្ឋភាព AP (ពីក្រោយ)', 'Vue AP (de dos)'], nLL: ['Left lateral view', 'ទិដ្ឋភាពចំហៀងឆ្វេង', 'Profil gauche'], nRL: ['Right lateral view', 'ទិដ្ឋភាពចំហៀងស្តាំ', 'Profil droit'], nOb: ['Oblique view', 'ទិដ្ឋភាពទ្រេត', 'Vue oblique'],
    tube: ['X-ray tube', 'បំពង់កាំរស្មី X', 'Tube RX'], plate: ['Plate', 'បន្ទះ', 'Plaque'],
    quiz: ['Quiz me', 'សាកល្បងខ្ញុំ', 'Teste-moi'], quizOff: ['Stop quiz', 'បញ្ចប់តេស្ត', 'Arrêter le quiz'],
    quizNote: ['The case is hidden. Turn the chest, look at the X-ray, then name the problem.', 'ករណីត្រូវបានលាក់។ បង្វិលទ្រូង មើលរូប X-ray ហើយដាក់ឈ្មោះបញ្ហា។', 'Le cas est caché. Tournez le thorax, regardez la radio, puis nommez le problème.'],
    whatDx: ['What is the diagnosis?', 'តើរោគវិនិច្ឆ័យអ្វី?', 'Quel est le diagnostic ?'],
    correct: ['Correct', 'ត្រូវ', 'Juste'], notQuite: ['Not quite. It is:', 'មិនទាន់ត្រូវ។ វាគឺ៖', 'Pas tout à fait. C\'est :'],
    nextCase: ['Next case', 'ករណីបន្ទាប់', 'Cas suivant'], score: ['Score', 'ពិន្ទុ', 'Score'],
    see: ['What you see', 'អ្វីដែលឃើញ', 'Ce que l\'on voit'], means: ['What it means', 'មានន័យថា', 'Ce que cela signifie'],
    go: ['Show me (front view)', 'បង្ហាញខ្ញុំ (ពីមុខ)', 'Montre-moi (de face)'], goSide: ['Side view', 'ទិដ្ឋភាពចំហៀង', 'Vue de profil'],
    disclaimer: ['For learning only. A real chest X-ray is read by a doctor with the whole patient history.', 'សម្រាប់សិក្សាប៉ុណ្ណោះ។ រូបថត X-ray ទ្រូងពិតត្រូវបានអានដោយគ្រូពេទ្យ ជាមួយប្រវត្តិអ្នកជំងឺទាំងមូល។', 'Pour apprendre uniquement. Une vraie radiographie est lue par un médecin avec toute l\'histoire du patient.'],
    sim: ['SIMULATION', 'ការក្លែងធ្វើ', 'SIMULATION'],
    making: ['Making the X-ray…', 'កំពុងបង្កើតរូប X-ray…', 'Préparation de la radio…'],
    realNote: ['The Simulation tab is drawn by this app. The Real X-ray tab shows real patient films with a free licence, taken from Wikimedia Commons with the author credited.', 'ផ្ទាំង «ការក្លែងធ្វើ» ត្រូវបានគូរដោយកម្មវិធីនេះ។ ផ្ទាំង «X-ray ពិត» បង្ហាញហ្វីលអ្នកជំងឺពិតដែលមានអាជ្ញាប័ណ្ណសេរី យកពី Wikimedia Commons ហើយដាក់ឈ្មោះម្ចាស់។', 'L\'onglet Simulation est dessiné par cette application. L\'onglet Vraie radiographie montre de vrais films de patients sous licence libre, pris sur Wikimedia Commons avec l\'auteur cité.'],
    simTab: ['Simulation', 'ការក្លែងធ្វើ', 'Simulation'], realTab: ['Real X-ray', 'X-ray ពិត', 'Vraie radiographie'],
    realTag: ['Real patient film · Wikimedia Commons', 'ហ្វីលអ្នកជំងឺពិត · Wikimedia Commons', 'Film d\'un vrai patient · Wikimedia Commons'],
    realDiff: ['This real example can differ from the simulation (side, lobe or size). Use it to learn the pattern.', 'ឧទាហរណ៍ពិតនេះអាចខុសពីការក្លែងធ្វើ (ខាង ផ្នែកសួត ឬទំហំ)។ ប្រើវាដើម្បីរៀនលំនាំ។', 'Cet exemple réel peut différer de la simulation (côté, lobe ou taille). Il sert à apprendre le motif.'],
    noReal: ['No free-licence real X-ray found for this case yet: only the simulation is shown.', 'មិនទាន់រកឃើញរូប X-ray ពិតដែលមានអាជ្ញាប័ណ្ណសេរីសម្រាប់ករណីនេះទេ៖ បង្ហាញតែការក្លែងធ្វើ។', 'Pas encore de vraie radiographie sous licence libre pour ce cas : seule la simulation est montrée.'],
    photoBy: ['Photo', 'រូបថត', 'Photo'], changes: ['Changes', 'ការកែប្រែ', 'Modifications'], licenceW: ['Licence', 'អាជ្ញាប័ណ្ណ', 'Licence'], realAlt: ['real chest X-ray', 'X-ray ទ្រូងពិត', 'vraie radiographie du thorax'],
    front: ['front', 'មុខ', 'avant'], back: ['back', 'ក្រោយ', 'arrière']
  };
  const x = k => L(TXT[k]);

  /* ---------- the nine cases ---------- */
  const SCENS = M.SCENS;
  const CASES = {
    normal: {
      name: ['Normal chest', 'ទ្រូងធម្មតា', 'Thorax normal'], yaw: 0,
      see: [
        ['Both lung fields are dark (air) with fine white branching lines: the blood vessels running out from the hila.', 'សួតទាំងពីរខ្មៅ (ខ្យល់) មានបន្ទាត់សសាខាស្តើងៗ៖ សរសៃឈាមដែលចេញពីគល់សួត។', 'Les deux champs pulmonaires sont noirs (air) avec de fines lignes blanches ramifiées : les vaisseaux qui partent des hiles.'],
        ['The heart sits in the middle, a little to the left, and is less than half the width of the chest. Its edges and both domes of the diaphragm are sharp.', 'បេះដូងនៅកណ្ដាល ទៅខាងឆ្វេងបន្តិច ហើយតូចជាងពាក់កណ្ដាលទទឹងទ្រូង។ គែមបេះដូង និងដំបូលក្រហូងពោះទាំងពីរច្បាស់។', 'Le cœur est au milieu, un peu à gauche, et mesure moins de la moitié de la largeur du thorax. Ses bords et les deux coupoles diaphragmatiques sont nets.'],
        ['The angles between the diaphragm and the chest wall (costophrenic angles) are sharp. The windpipe is a dark column in the midline. Ribs cross the lungs and the collar bones cross the tops.', 'មុំរវាងក្រហូងពោះ និងជញ្ជាំងទ្រូង (costophrenic) មុត។ បំពង់ខ្យល់ជាជួរខ្មៅនៅកណ្ដាល។ ឆ្អឹងជំនីឆ្លងកាត់សួត ហើយឆ្អឹងក្បាលពោះឆ្លងកាត់កំពូលសួត។', 'Les angles entre le diaphragme et la paroi (culs-de-sac costo-diaphragmatiques) sont aigus. La trachée est une colonne noire sur la ligne médiane. Les côtes croisent les poumons et les clavicules croisent les sommets.']
      ],
      means: ['This is the film to learn first. Read every X-ray the same way: is the heart a normal size, are the edges sharp, are both lungs equally dark, are the angles sharp, are the bones in place?', 'នេះជារូបដែលត្រូវរៀនមុនគេ។ អាន X-ray ទាំងអស់តាមរបៀបដូចគ្នា៖ ទំហំបេះដូងធម្មតាទេ គែមច្បាស់ទេ សួតទាំងពីរខ្មៅស្មើគ្នាទេ មុំមុតទេ ឆ្អឹងនៅត្រូវកន្លែងទេ?', 'C\'est la radio à apprendre en premier. Lisez toutes les radios de la même façon : la taille du cœur est-elle normale, les bords sont-ils nets, les deux poumons aussi noirs, les angles aigus, les os en place ?']
    },
    pneumonia: {
      name: ['Pneumonia (right lower lobe)', 'រលាកសួត (ផ្នែកក្រោមស្តាំ)', 'Pneumonie (lobe inférieur droit)'], yaw: 0,
      see: [
        ['A hazy white area in the right lower zone. The lung is not smaller.', 'តំបន់ស្រអាប់ពណ៌ស នៅផ្នែកក្រោមសួតស្តាំ។ សួតមិនតូចទេ។', 'Une zone blanche floue dans le champ inférieur droit. Le poumon n\'est pas plus petit.'],
        ['The right dome of the diaphragm is lost in the white area, but the right edge of the heart is still sharp: the disease is in the back of the chest, in the lower lobe (the silhouette sign).', 'ដំបូលក្រហូងពោះស្តាំបាត់ក្នុងតំបន់ស ប៉ុន្តែគែមបេះដូងខាងស្តាំនៅច្បាស់៖ ជំងឺនៅខាងក្រោយទ្រូង ក្នុងផ្នែកក្រោម (សញ្ញា silhouette)។', 'La coupole droite disparaît dans la zone blanche, mais le bord droit du cœur reste net : la maladie est à l\'arrière du thorax, dans le lobe inférieur (signe de la silhouette).'],
        ['Dark branching lines inside the white area are air-filled bronchi (air bronchograms). Turn to the side view: the white area lies at the back, above the diaphragm.', 'បន្ទាត់ខ្មៅមានសាខាក្នុងតំបន់សគឺទុយោខ្យល់ដែលមានខ្យល់ (air bronchogram)។ បង្វិលទៅចំហៀង៖ តំបន់សនៅខាងក្រោយ ពីលើក្រហូងពោះ។', 'Les lignes noires ramifiées dans la zone blanche sont des bronches remplies d\'air (bronchogramme aérien). De profil : la zone blanche est en arrière, au-dessus du diaphragme.']
      ],
      means: ['Pus and fluid fill the air sacs (consolidation), so that part of the lung blocks X-rays like soft tissue. Where the white touches the heart or the diaphragm, that edge disappears. Think of fever, cough, sputum and crackles; treat as infection and check the response.', 'ខ្ទុះ និងទឹកបំពេញថង់ខ្យល់ (consolidation) ដូច្នេះផ្នែកនោះនៃសួតរារាំងកាំរស្មី X ដូចជាលិកាទន់។ កន្លែងដែលសប៉ះបេះដូង ឬក្រហូងពោះ គែមនោះបាត់។ គិតដល់គ្រុន ក្អក ស្លេស្ម និងសំឡេងក្រេប៉ូច។ ព្យាបាលជាការឆ្លង ហើយតាមដានការឆ្លើយតប។', 'Du pus et du liquide remplissent les alvéoles (condensation) : cette partie du poumon arrête les rayons X comme un tissu mou. Là où le blanc touche le cœur ou le diaphragme, ce bord disparaît. Pensez à fièvre, toux, expectoration et crépitants ; traitez comme une infection et vérifiez la réponse.']
    },
    effusion: {
      name: ['Pleural effusion (right)', 'ទឹកក្នុងស្រោមសួត (ស្តាំ)', 'Épanchement pleural (droit)'], yaw: 0,
      see: [
        ['A dense white area at the bottom of the right chest. Its upper edge is curved and climbs the chest wall: the meniscus sign.', 'តំបន់សក្រាស់នៅបាតទ្រូងខាងស្តាំ។ គែមលើកោងឡើងតាមជញ្ជាំងទ្រូង៖ សញ្ញា meniscus។', 'Une zone blanche dense au bas du thorax droit. Son bord supérieur est incurvé et monte le long de la paroi : le signe du ménisque.'],
        ['The right costophrenic angle is blunted and the right dome of the diaphragm is hidden under the fluid. No lung vessels can be seen through it.', 'មុំ costophrenic ខាងស្តាំរាប ហើយដំបូលក្រហូងពោះស្តាំត្រូវបានលាក់នៅក្រោមទឹក។ មិនឃើញសរសៃឈាមសួតកាត់ទឹកទេ។', 'Le cul-de-sac costo-diaphragmatique droit est émoussé et la coupole droite est cachée sous le liquide. On ne voit pas les vaisseaux à travers.'],
        ['On the side view the fluid fills the back angle first and climbs the front and back walls, so the top edge is curved like a bowl.', 'ក្នុងទិដ្ឋភាពចំហៀង ទឹកបំពេញមុំក្រោយមុនគេ ហើយឡើងតាមជញ្ជាំងមុខ និងក្រោយ ដូច្នេះគែមលើកោងដូចចាន។', 'De profil, le liquide remplit d\'abord le cul-de-sac postérieur et monte sur les parois avant et arrière : le bord supérieur est incurvé comme un bol.']
      ],
      means: ['Fluid collects in the pleural space and sits at the bottom when the patient stands. About 200 mL is needed to blunt the angle on a front film; the side view and ultrasound show smaller amounts. A very large effusion can push the heart and windpipe to the other side. Tap it (thoracentesis) to find the cause.', 'ទឹកប្រមូលផ្តុំក្នុងចន្លោះស្រោមសួត ហើយនៅបាតពេលអ្នកជំងឺឈរ។ ត្រូវការប្រហែល ២០០ មីលីលីត្រ ដើម្បីឲ្យមុំរាបលើរូបថតពីមុខ ចំណែករូបចំហៀង និងអ៊ុលត្រាសោនបង្ហាញបរិមាណតិចជាង។ ទឹកច្រើនខ្លាំងអាចរុញបេះដូង និងបំពង់ខ្យល់ទៅម្ខាងទៀត។ ចាក់យកទឹក (thoracentesis) ដើម្បីរកមូលហេតុ។', 'Le liquide s\'accumule dans la plèvre et se place en bas quand le patient est debout. Il faut environ 200 mL pour émousser l\'angle sur un cliché de face ; le profil et l\'échographie montrent de plus petites quantités. Un très grand épanchement peut repousser le cœur et la trachée de l\'autre côté. Ponctionnez (thoracentèse) pour chercher la cause.']
    },
    pneumothorax: {
      name: ['Pneumothorax (right)', 'ខ្យល់ក្នុងស្រោមសួត (ស្តាំ)', 'Pneumothorax (droit)'], yaw: 0,
      see: [
        ['A thin white line (the edge of the lung, the visceral pleural line) with the lung on one side and NO lung vessels on the other side of it.', 'បន្ទាត់សស្តើង (គែមសួត visceral pleural line) សួតនៅម្ខាង ហើយមិនមានសរសៃឈាមសួតនៅម្ខាងទៀតទេ។', 'Une fine ligne blanche (le bord du poumon, ligne pleurale viscérale) avec le poumon d\'un côté et AUCUN vaisseau de l\'autre côté.'],
        ['The area between that line and the chest wall is black. The collapsed lung is smaller and a little whiter, close to the hilum.', 'តំបន់រវាងបន្ទាត់នោះ និងជញ្ជាំងទ្រូងខ្មៅ។ សួតដែលរួមតូចតូចជាង និងស់បន្តិច នៅជិតគល់សួត។', 'La zone entre cette ligne et la paroi est noire. Le poumon affaissé est plus petit et un peu plus blanc, près du hile.'],
        ['Look hard at the apex and the side edge; a small pneumothorax is easy to miss.', 'មើលឲ្យច្បាស់នៅកំពូល និងគែមចំហៀង។ ខ្យល់តិចៗងាយមើលរំលង។', 'Regardez bien le sommet et le bord latéral ; un petit pneumothorax passe facilement inaperçu.']
      ],
      means: ['Air has entered the pleural space and the lung has collapsed away from the wall. If the heart and windpipe are pushed to the other side and the diaphragm is pressed down, it is a tension pneumothorax: an emergency treated at once with a needle or chest tube, before any X-ray.', 'ខ្យល់បានចូលក្នុងចន្លោះស្រោមសួត ហើយសួតរួមចេញពីជញ្ជាំង។ បើបេះដូង និងបំពង់ខ្យល់ត្រូវរុញទៅម្ខាងទៀត ហើយក្រហូងពោះត្រូវសង្កត់ចុះ នោះគឺ tension pneumothorax ជាភាពបន្ទាន់ត្រូវព្យាបាលភ្លាមៗដោយម្ជុល ឬបំពង់ទ្រូង មុនថត X-ray។', 'De l\'air est entré dans la plèvre et le poumon s\'est décollé de la paroi. Si le cœur et la trachée sont repoussés de l\'autre côté et le diaphragme abaissé, c\'est un pneumothorax sous tension : une urgence traitée aussitôt par aiguille ou drain, avant toute radio.']
    },
    mass: {
      name: ['Lung mass (right upper zone)', 'ដុំសាច់សួត (តំបន់លើស្តាំ)', 'Masse pulmonaire (champ supérieur droit)'], yaw: 0,
      see: [
        ['A round, dense white shadow in the right upper zone, bigger than 3 cm, with an uneven, spiky edge (spiculated).', 'ស្រមោលសរាងមូលក្រាស់នៅតំបន់លើស្តាំ ធំជាង ៣ សង់ទីម៉ែត្រ មានគែមមិនរាបស្មើ មានបន្លា (spiculated)។', 'Une ombre blanche ronde et dense dans le champ supérieur droit, de plus de 3 cm, au bord irrégulier et spiculé.'],
        ['The ribs can be seen through it, and the rest of the lung is clear. There are no air bronchograms inside it (unlike pneumonia).', 'អាចមើលឃើញឆ្អឹងជំនីកាត់វា ហើយសួតផ្សេងទៀតច្បាស់។ គ្មាន air bronchogram នៅក្នុងវាទេ (ខុសពីរលាកសួត)។', 'On voit les côtes à travers, et le reste du poumon est clair. Il n\'y a pas de bronchogramme aérien dedans (contrairement à la pneumonie).'],
        ['Look at the right hilum and the windpipe for enlarged lymph nodes.', 'មើលគល់សួតស្តាំ និងបំពង់ខ្យល់ រកកូនកណ្តុរហើម។', 'Regardez le hile droit et la trachée à la recherche de ganglions augmentés.']
      ],
      means: ['A lung lesion bigger than 3 cm is called a mass and is a cancer until proven otherwise (smaller ones are nodules). The X-ray cannot decide: the next steps are a CT chest with contrast and a biopsy (bronchoscopy or CT-guided needle) for the diagnosis and the stage.', 'ដំបៅសួតធំជាង ៣ សង់ទីម៉ែត្រ ហៅថាដុំ ហើយគិតថាជាមហារីកទាល់តែបញ្ជាក់ថាមិនមែន (តូចជាងនេះហៅថា nodule)។ X-ray មិនអាចសម្រេចបានទេ៖ ជំហានបន្ទាប់គឺ CT ទ្រូងមានថ្នាំ និង biopsy (bronchoscopy ឬម្ជុលតាម CT) ដើម្បីរកអ្វីជាជំងឺ និងដំណាក់កាល។', 'Une lésion de plus de 3 cm est une masse, considérée comme un cancer jusqu\'à preuve du contraire (plus petite, c\'est un nodule). La radio ne tranche pas : on poursuit par un scanner thoracique injecté et une biopsie (bronchoscopie ou ponction sous scanner) pour le diagnostic et le stade.']
    },
    copd: {
      name: ['COPD with emphysema', 'COPD និងរលាកថង់ខ្យល់ (emphysema)', 'BPCO avec emphysème'], yaw: 0,
      see: [
        ['Both lungs are very dark (hyperlucent) and large; the diaphragm domes are low and flat.', 'សួតទាំងពីរខ្មៅខ្លាំង (hyperlucent) និងធំ។ ដំបូលក្រហូងពោះទាបនិងរាប។', 'Les deux poumons sont très noirs (hyperclairs) et grands ; les coupoles sont basses et aplaties.'],
        ['The lung vessels look thin and sparse toward the edges (pruning).', 'សរសៃឈាមសួតមើលទៅស្តើង និងតិច ឆ្ពោះទៅគែម (pruning)។', 'Les vaisseaux paraissent fins et rares vers la périphérie (raréfaction).'],
        ['A large black bubble with a very thin wall in the right upper zone is a bulla. On the side view the diaphragm is flat.', 'ពពុះខ្មៅធំ ជញ្ជាំងស្តើងខ្លាំងនៅតំបន់លើស្តាំ គឺ bulla។ ក្នុងទិដ្ឋភាពចំហៀង ក្រហូងពោះរាប។', 'Une grosse bulle noire à paroi très fine dans le champ supérieur droit est une bulle d\'emphysème. De profil, le diaphragme est plat.']
      ],
      means: ['Emphysema destroys air sacs and traps air, so the lungs are over-inflated. A chest X-ray can look normal in early COPD and cannot make the diagnosis: confirm with spirometry (post-bronchodilator FEV1/FVC below 0.70) and use the X-ray to look for bullae, other diseases and lung cancer.', 'emphysema បំផ្លាញថង់ខ្យល់ និងចាប់ខ្យល់ ដូច្នេះសួតប៉ោងខ្លាំង។ X-ray ទ្រូងអាចធម្មតាក្នុង COPD ដំបូង ហើយមិនអាចធ្វើរោគវិនិច្ឆ័យបានទេ៖ បញ្ជាក់ដោយ spirometry (FEV1/FVC ក្រោយថ្នាំពង្រីកទុយោ ក្រោម ០,៧០) ហើយប្រើ X-ray រក bulla ជំងឺផ្សេង និងមហារីកសួត។', 'L\'emphysème détruit les alvéoles et piège l\'air : les poumons sont distendus. Une radio peut être normale dans une BPCO débutante et ne fait pas le diagnostic : confirmez par spirométrie (VEMS/CVF post-bronchodilatateur < 0,70) et utilisez la radio pour chercher des bulles, d\'autres maladies et un cancer.']
    },
    fibrosis: {
      name: ['Pulmonary fibrosis (basal)', 'ជាលិកាសួតរឹង (fibrosis) នៅគល់', 'Fibrose pulmonaire (basale)'], yaw: 0,
      see: [
        ['A fine net of white lines (reticular pattern) at both bases and along the edges, with small round holes at the bottom edges (honeycombing).', 'បណ្ដាញបន្ទាត់សស្តើងៗ (reticular) នៅគល់សួតទាំងពីរ និងតាមគែម ជាមួយរន្ធមូលតូចៗនៅគែមក្រោម (honeycombing)។', 'Un fin réseau de lignes blanches (aspect réticulé) aux deux bases et sur les bords, avec de petits trous ronds en bas (rayon de miel).'],
        ['The lungs look small: the diaphragm domes are high. The edges of the heart and diaphragm look shaggy, not sharp.', 'សួតមើលទៅតូច៖ ដំបូលក្រហូងពោះខ្ពស់។ គែមបេះដូង និងក្រហូងពោះមើលទៅរោយ មិនច្បាស់។', 'Les poumons paraissent petits : les coupoles sont hautes. Les bords du cœur et du diaphragme sont flous, « chevelus ».'],
        ['The upper zones look much cleaner than the bases.', 'តំបន់លើស្អាតជាងគល់សួតច្រើន។', 'Les champs supérieurs sont bien plus clairs que les bases.']
      ],
      means: ['Scarring of the lung tissue (for example idiopathic pulmonary fibrosis) shrinks the lungs and makes them stiff. Patients have dry cough, breathlessness and fine "Velcro" crackles. A plain film is not enough: do a high-resolution CT (HRCT) and look for a cause (drugs, connective tissue disease, asbestos).', 'ស្នាមស្វិតនៃជាលិកាសួត (ឧទាហរណ៍ idiopathic pulmonary fibrosis) ធ្វើឲ្យសួតតូចនិងរឹង។ អ្នកជំងឺក្អកស្ងួត ហត់ និងមានសំឡេងក្រេប៉ូចដូច «Velcro»។ រូបថតធម្មតាមិនគ្រប់គ្រាន់ទេ៖ ធ្វើ CT ច្បាស់ខ្ពស់ (HRCT) ហើយរកមូលហេតុ (ថ្នាំ ជំងឺជាលិកាភ្ជាប់ អាបេស្ទូស)។', 'Une cicatrisation du tissu pulmonaire (par exemple la fibrose pulmonaire idiopathique) rétrécit et raidit les poumons. Toux sèche, essoufflement et râles crépitants « Velcro ». Une radio simple ne suffit pas : faites un scanner haute résolution (TDM-HR) et cherchez une cause (médicaments, connectivite, amiante).']
    },
    collapse: {
      name: ['Lobe collapse (right lower lobe)', 'ផ្នែកសួតរួមតូច (ផ្នែកក្រោមស្តាំ)', 'Atélectasie (lobe inférieur droit)'], yaw: 0,
      see: [
        ['A triangular white shadow (like a sail) behind the right side of the heart, with its point at the hilum.', 'ស្រមោលសរាងត្រីកោណ (ដូចក្បួនទូក) នៅខាងក្រោយបេះដូងខាងស្តាំ ចុងចង្អុលទៅគល់សួត។', 'Une ombre blanche triangulaire (en voile) derrière le bord droit du cœur, avec sa pointe au hile.'],
        ['The right dome of the diaphragm is raised and the heart is pulled a little to the right: the right lung has lost volume.', 'ដំបូលក្រហូងពោះស្តាំត្រូវលើកឡើង ហើយបេះដូងត្រូវទាញទៅខាងស្តាំបន្តិច៖ សួតស្តាំបាត់មាឌ។', 'La coupole droite est remontée et le cœur est tiré vers la droite : le poumon droit a perdu du volume.'],
        ['The rest of the right lung is darker and larger to fill the gap. Turn to the side view: the shadow lies at the back.', 'សួតស្តាំដែលនៅសល់ខ្មៅជាង និងធំជាងដើម្បីបំពេញចន្លោះ។ បង្វិលទៅចំហៀង៖ ស្រមោលនៅខាងក្រោយ។', 'Le reste du poumon droit est plus noir et plus grand pour combler. De profil, l\'ombre est située à l\'arrière.']
      ],
      means: ['A lobe collapses (atelectasis) when its bronchus is blocked and the air behind it is absorbed. The signs are shifts toward the collapse. Always ask what blocks the bronchus: a tumour, a mucus plug, a foreign body. This is a classic reason for bronchoscopy.', 'ផ្នែកសួតរួមតូច (atelectasis) កើតឡើងពេលទុយោរបស់វាស្ទះ ហើយខ្យល់ក្រោយវាត្រូវបានស្រូបយក។ សញ្ញាគឺការរុញទៅរកផ្នែកដែលរួម។ សួរជានិច្ចថាអ្វីស្ទះទុយោ៖ ដុំសាច់ ដុំស្លេស្ម វត្ថុបរទេស។ នេះជាមូលហេតុបុរាណនៃការធ្វើ bronchoscopy។', 'Un lobe s\'affaisse (atélectasie) quand sa bronche est bouchée et que l\'air derrière est résorbé. Les signes sont des déplacements vers le côté atteint. Demandez toujours ce qui bouche la bronche : tumeur, bouchon muqueux, corps étranger. C\'est une indication classique de bronchoscopie.']
    },
    bronchiectasis: {
      name: ['Bronchiectasis (lower zones)', 'ទុយោខ្យល់ពង្រីក (តំបន់ក្រោម)', 'Dilatations des bronches (zones basses)'], yaw: 0,
      see: [
        ['Thick parallel white lines ("tram tracks") and ring shadows in both lower zones, where the widened bronchi with thick walls are seen along their length or end-on.', 'បន្ទាត់សស្របក្រាស់ៗ («ផ្លូវរថភ្លើង») និងស្រមោលរង្វង់នៅតំបន់ក្រោមទាំងពីរ ជាកន្លែងដែលទុយោពង្រីកជញ្ជាំងក្រាស់ត្រូវបានឃើញតាមបណ្ដោយ ឬពីចុង។', 'De épaisses lignes blanches parallèles (« rails de tramway ») et des images en anneau aux deux bases : les bronches dilatées à paroi épaisse vues de long ou de bout.'],
        ['The lower zones look crowded and untidy. Blocked bronchi can be seen as white finger-like shadows (mucus plugs).', 'តំបន់ក្រោមមើលទៅចង្អៀតនិងរញ៉េរញ៉ៃ។ ទុយោស្ទះអាចឃើញជាស្រមោលសដូចម្រាមដៃ (ដុំស្លេស្ម)។', 'Les bases paraissent encombrées et désordonnées. Des bronches bouchées peuvent apparaître comme des ombres blanches en « doigts de gant » (bouchons muqueux).'],
        ['The upper zones are fairly clear.', 'តំបន់លើច្បាស់ល្មម។', 'Les champs supérieurs sont assez clairs.']
      ],
      means: ['Bronchiectasis is a permanent widening of the bronchi after repeated infection, TB, cystic fibrosis or immune problems. The plain X-ray can look almost normal; high-resolution CT shows the signet-ring sign (a bronchus wider than its artery). Treat infections, clear the sputum, and look for the cause.', 'bronchiectasis គឺការពង្រីកអចិន្ត្រៃយ៍នៃទុយោខ្យល់ បន្ទាប់ពីការឆ្លងម្តងហើយម្តងទៀត របេង cystic fibrosis ឬបញ្ហាភាពស៊ាំ។ X-ray ធម្មតាអាចស្ទើរធម្មតា ចំណែក CT ច្បាស់ខ្ពស់បង្ហាញ signet-ring sign (ទុយោធំជាងសរសៃឈាមរបស់វា)។ ព្យាបាលការឆ្លង បោសសម្អាតស្លេស្ម ហើយរកមូលហេតុ។', 'Les bronchectasies sont une dilatation permanente des bronches après infections répétées, tuberculose, mucoviscidose ou déficit immunitaire. La radio simple peut être presque normale ; le scanner haute résolution montre le signe de la bague à chaton (bronche plus large que son artère). Traitez les infections, drainez les sécrétions et cherchez la cause.']
    }
  };
  const SC = SCENS.filter(k => CASES[k]);

  /* ---------- the bones (the CT model leaves them out here: they are added below) ---------- */
  const RIBS = Array.from({ length: 12 }, (_, k) => ({ yp: 0.90 - 0.105 * k, ya: k <= 6 ? 0.80 - 0.16 * k : -0.16 - 0.07 * (k - 6), th0: [0.16, 0.16, 0.16, 0.16, 0.16, 0.16, 0.16, 0.5, 0.8, 1.1, 1.5, 1.9][k] }));
  const RIB_HALF = 0.022, RIB_MU = 1.3;
  /* height of a rib along its curve: lowest at the breastbone, highest at the spine; the slope is steady when seen from the front */
  const ribY = (r, th) => { const sn = Math.sin(th) / 2; return r.ya + (r.yp - r.ya) * (th < Math.PI / 2 ? sn : 1 - sn); };
  function segD2(px, py, pz, ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz || 1e-9;
    let t = ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = px - (ax + dx * t), qy = py - (ay + dy * t), qz = pz - (az + dz * t);
    return qx * qx + qy * qy + qz * qz;
  }
  /* how much extra the bone holds the X-rays back at a point (in water units); 0 where there is no bone */
  function boneMu(x, y, z) {
    const ax = Math.abs(x);
    let mu = 0;
    const rho = Math.sqrt(x * x + z * z * INVB2);
    if (rho > 0.955 && rho < 1.045) {
      const th = Math.abs(Math.atan2(x, z / BD));
      /* the front part of a rib is mostly cartilage and holds back much less than the bony back part, as on a real film */
      if (th < 2.93) for (let k = 0; k < 12; k++) { const r = RIBS[k]; if (th > r.th0 && Math.abs(y - ribY(r, th)) < RIB_HALF) { mu = RIB_MU * (0.15 + 0.85 * clamp((th - 1.1) / 0.9, 0, 1)) * (1 - 0.7 * Math.exp(-(((th - 1.57) / 0.4) ** 2))); break; } }
    }
    if (z < -0.33 && ax < 0.34) {
      const ph = (0.9525 - y) / 0.105, fr = ph - Math.floor(ph), disc = fr < 0.09 || fr > 0.91;
      const bx = x / 0.105, bz = (z + 0.47) / 0.088, d = bx * bx + bz * bz;
      if (d < 1) mu = Math.max(mu, (disc ? 0.3 : 0.45) + (d > 0.72 ? 0.1 : 0));
      const cx = x / 0.062, cz = (z + 0.606) / 0.05, e = cx * cx + cz * cz;
      if (e > 0.36 && e < 1) mu = Math.max(mu, 0.4);
      if (ax < 0.02 && z < -0.64 && z > -0.8) mu = Math.max(mu, 0.45);
      if (ax > 0.05 && ax < 0.28 && Math.abs(z + 0.606) < 0.016 && fr > 0.38 && fr < 0.62) mu = Math.max(mu, 0.3);
    }
    if (z > 0.535 && z < 0.645 && y > -0.12 && y < 0.84 && ax < (y > 0.7 ? 0.12 : y > -0.04 ? 0.065 : 0.03)) mu = Math.max(mu, 0.7);
    if (y > 0.72 && segD2(ax, y, z, 0.05, 0.80, 0.52, 1.0, 0.97, 0.10) < 0.026 * 0.026) mu = Math.max(mu, 1.2);
    return mu;
  }

  /* ---------- the volume: how much each little cube of the chest holds back the X-rays ---------- */
  const VX = M.grid.VX, X0 = -1.22, Y0 = -0.744, Z0 = -0.76, GX = 204, GY = 150, GZ = 128;
  const OFX = Math.round((X0 - M.grid.VOX0) / VX), OFY = Math.round((Y0 - M.grid.VOY0) / VX), OFZ = Math.round((Z0 - M.grid.VOZ0) / VX); /* shift to the airway/vessel volume */
  const NCX = GX >> 1, NCY = GY >> 1, NCZ = GZ >> 1, MU = 120; /* the stored number is 120 x the density relative to water */
  const VESSEL_MU = 1.04, WALL_K = 0.4;
  let BONE = null, boneJob = null;
  const CACHE = {};
  function boneBuilder() {
    const B = new Uint8Array(GX * GY * GZ); let iy = 0;
    const xs = new Float32Array(GX).map((_, i) => X0 + (i + 0.5) * VX), zs = new Float32Array(GZ).map((_, i) => Z0 + (i + 0.5) * VX);
    const o = [-0.25 * VX, 0.25 * VX];
    return {
      prog: () => iy / GY,
      step(ms) {
        const t0 = performance.now();
        for (; iy < GY; iy++) {
          const y = Y0 + (iy + 0.5) * VX;
          for (let iz = 0; iz < GZ; iz++) {
            const z = zs[iz], base = (iy * GZ + iz) * GX;
            for (let ix = 0; ix < GX; ix++) {
              const px = xs[ix], rho = Math.sqrt(px * px + z * z * INVB2), ax = Math.abs(px);
              const cand = (rho > 0.93 && rho < 1.07) || (z < -0.3 && ax < 0.36) || (z > 0.5 && ax < 0.16 && y > -0.2) || (y > 0.7 && y < 1.02 && segD2(ax, y, z, 0.05, 0.80, 0.52, 1.0, 0.97, 0.10) < 0.0036);
              if (!cand) continue;
              let sum = 0;
              for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) sum += boneMu(px + o[a], y + o[b], z + o[c]);
              B[base + ix] = Math.round(sum / 8 * MU);
            }
          }
          if (performance.now() - t0 > ms) { iy++; return false; }
        }
        BONE = B; return true;
      }
    };
  }
  function caseBuilder(k) {
    const s = M.xScene(k), V0 = M.emptyVol();
    const coarse = new Float32Array(NCX * NCY * NCZ), F = new Uint8Array(GX * GY * GZ);
    let phase = 0, cz = 0, cy = 0, fy = 0, V = null;
    const axis = (n, nc) => { const i0 = new Int32Array(n), w = new Float32Array(n); for (let i = 0; i < n; i++) { const t = (i - 0.5) / 2, c = Math.floor(t); const cc = clamp(c, 0, nc - 2); i0[i] = cc; w[i] = clamp(t - cc, 0, 1); } return { i0, w }; };
    const ax = axis(GX, NCX), ay = axis(GY, NCY), az = axis(GZ, NCZ);
    const copdK = s.copd ? 0.7 : 1;
    return {
      k, prog: () => phase === 0 ? 0 : phase === 1 ? 0.05 + 0.65 * (cz * NCY + cy) / (NCZ * NCY) : 0.7 + 0.3 * fy / GY,
      step(ms) {
        const t0 = performance.now();
        if (phase === 0) { V = M.ensureVol(s.vol); phase = 1; if (performance.now() - t0 > ms) return false; }
        if (phase === 1) {
          while (cz < NCZ) {
            const z = Z0 + (2 * cz + 1) * VX, y = Y0 + (2 * cy + 1) * VX, base = (cy * NCZ + cz) * NCX;
            for (let cx = 0; cx < NCX; cx++) {
              const px = X0 + (2 * cx + 1) * VX, hu = M.huAt(px, y, z, s, 0.5, V0);
              coarse[base + cx] = hu <= -1000 ? 0 : (hu + 1000) / 1000 * (px * px + z * z * INVB2 > 0.875 ? WALL_K : 1); /* a slim patient: the chest wall holds back less than the model's thick wall */
            }
            cy++; if (cy >= NCY) { cy = 0; cz++; }
            if (performance.now() - t0 > ms) return false;
          }
          phase = 2;
        }
        if (!BONE) return false;
        const B = BONE, VW = V.VW, LU = V.LU, NXv = M.grid.NX, NYv = M.grid.NY, NZv = M.grid.NZ;
        for (; fy < GY; fy++) {
          const y0 = ay.i0[fy], wy = ay.w[fy], ixv = fy + OFY;
          for (let iz = 0; iz < GZ; iz++) {
            const z0 = az.i0[iz], wz = az.w[iz];
            const r00 = (y0 * NCZ + z0) * NCX, r01 = (y0 * NCZ + z0 + 1) * NCX, r10 = ((y0 + 1) * NCZ + z0) * NCX, r11 = ((y0 + 1) * NCZ + z0 + 1) * NCX;
            const w00 = (1 - wy) * (1 - wz), w01 = (1 - wy) * wz, w10 = wy * (1 - wz), w11 = wy * wz;
            const base = (fy * GZ + iz) * GX, izv = iz + OFZ, vyOK = ixv >= 0 && ixv < NYv && izv >= 0 && izv < NZv;
            for (let ix = 0; ix < GX; ix++) {
              const c0 = ax.i0[ix], wx = ax.w[ix], c1 = c0 + 1;
              let d = (coarse[r00 + c0] * (1 - wx) + coarse[r00 + c1] * wx) * w00 + (coarse[r01 + c0] * (1 - wx) + coarse[r01 + c1] * wx) * w01 + (coarse[r10 + c0] * (1 - wx) + coarse[r10 + c1] * wx) * w10 + (coarse[r11 + c0] * (1 - wx) + coarse[r11 + c1] * wx) * w11;
              const bn = B[base + ix];
              if (d < 0.004 && !bn) { F[base + ix] = 0; continue; }
              if (vyOK) {
                const xv = ix + OFX;
                if (xv >= 0 && xv < NXv) {
                  const iv = (izv * NYv + ixv) * NXv + xv, vw = VW[iv], lu = LU[iv];
                  if (vw) { const q = Math.min(1, vw / 255 * copdK); d += (VESSEL_MU - d) * q; }
                  if (lu) d *= 1 - lu / 255;
                }
              }
              const v = Math.round(d * MU + bn); F[base + ix] = v > 255 ? 255 : v;
            }
          }
          if (performance.now() - t0 > ms) { fy++; return false; }
        }
        CACHE[k] = F; return true;
      }
    };
  }

  /* ---------- the picture: add up the rays ---------- */
  const NCOL = 278, UC = 0.009, UMAX = NCOL * UC / 2, YT = 1.06, NROW = 191, NSTEP = Math.ceil(2.5 / VX);
  const NCV = 209, UVMAX = NCV * VX / 2; /* one ray per cube column, then the picture is smoothed up to NCOL columns */
  const tab = new Int32Array(NCV * NSTEP), cnt = new Int32Array(NCV);
  const SUMS = new Float32Array(GY * NCV), ATT = new Float32Array(NCOL * NROW), GRAY = new Float32Array(NCOL * NROW), TMP = new Float32Array(NCOL * NROW), BLUR = new Float32Array(NCOL * NROW);
  const CJ = new Int32Array(NCOL), CT_ = new Float32Array(NCOL);
  for (let c = 0; c < NCOL; c++) { const g = (-UMAX + (c + 0.5) * UC + UVMAX) / VX - 0.5, j = clamp(Math.floor(g), 0, NCV - 2); CJ[c] = j; CT_[c] = clamp(g - j, 0, 1); }
  function buildTable(yaw) {
    const ct = Math.cos(yaw), st = Math.sin(yaw), wm = 1.25;
    for (let c = 0; c < NCV; c++) {
      const u = -UVMAX + (c + 0.5) * VX; let n = 0;
      for (let i = 0; i < NSTEP; i++) {
        const w = -wm + (i + 0.5) * VX, px = u * ct - w * st, pz = u * st + w * ct, ix = Math.floor((px - X0) / VX), iz = Math.floor((pz - Z0) / VX);
        if (ix >= 0 && ix < GX && iz >= 0 && iz < GZ) tab[c * NSTEP + n++] = iz * GX + ix;
      }
      cnt[c] = n;
    }
  }
  const WIN = { lo: 0.12, hi: 1.5, gamma: 0.9 };
  function makeImage(vol, yaw, out) {
    buildTable(yaw);
    const k = VX / MU;
    for (let iy = 0; iy < GY; iy++) {
      const base = iy * GZ * GX, ob = iy * NCV;
      for (let c = 0; c < NCV; c++) { let s = 0; const o = c * NSTEP, n = cnt[c]; for (let j = 0; j < n; j++) s += vol[base + tab[o + j]]; SUMS[ob + c] = s * k; }
    }
    for (let r = 0; r < NROW; r++) {
      const y = YT - (r + 0.5) * UC, f = (y - Y0) / VX - 0.5, i0 = Math.floor(f), t = f - i0, o = r * NCOL;
      if (i0 < 0 || i0 >= GY - 1) { for (let c = 0; c < NCOL; c++) ATT[o + c] = 0; continue; }
      const a = i0 * NCV, b = a + NCV;
      for (let c = 0; c < NCOL; c++) { const j = CJ[c], tj = CT_[c]; ATT[o + c] = (SUMS[a + j] * (1 - tj) + SUMS[a + j + 1] * tj) * (1 - t) + (SUMS[b + j] * (1 - tj) + SUMS[b + j + 1] * tj) * t; }
    }
    /* grey level, then a little sharpening like the processing of a digital X-ray */
    const span = WIN.hi - WIN.lo;
    for (let i = 0; i < NCOL * NROW; i++) { const g = (ATT[i] - WIN.lo) / span; GRAY[i] = g < 0 ? 0 : g > 1 ? 1 : g; }
    const R = 3; /* box blur, across then down */
    for (let r = 0; r < NROW; r++) for (let c = 0; c < NCOL; c++) {
      let s = 0, n = 0; const o = r * NCOL;
      for (let dx = -R; dx <= R; dx++) { const cc = c + dx; if (cc < 0 || cc >= NCOL) continue; s += GRAY[o + cc]; n++; }
      TMP[o + c] = s / n;
    }
    for (let r = 0; r < NROW; r++) for (let c = 0; c < NCOL; c++) {
      let s = 0, n = 0;
      for (let dy = -R; dy <= R; dy++) { const rr = r + dy; if (rr < 0 || rr >= NROW) continue; s += TMP[rr * NCOL + c]; n++; }
      BLUR[r * NCOL + c] = s / n;
    }
    const d = out.data;
    for (let i = 0; i < NCOL * NROW; i++) {
      let g = GRAY[i] + 0.9 * (GRAY[i] - BLUR[i]);
      g = g < 0 ? 0 : g > 1 ? 1 : g;
      g = Math.pow(g, WIN.gamma);
      const nz = ((Math.imul(i, 2654435761) >>> 0) / 4294967296 - 0.5) * 0.02;
      const v = clamp((g + (g > 0.02 ? nz : 0)) * 255, 0, 255), o = i * 4;
      d[o] = v; d[o + 1] = v; d[o + 2] = v * 0.99 + 1; d[o + 3] = 255;
    }
  }

  const LABEL = { name: 'Dr. KHOEURN Davin', role: 'Pulmonologist', app: 'Dr.Share Lecture Hub', what: 'Chest X-ray' };
  const GOOD = () => { try { sound.play('good'); } catch (e) { /* no sound */ } }, BAD = () => { try { sound.play('bad'); } catch (e) { /* no sound */ } };

  views.chestx = main => {
    const state = { scen: 'normal', quiz: false, target: null, picked: null, right: 0, total: 0, real: false, pi: 0 };
    const cam = { yaw: 0, pitch: 0.2, ty: null, tp: null };
    let auto = false, drag = null, alive = true, raf = 0, last3 = 0, job = null, drawnYaw = 99, drawnCase = '', viewKey = '', lastSlider = 0, redraw = true;
    const wrap = a => a - TAU * Math.round(a / TAU);

    const c3 = h('canvas', { class: 'lus-3d', tabindex: 0, role: 'img', 'aria-label': 'Interactive 3D chest with the X-ray beam and plate. Drag to turn it.' });
    const cs = h('canvas', { class: 'cts-slice', role: 'img', 'aria-label': 'Simulated chest X-ray' });
    const small = document.createElement('canvas'); small.width = NCOL; small.height = NROW;
    const sctx = small.getContext('2d'), ctx3 = c3.getContext('2d'), ctxS = cs.getContext('2d');
    cs.width = NCOL * 2; cs.height = NROW * 2;
    const img = sctx.createImageData(NCOL, NROW);
    const caseBar = h('div', { class: 'lus-bar' }), quizBar = h('div', { class: 'lus-bar' }), infoBox = h('div', { class: 'lus-find' });
    const viewLine = h('h3', { style: 'margin:0' });
    const angleVal = h('span', { class: 'muted small' });
    const slider = h('input', { type: 'range', class: 'cts-range', min: '-180', max: '180', step: '1', value: '0', 'aria-label': 'Angle of the X-ray beam', oninput: e => { cam.yaw = (+e.target.value) * Math.PI / 180; cam.ty = null; cam.tp = null; auto = false; syncView(); } });
    const autoBtn = h('button', { type: 'button', class: 'chip', onclick: () => { auto = !auto; cam.ty = null; syncView(); } }, x('auto'));
    const turnTo = yaw => { cam.ty = yaw; cam.tp = 0.2; auto = false; syncView(); };
    const viewBar = h('div', { class: 'lus-bar' },
      h('button', { type: 'button', class: 'chip', onclick: () => turnTo(0) }, x('vPA')), h('button', { type: 'button', class: 'chip', onclick: () => turnTo(-Math.PI / 2) }, x('vLL')),
      h('button', { type: 'button', class: 'chip', onclick: () => turnTo(Math.PI / 2) }, x('vRL')), h('button', { type: 'button', class: 'chip', onclick: () => turnTo(Math.PI) }, x('vAP')),
      h('button', { type: 'button', class: 'chip', onclick: () => turnTo(-0.75) }, x('vOb')), autoBtn);
    function syncView() { autoBtn.classList.toggle('on', auto); }

    function buildCaseBar() {
      caseBar.textContent = '';
      if (state.quiz) caseBar.append(h('span', { class: 'muted small' }, x('quizNote')));
      else caseBar.append(h('span', { class: 'muted small' }, x('case') + ':'), SC.map(k => h('button', { type: 'button', class: 'chip' + (state.scen === k ? ' on' : ''), onclick: () => chooseCase(k) }, L(CASES[k].name))));
      caseBar.append(h('button', { type: 'button', class: 'chip', onclick: randomCase }, '🎲 ' + x('random')));
    }
    function buildQuizBar() { quizBar.textContent = ''; quizBar.append(h('button', { type: 'button', class: 'chip' + (state.quiz ? ' on' : ''), onclick: toggleQuiz }, state.quiz ? x('quizOff') : x('quiz'))); }
    function buildInfo() {
      infoBox.textContent = '';
      const cdef = CASES[state.quiz ? (state.picked ? state.target : null) : state.scen];
      const detail = c => [h('h3', {}, L(c.name)), h('b', { class: 'small' }, x('see')), h('ul', {}, c.see.map(s => h('li', {}, L(s)))), h('b', { class: 'small' }, x('means')), h('p', {}, L(c.means))];
      if (!state.quiz) {
        infoBox.append(detail(cdef), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => turnTo(cdef.yaw) }, x('go')), h('button', { type: 'button', class: 'btn', onclick: () => turnTo(-Math.PI / 2) }, x('goSide'))));
      } else if (!state.picked) {
        infoBox.append(h('h3', {}, x('whatDx')), h('div', { class: 'lus-q' }, SC.map(k => h('button', { type: 'button', class: 'btn', onclick: () => pick(k) }, L(CASES[k].name)))), state.total ? h('p', { class: 'muted small' }, x('score') + ': ' + state.right + ' / ' + state.total) : null);
      } else {
        const ok = state.picked === state.target;
        infoBox.append(h('p', { class: ok ? 'lus-ok' : 'lus-no' }, ok ? '✓ ' + x('correct') : '✗ ' + x('notQuite')), detail(CASES[state.target]),
          h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary', onclick: nextQuiz }, x('nextCase')), h('span', { class: 'muted small' }, x('score') + ': ' + state.right + ' / ' + state.total)));
      }
      infoBox.append(h('p', { class: 'source' }, x('disclaimer')), h('p', { class: 'muted small' }, x('realNote')));
    }
    function pick(k) { state.picked = k; state.total++; if (k === state.target) { state.right++; GOOD(); } else BAD(); buildInfo(); buildQuizBar(); buildPhoto(); }
    function newTarget() { let k; do { k = SC[Math.floor(Math.random() * SC.length)]; } while (k === state.target && SC.length > 1); state.target = k; state.scen = k; state.picked = null; redraw = true; turnTo(0); }
    function nextQuiz() { newTarget(); refreshAll(); }
    function toggleQuiz() {
      state.quiz = !state.quiz; state.right = 0; state.total = 0; state.picked = null;
      if (state.quiz) newTarget(); else { state.scen = 'normal'; state.target = null; }
      refreshAll();
    }
    function chooseCase(k) { state.scen = k; redraw = true; turnTo(CASES[k].yaw); refreshAll(); }
    function randomCase() {
      if (state.quiz) { nextQuiz(); return; }
      let k; do { k = SC[Math.floor(Math.random() * SC.length)]; } while (k === state.scen); chooseCase(k);
    }
    /* ---------- real X-ray photos (free licence) next to the simulation ---------- */
    const PH = window.XRAY_PHOTOS || {};
    const modeBar = h('div', { class: 'lus-bar' }), photoBox = h('figure', { class: 'xr-fig' });
    photoBox.style.display = 'none';
    function photosFor() { const k = state.quiz ? (state.picked ? state.target : null) : state.scen; return k && PH[k] ? PH[k] : []; }
    function buildPhoto() {
      const list = photosFor(), noQuiz = !(state.quiz && !state.picked);
      if (!list.length) state.real = false;
      if (state.pi >= list.length) state.pi = 0;
      modeBar.textContent = ''; photoBox.textContent = '';
      if (list.length) {
        modeBar.append(h('button', { type: 'button', class: 'chip' + (state.real ? '' : ' on'), onclick: () => { state.real = false; state.pi = 0; redraw = true; buildPhoto(); } }, x('simTab')),
          h('button', { type: 'button', class: 'chip' + (state.real ? ' on' : ''), onclick: () => { state.real = true; buildPhoto(); } }, x('realTab')));
        if (state.real && list.length > 1) list.forEach((p, i) => modeBar.append(h('button', { type: 'button', class: 'chip' + (i === state.pi ? ' on' : ''), 'aria-label': L(p.t), onclick: () => { state.pi = i; buildPhoto(); } }, String(i + 1))));
      } else if (noQuiz && !state.quiz) modeBar.append(h('span', { class: 'muted small' }, x('noReal')));
      cs.style.display = state.real ? 'none' : ''; photoBox.style.display = state.real ? '' : 'none';
      if (state.real) {
        const p = list[state.pi];
        viewLine.textContent = L(p.t);
        photoBox.append(h('img', { class: 'xr-photo', src: 'media/xray/' + p.f, alt: L(p.t) + ' (' + x('realAlt') + ')', loading: 'lazy' }),
          h('figcaption', { class: 'small' }, h('span', { class: 'tag ok' }, x('realTag')), h('p', {}, L(p.n)), h('p', { class: 'muted' }, x('realDiff')),
            h('p', { class: 'source' }, x('photoBy') + ': ' + p.a + ' · ' + x('licenceW') + ': ', h('a', { href: p.lu, target: '_blank', rel: 'noopener' }, p.lic), ' · ', h('a', { href: p.p, target: '_blank', rel: 'noopener' }, 'Wikimedia Commons'), ' · ' + x('changes') + ': ' + L(p.c))));
      }
    }
    function refreshAll() { buildCaseBar(); buildQuizBar(); buildInfo(); buildPhoto(); redraw = true; }

    main.append(
      h('header', { class: 'page-head' }, h('h1', {}, x('title')), h('p', {}, x('sub')), h('p', { class: 'lus-credit', 'data-notr': true }, LABEL.app + ' · ' + LABEL.name + ', ' + LABEL.role + ' · ' + LABEL.what), h('span', { class: 'tag draft' }, x('draft'))),
      h('div', { class: 'lus-split' },
        h('section', { class: 'card' }, caseBar, c3, h('p', { class: 'muted small' }, x('hint')), viewBar, h('div', { class: 'row', style: 'align-items:center;gap:8px' }, h('b', { class: 'small' }, x('angle')), angleVal), slider),
        h('section', { class: 'card' }, modeBar, viewLine, cs, photoBox, quizBar, infoBox)));

    /* ---------- the X-ray picture on the page ---------- */
    function viewNameKey(yaw) {
      const a = Math.abs(yaw);
      return a < 0.12 ? 'nPA' : a > Math.PI - 0.12 ? 'nAP' : Math.abs(yaw - Math.PI / 2) < 0.12 ? 'nRL' : Math.abs(yaw + Math.PI / 2) < 0.12 ? 'nLL' : 'nOb';
    }
    function pill(ctx, txt, px, py, align, color, size) {
      ctx.font = 'bold ' + size + 'px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = align;
      const w = ctx.measureText(txt).width + 12, x0 = align === 'left' ? px - 6 : align === 'right' ? px - w + 6 : px - w / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x0, py - size * 0.75, w, size * 1.5); ctx.fillStyle = color; ctx.fillText(txt, px, py);
    }
    function decorate(yaw) {
      const W2 = cs.width, H2 = cs.height, fs = clamp(0.68 / ((cs.clientWidth || W2) / W2), 1, 1.5), ct = Math.cos(yaw), st = Math.sin(yaw);
      let psz = 14 * fs, t1 = LABEL.name + ' · ' + LABEL.role;
      const need = (a, b, sz) => { ctxS.font = 'bold ' + sz + 'px system-ui, sans-serif'; return ctxS.measureText(a).width + ctxS.measureText(b).width + 56; };
      if (need(t1, LABEL.app, psz) > W2) t1 = LABEL.name;
      while (need(t1, LABEL.app, psz) > W2 && psz > 10) psz -= 1;
      pill(ctxS, t1, 10, psz * 1.15, 'left', '#fff', psz); pill(ctxS, LABEL.app, W2 - 10, psz * 1.15, 'right', '#5eead4', psz);
      pill(ctxS, x('sim'), W2 - 10, H2 - 14 * fs, 'right', '#fb923c', 15 * fs);
      pill(ctxS, LABEL.what + ' · ' + L(TXT[viewNameKey(yaw)]).split(' (')[0], 10, H2 - 14 * fs, 'left', '#e2e8f0', 14 * fs);
      /* the lead letters on the film: R and L at the sides of the patient, as on a real X-ray */
      const letter = (t, px, py) => { ctxS.font = 'bold ' + 30 * Math.min(fs, 1.3) + 'px system-ui, sans-serif'; ctxS.textAlign = 'center'; ctxS.textBaseline = 'middle'; ctxS.lineWidth = 4; ctxS.strokeStyle = 'rgba(0,0,0,0.8)'; ctxS.strokeText(t, px, py); ctxS.fillStyle = '#fde68a'; ctxS.fillText(t, px, py); };
      const lm = 34 * Math.min(fs, 1.3), ly = H2 * 0.30;
      if (Math.abs(ct) > 0.7) { const rightOnLeft = ct > 0; letter('R', rightOnLeft ? lm : W2 - lm, ly); letter('L', rightOnLeft ? W2 - lm : lm, ly); }
      else { letter(st > 0 ? 'R' : 'L', lm, ly); const fr = (t, px) => pill(ctxS, t, px, H2 * 0.5, 'center', '#5eead4', 13 * fs); fr(x('front'), st > 0 ? W2 - 44 * fs : 44 * fs); fr(x('back'), st > 0 ? 44 * fs : W2 - 44 * fs); }
    }
    function drawBlank(msg, p) {
      ctxS.fillStyle = '#000'; ctxS.fillRect(0, 0, cs.width, cs.height);
      ctxS.fillStyle = '#5eead4'; ctxS.font = 'bold ' + 16 * clamp(0.68 / ((cs.clientWidth || cs.width) / cs.width), 1, 1.5) + 'px system-ui, sans-serif'; ctxS.textAlign = 'center'; ctxS.textBaseline = 'middle';
      ctxS.fillText(msg + ' ' + Math.round(p * 100) + '%', cs.width / 2, cs.height / 2);
    }
    function drawXray() {
      const yaw = wrap(cam.yaw), vol = CACHE[state.scen];
      makeImage(vol, yaw, img); sctx.putImageData(img, 0, 0);
      ctxS.imageSmoothingEnabled = true; ctxS.imageSmoothingQuality = 'high'; ctxS.drawImage(small, 0, 0, cs.width, cs.height);
      decorate(yaw);
      drawnYaw = yaw; drawnCase = state.scen; redraw = false;
      const vk = viewNameKey(yaw);
      if (!state.real) viewLine.textContent = L(TXT[vk]) + (vk === 'nOb' ? ' · ' + Math.round(yaw * 180 / Math.PI) + '°' : '');
    }
    function work(ms) {
      const k = state.scen;
      if (!BONE) { if (!boneJob) boneJob = boneBuilder(); if (boneJob.step(ms)) boneJob = null; return 'bone'; }
      if (!CACHE[k]) { if (!job || job.k !== k) job = caseBuilder(k); if (job.step(ms)) job = null; return CACHE[k] ? 'done' : 'case'; }
      return '';
    }
    function prefetch(ms) {
      if (job && CACHE[job.k]) job = null;
      if (!job) { const k = SC.find(q => !CACHE[q]); if (!k) return; job = caseBuilder(k); }
      if (job.step(ms)) job = null;
    }

    /* ---------- 3D drawing ---------- */
    function fit() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(200, Math.round(c3.clientWidth * dpr)), hh = Math.round(w * 0.86);
      if (c3.width !== w || c3.height !== hh) { c3.width = w; c3.height = hh; }
    }
    function xpatch(scen, side, px, py, pz) {
      if (scen === 'effusion') return side === 1 && py < M.effLvl(Math.sqrt(px * px + pz * pz * INVB2)) ? [96, 150, 214] : null;
      return M.patch3(scen, side, px, py, pz);
    }
    function render3() {
      fit();
      const W = c3.width, H = c3.height, ctx = ctx3, light = document.documentElement.dataset.theme === 'light', s = M.xScene(state.scen), quiz = state.quiz && !state.picked;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), D = 3.6, f = W * 1.15, ox = W / 2, oy = H * 0.5 + 0.045 * (f / D);
      const P = (px, py, pz) => { py -= 0.17; const x1 = px * cy + pz * sy, z1 = -px * sy + pz * cy, y2 = py * cp - z1 * sp, z2 = py * sp + z1 * cp, k = f / (D - z2); return [ox + x1 * k, oy - y2 * k, z2, k, x1, y2]; };
      const Q = (u, y, w) => P(u * cy - w * sy, y, u * sy + w * cy); /* a point given in the plate's own directions: across, up, toward the viewer (cy, sy are the turn of the chest, so this undoes it) */
      const teal = light ? '14,148,136' : '94,234,212';
      /* the X-ray tube and the beam, behind the chest */
      const PW = 0.95, tubeP = Q(0, 0.2, -1.55), corners = [[-1.3, -0.68], [1.3, -0.68], [1.3, 1.08], [-1.3, 1.08]].map(c => Q(c[0], c[1], PW));
      ctx.save(); ctx.setLineDash([6, 7]); ctx.strokeStyle = 'rgba(' + teal + ',0.55)'; ctx.lineWidth = Math.max(1.5, W / 420);
      corners.forEach(c => { ctx.beginPath(); ctx.moveTo(tubeP[0], tubeP[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); }); ctx.restore();
      ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.arc(tubeP[0], tubeP[1], Math.max(6, tubeP[3] * 0.07), 0, TAU); ctx.fill();
      ctx.font = 'bold ' + Math.max(11, W / 50) + 'px system-ui, sans-serif'; ctx.fillStyle = light ? '#7c2d12' : '#fdba74'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(x('tube'), tubeP[0], tubeP[1] - Math.max(9, tubeP[3] * 0.09));
      const items = [], ribRGB = light ? '150,120,80' : '226,208,170';
      const shaded = (m, base, side) => {
        const pv = m.verts.map(v => P(v[0], v[1], v[2]));
        for (let j = 0; j < m.nv; j++) for (let i = 0; i < m.nu; i++) {
          const ia = j * m.nu + i, ib = j * m.nu + (i + 1) % m.nu, ic = (j + 1) * m.nu + (i + 1) % m.nu, id = (j + 1) * m.nu + i, a = pv[ia], b = pv[ib], c = pv[ic], d = pv[id];
          const ux = b[4] - a[4], uy = b[5] - a[5], uz = b[2] - a[2], vx = d[4] - a[4], vy = d[5] - a[5], vz = d[2] - a[2];
          const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
          const sh = 0.5 + 0.5 * Math.abs((nx * 0.3 + ny * 0.5 + nz * 0.8) / nl / 0.99);
          let col = base;
          if (side && !quiz) { const va = m.verts[ia], vc = m.verts[ic], pc = xpatch(state.scen, side, (va[0] + vc[0]) / 2, (va[1] + vc[1]) / 2, (va[2] + vc[2]) / 2); if (pc) col = pc; }
          const r = Math.min(255, Math.round(col[0] * sh)), g = Math.min(255, Math.round(col[1] * sh)), bl = Math.min(255, Math.round(col[2] * sh));
          items.push([(a[2] + b[2] + c[2] + d[2]) / 4, () => { ctx.fillStyle = ctx.strokeStyle = 'rgba(' + r + ',' + g + ',' + bl + ',0.92)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fill(); ctx.stroke(); }]);
        }
      };
      shaded(M.meshFor(1, s), [232, 150, 160], 1); shaded(M.meshFor(2, s), [226, 146, 166], 2); shaded(M.heartMesh(), [196, 70, 82], 0);
      const seg = (p, q, width, rgb, alpha) => { const a = P(p[0], p[1], p[2]), b = P(q[0], q[1], q[2]); items.push([(a[2] + b[2]) / 2, () => { ctx.strokeStyle = 'rgba(' + rgb + ',' + alpha + ')'; ctx.lineWidth = Math.max(1.5, a[3] * width); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }]); };
      RIBS.forEach(r => [-1, 1].forEach(sd => {
        let prev = null;
        for (let th = r.th0; th <= 2.93 + 1e-6; th += 0.16) { const t2 = Math.min(th, 2.93), cur = P(sd * Math.sin(t2), ribY(r, t2), BD * Math.cos(t2)); if (prev) { const a = prev, b = cur; items.push([(a[2] + b[2]) / 2, () => { const al = Math.max(0.25, Math.min(0.95, 0.6 + (a[2] + b[2]) * 0.3)); ctx.strokeStyle = 'rgba(' + ribRGB + ',' + al + ')'; ctx.lineWidth = Math.max(1.5, a[3] * 0.02); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }]); } prev = cur; }
      }));
      for (let yy = 0.84; yy > -0.12; yy -= 0.12) seg([0, yy, BD * 0.97], [0, yy - 0.1, BD * 0.97], 0.045, ribRGB, 0.9);
      for (let n = 0; n < 12; n++) { const yy = 0.9525 - 0.105 * n - 0.0075; seg([0, yy, -0.47], [0, yy - 0.088, -0.47], 0.1, ribRGB, 0.85); }
      [-1, 1].forEach(sd => seg([sd * 0.05, 0.80, 0.52], [sd * 1.0, 0.97, 0.10], 0.03, ribRGB, 0.9));
      const tagRGB = { 4: '220,80,80', 5: '90,120,225', 6: '130,140,240', 8: '235,175,120' };
      M.CAPS.forEach(c => { if (tagRGB[c[7]]) seg([c[0], c[1], c[2]], [c[3], c[4], c[5]], c[9] * 1.9, tagRGB[c[7]], 0.9); });
      M.getTree().forEach(sg => { if (sg.gen <= 2 && !sg.fill) seg(sg.a, sg.b, sg.r * 2, '120,175,225', 0.95); });
      items.sort((u, v) => u[0] - v[0]);
      for (const it of items) it[1]();
      /* the plate, in front of the chest */
      ctx.beginPath(); corners.forEach((p, i) => { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath();
      ctx.fillStyle = 'rgba(' + teal + ',0.13)'; ctx.fill(); ctx.strokeStyle = 'rgba(' + teal + ',0.95)'; ctx.lineWidth = Math.max(2, W / 260); ctx.stroke();
      const pc = Q(1.3, -0.68, PW); ctx.font = 'bold ' + Math.max(11, W / 50) + 'px system-ui, sans-serif'; ctx.fillStyle = light ? '#0f766e' : '#5eead4'; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillText(x('plate'), pc[0] - 4, pc[1] + 4);
    }

    /* ---------- pointer: drag to turn ---------- */
    c3.addEventListener('pointerdown', e => { try { c3.setPointerCapture(e.pointerId); } catch (err) { /* ok */ } drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch }; cam.ty = null; cam.tp = null; auto = false; syncView(); });
    c3.addEventListener('pointermove', e => { if (!drag) return; cam.yaw = drag.yaw + (e.clientX - drag.x) * 0.011; cam.pitch = Math.max(-0.4, Math.min(1.0, drag.pitch + (e.clientY - drag.y) * 0.008)); });
    const endDrag = () => { drag = null; };
    c3.addEventListener('pointerup', endDrag); c3.addEventListener('pointercancel', endDrag);
    c3.addEventListener('keydown', e => {
      const k = e.key; if (k === 'ArrowLeft') cam.yaw -= 0.15; else if (k === 'ArrowRight') cam.yaw += 0.15; else if (k === 'ArrowUp') cam.pitch = Math.max(-0.4, cam.pitch - 0.1); else if (k === 'ArrowDown') cam.pitch = Math.min(1.0, cam.pitch + 0.1); else return;
      e.preventDefault(); cam.ty = null; auto = false; syncView();
    });

    refreshAll();
    /* ---------- the loop ---------- */
    function frame(ts) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (cam.ty !== null) { const d = wrap(cam.ty - cam.yaw); cam.yaw += d * 0.16; if (Math.abs(d) < 0.004) { cam.yaw = cam.ty; cam.ty = null; } }
      if (cam.tp !== null) { const d = cam.tp - cam.pitch; cam.pitch += d * 0.16; if (Math.abs(d) < 0.004) { cam.pitch = cam.tp; cam.tp = null; } }
      if (auto && !drag) cam.yaw += 0.007;
      if (ts - last3 > 30) { last3 = ts; render3(); }
      const yaw = wrap(cam.yaw);
      if (ts - lastSlider > 100 && document.activeElement !== slider) { lastSlider = ts; const dg = Math.round(yaw * 180 / Math.PI); if (+slider.value !== dg) slider.value = String(dg); angleVal.textContent = dg + '°'; }
      const state0 = work(11);
      if (!CACHE[state.scen]) { drawBlank(x('making'), BONE ? (job ? job.prog() : 0) : (boneJob ? boneJob.prog() * 0.1 : 0)); redraw = true; return; }
      if (state0 === 'done' || redraw || drawnCase !== state.scen || Math.abs(yaw - drawnYaw) > 0.003) drawXray();
      else if (!drag && ts > 0) prefetch(7);
    }
    raf = requestAnimationFrame(frame);
    return () => { alive = false; cancelAnimationFrame(raf); };
  };
})();
