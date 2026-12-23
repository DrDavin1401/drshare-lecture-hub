/* ==========================================================================
   Bedside tools — UI. The maths lives in calc.js; thresholds come from GUIDE.
   ========================================================================== */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, icon = App.icon, U = App.ui, C = window.CALC, G = window.GUIDE;

  function L(en, km, fr) { return function () { var lg = App.lang(); return lg === 'km' && km ? km : lg === 'fr' && fr ? fr : en; }; }
  var TOOLS = [
    { id: 'gold', icon: 'lungs', name: L('COPD GOLD A / B / E', 'COPD GOLD ក្រុម A / B / E', 'BPCO GOLD A / B / E'), desc: L('Group + initial treatment from symptoms, exacerbations and eosinophils.'), guide: 'gold' },
    { id: 'spiro', icon: 'pulse', name: L('Spirometry interpreter', 'ឧបករណ៍បកស្រាយស្ពីរ៉ូម៉ែត្រ', 'Interpréteur de spirométrie'), desc: L('Pattern, GOLD grade, reversibility and a flow–volume curve.'), guide: 'spiro' },
    { id: 'abg', icon: 'drop', name: L('ABG interpreter', 'ឧបករណ៍បកស្រាយ ABG', 'Interpréteur de gaz du sang'), desc: L('Five-step acid–base: compensation, anion gap, A–a gradient, P/F.'), guide: null },
    { id: 'curb', icon: 'steth', name: L('CURB-65 pneumonia severity', 'កម្រិតធ្ងន់ជំងឺរលាកសួត CURB-65', 'Gravité de la pneumonie CURB-65'), desc: L('Score 0–5 and where to treat.'), guide: 'curb65' },
    { id: 'asthma', icon: 'wind', name: L('Asthma stepwise helper', 'ជំនួយការព្យាបាលហឺតជាជំហាន', 'Aide au traitement de l\'asthme par paliers'), desc: L('Step up / down with GINA Track 1 and Track 2.'), guide: 'asthma' },
    { id: 'inhaler', icon: 'wind', name: L('Inhaler device guide', 'មគ្គុទ្ទេសក៍ឧបករណ៍ស្រូប', 'Guide des dispositifs d\'inhalation'), desc: L('Choose a device and learn the steps and common mistakes.'), guide: null },
    { id: 'oxygen', icon: 'gauge', name: L('Oxygen therapy quick card', 'កាតអុកស៊ីសែនរហ័ស', 'Fiche rapide oxygénothérapie'), desc: L('Devices, flow, estimated FiO₂ and SpO₂ targets.'), guide: 'oxygen' },
    { id: 'chestx', icon: 'image', name: L('Chest X-ray 3D', 'X-ray ទ្រូង 3D', 'Radiographie du thorax 3D'), desc: L('Turn a 3D chest and see the simulated chest X-ray from any side. Nine cases and a quiz.', 'បង្វិលទ្រូង 3D ហើយមើល X-ray ទ្រូងក្លែងធ្វើពីគ្រប់ជ្រុង។ ៩ ករណី និងតេស្ត។', 'Tournez un thorax en 3D et voyez la radiographie simulée sous tous les angles. Neuf cas et un quiz.'), guide: null },
    { id: 'pack', icon: 'scale', name: L('Pack-years & BMI', 'កញ្ចប់-ឆ្នាំ និង BMI', 'Paquets-années et IMC'), desc: L('Smoking exposure and body-mass index.'), guide: null }
  ];
  App.toolList = function () { return TOOLS; };

  /* ---------- little builders ---------- */
  function fld(label, el, hint) { return h('label', { class: 'fld' }, h('span', null, label), el, hint ? h('small', { class: 'muted' }, hint) : null); }
  function ni(ph, step, val) { return h('input', { type: 'number', inputmode: 'decimal', step: step || 'any', placeholder: ph || '', value: val == null ? '' : val }); }
  function sel(opts, val) { return h('select', { value: val }, opts.map(function (o) { return h('option', { value: o[0] }, o[1]); })); }
  function srcLine(gk) {
    var g = gk ? G[gk] : null; if (!g) return h('div', { class: 'src' }, icon('info', 16), ' ', t('sourceLabel') + ': standard teaching formulas.');
    return h('div', { class: 'src' }, icon('info', 16), h('span', null, t('sourceLabel') + ': ' + g.version + ' — ' + g.source), U.verify(g.status));
  }
  function shell(tool, form, resultEl, getText, onReset) {
    var root = h('div', { class: 'page narrow' });
    root.appendChild(h('nav', { class: 'crumbs' }, h('a', { href: '#/tools' }, t('tools')), icon('chevr', 14), tool.name()));
    root.appendChild(h('h1', null, tool.name())); root.appendChild(h('p', { class: 'muted' }, tool.desc()));
    root.appendChild(srcLine(tool.guide));
    root.appendChild(h('div', { class: 'card form' }, form, h('div', { class: 'row wrap' }, onReset ? h('button', { class: 'btn ghost', type: 'button', onclick: onReset }, t('reset')) : null)));
    root.appendChild(resultEl);
    root.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'btn ghost', onclick: function () { var x = getText(); if (x) App.copy(x + '\n\n' + t('disclaimer')); } }, icon('copy', 16), t('copyResult'))));
    root.appendChild(h('p', { class: 'disc' }, icon('alert', 16), ' ', 'For education and decision support only. Use clinical judgement and local protocols.'));
    return root;
  }
  function wire(inputs, fn) { inputs.forEach(function (i) { i.addEventListener('input', fn); i.addEventListener('change', fn); }); }
  function resultCard() { return h('div', { class: 'card result-card', 'aria-live': 'polite' }); }
  function empty(msg) { return h('p', { class: 'muted' }, msg); }

  /* ---------- HUB ---------- */
  App.route(/^\/tools$/, function () {
    var root = h('div', { class: 'page' });
    root.appendChild(h('h1', null, t('tools')));
    root.appendChild(h('div', { class: 'grid3' }, TOOLS.map(function (tl) {
      var g = tl.guide ? G[tl.guide] : null;
      return h('a', { class: 'card hub-card', href: '#/tool/' + tl.id }, icon(tl.icon, 30), h('h3', null, tl.name()), h('p', { class: 'muted' }, tl.desc()), h('div', { class: 'row wrap' }, g && g.status === 'verify' ? U.badge(t('verifyBadge'), 'warn') : null), h('span', { class: 'link' }, t('start'), icon('chevr', 16)));
    })));
    root.appendChild(h('p', { class: 'disc' }, icon('alert', 16), ' ', t('disclaimer')));
    root.appendChild(h('a', { class: 'card hub-card', href: '#/ai', style: { marginTop: '16px' } }, icon('sparkle', 30), h('h3', null, t('studyHelper')), h('p', { class: 'muted' }, t('askAi') + ' · ' + t('promptLibrary')), h('span', { class: 'link' }, t('start'), icon('chevr', 16))));
    return root;
  });
  App.route(/^\/tool\/(\w+)$/, function (m) {
    var tool = TOOLS.filter(function (x) { return x.id === m[1]; })[0];
    if (!tool) return h('div', { class: 'card center' }, h('a', { class: 'btn primary', href: '#/tools' }, t('tools')));
    return BUILD[tool.id](tool);
  });

  var BUILD = {};

  /* ---------- 1 · GOLD ---------- */
  BUILD.chestx = function () { return App.chestXrayPage ? App.chestXrayPage() : h('div', { class: 'card muted center' }, 'Chest X-ray 3D could not load.'); };
  BUILD.gold = function (tool) {
    var mm = sel([['', '—'], ['0', '0'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], ''), caat = ni('e.g. 14', '1'), mod = ni('0', '1', 0), sev = ni('0', '1', 0), eos = ni('e.g. 340', '1');
    var out = resultCard(), text = '';
    function calc() {
      var r = C.goldClass({ mmrc: mm.value, caat: caat.value, mod: mod.value, sev: sev.value, eos: eos.value });
      if (r.error) { out.replaceChildren(empty(r.error)); text = ''; return; }
      text = 'GOLD 2027 group ' + r.group + ': ' + r.initial;
      out.replaceChildren(h('div', { class: 'big-result' }, h('div', { class: 'letter g' + r.group }, r.group), h('div', null, h('h2', null, 'Group ' + r.group), h('p', { class: 'muted' }, r.defn))),
        h('div', { class: 'tipbox' }, h('b', null, 'INITIAL THERAPY'), ' ', r.initial), r.notes.map(function (n) { return h('p', null, icon('info', 16), ' ', n); }),
        h('p', { class: 'muted small' }, r.always), h('a', { class: 'link', href: '#/lecture/l-copd-abe' }, App.db.lectures.length ? 'See the ABE one-page picture' : '', icon('chevr', 16)));
    }
    var ins = [mm, caat, mod, sev, eos]; wire(ins, calc); calc();
    var form = h('div', { class: 'fields' }, fld('mMRC (0–4)', mm), fld('CAAT score', caat, 'Use mMRC or CAAT'), fld('Moderate exacerbations (last year)', mod), fld('Severe / hospitalised exacerbations', sev), fld('Blood eosinophils (cells/µL)', eos));
    return shell(tool, form, out, function () { return text; }, function () { mm.value = ''; caat.value = ''; mod.value = 0; sev.value = 0; eos.value = ''; calc(); });
  };

  /* ---------- 2 · Spirometry ---------- */
  function flowLoop(kind, ratio) {
    var W = 360, H = 240, x0 = 40, y0 = 120, sx = 290, sy = 90;
    var s = App.svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart flow', role: 'img', 'aria-label': 'Flow–volume loop' });
    s.appendChild(App.svg('line', { x1: x0, x2: x0 + sx + 10, y1: y0, y2: y0, class: 'grid' })); s.appendChild(App.svg('line', { x1: x0, x2: x0, y1: 14, y2: H - 14, class: 'grid' }));
    s.appendChild(App.svg('text', { x: x0 + sx, y: H - 4, 'text-anchor': 'end', class: 'axis' }, 'Volume →'));
    s.appendChild(App.svg('text', { x: x0 + 6, y: 20, class: 'axis' }, 'Flow'));
    function loop(P, k, wd, cls, dash) {
      var pts = [], i, x, y;
      for (i = 0; i <= 40; i++) { x = i / 40; y = P * Math.pow(1 - x, k) * (x < 0.08 ? x / 0.08 : 1); pts.push((x0 + x * wd * sx).toFixed(1) + ',' + (y0 - y * sy).toFixed(1)); }
      for (i = 40; i >= 0; i--) { x = i / 40; y = 0.75 * P * Math.sin(Math.PI * x); pts.push((x0 + x * wd * sx).toFixed(1) + ',' + (y0 + y * sy * 0.8).toFixed(1)); }
      s.appendChild(App.svg('polygon', { points: pts.join(' '), class: cls, 'stroke-dasharray': dash || null }));
    }
    loop(1, 1, 1, 'loop ref', '5 4');
    if (kind === 'obs') loop(Math.max(0.35, 0.3 + ratio * 0.6), 2.4, 0.92, 'loop cur');
    else if (kind === 'res') loop(0.8, 1, 0.55, 'loop cur');
    else loop(1, 1, 1, 'loop cur');
    s.appendChild(App.svg('text', { x: x0 + sx, y: 34, 'text-anchor': 'end', class: 'axis' }, 'dashed = normal'));
    return s;
  }
  BUILD.spiro = function (tool) {
    var fev1 = ni('e.g. 1.60', '0.01'), fvc = ni('e.g. 3.00', '0.01'), fp = ni('e.g. 62', '1'), cp = ni('optional', '1'), pre = ni('optional', '0.01'), post = h('input', { type: 'checkbox', checked: true });
    var out = resultCard(), text = '';
    function calc() {
      var r = C.spiro({ fev1: fev1.value, fvc: fvc.value, fev1pct: fp.value, fvcpct: cp.value, pre: pre.value, post: post.checked });
      if (r.error) { out.replaceChildren(empty(r.error)); text = ''; return; }
      text = 'FEV1/FVC ' + r.ratio.toFixed(2) + ' — ' + r.pattern + (r.grade ? ' — ' + r.grade.label : '');
      out.replaceChildren(h('div', { class: 'big-result' }, h('div', { class: 'letter ' + (r.kind === 'norm' ? 'gA' : r.kind === 'obs' ? 'gE' : 'gB') }, r.ratio.toFixed(2)), h('div', null, h('h2', null, r.pattern), r.grade ? h('p', null, h('b', null, r.grade.label), ' (FEV1 ' + fp.value + '% predicted)') : null, h('small', { class: 'muted' }, 'FEV1/FVC ratio'))),
        flowLoop(r.kind, r.ratio),
        r.rev ? h('div', { class: 'tipbox' }, h('b', null, 'REVERSIBILITY'), ' Δ FEV1 ' + (r.rev.ml >= 0 ? '+' : '') + r.rev.ml + ' mL (' + (r.rev.pct >= 0 ? '+' : '') + r.rev.pct + '%): ' + (r.rev.significant ? 'significant (>12% and >200 mL) — supports asthma.' : 'not significant by the 12% / 200 mL rule.')) : null,
        r.notes.map(function (n) { return h('p', null, icon('info', 16), ' ', n); }));
    }
    var ins = [fev1, fvc, fp, cp, pre, post]; wire(ins, calc); calc();
    var form = h('div', { class: 'fields' }, fld('FEV1 (L)', fev1), fld('FVC (L)', fvc), fld('FEV1 % predicted', fp), fld('FVC % predicted', cp), fld('Pre-bronchodilator FEV1 (L)', pre, 'For reversibility; FEV1 above is the post value'), h('label', { class: 'check' }, post, h('span', null, 'Values are post-bronchodilator')));
    return shell(tool, form, out, function () { return text; }, function () { [fev1, fvc, fp, cp, pre].forEach(function (i) { i.value = ''; }); calc(); });
  };

  /* ---------- 3 · ABG ---------- */
  BUILD.abg = function (tool) {
    var f = { ph: ni('7.40', '0.01'), pco2: ni('40', '0.1'), hco3: ni('24', '0.1'), po2: ni('optional', '1'), fio2: ni('21', '1', 21), na: ni('optional', '1'), cl: ni('optional', '1'), alb: ni('g/dL, optional', '0.1'), age: ni('optional', '1') };
    var out = resultCard(), text = '';
    function calc() {
      var p = {}; for (var k in f) p[k] = f[k].value;
      var r = C.abg(p);
      if (r.error) { out.replaceChildren(empty(r.error)); text = ''; return; }
      text = r.primary + '. ' + r.steps.map(function (s) { return s.t + ': ' + s.x; }).join(' ');
      out.replaceChildren(h('div', { class: 'big-result' }, h('div', { class: 'letter ' + (/acidosis/.test(r.primary) ? 'gE' : /alkalosis/.test(r.primary) ? 'gB' : 'gA') }, 'pH'), h('div', null, h('h2', null, r.primary))),
        r.flags.map(function (x) { return h('div', { class: 'warnbox' }, icon('alert', 16), ' ', x); }),
        h('ol', { class: 'steps' }, r.steps.map(function (s) { return h('li', null, h('b', null, s.t), h('p', null, s.x)); })));
    }
    wire(Object.keys(f).map(function (k) { return f[k]; }), calc); calc();
    function ex(name, vals) { return h('button', { class: 'chip', type: 'button', onclick: function () { for (var k in f) f[k].value = vals[k] == null ? '' : vals[k]; calc(); } }, name); }
    var form = h('div', null,
      h('div', { class: 'row wrap' }, h('small', { class: 'muted' }, 'Examples:'), ex('Acute resp. acidosis', { ph: 7.25, pco2: 60, hco3: 26, po2: 55, fio2: 21 }), ex('DKA', { ph: 7.14, pco2: 18, hco3: 6, na: 138, cl: 100, po2: 100, fio2: 21 }), ex('COPD acute-on-chronic', { ph: 7.28, pco2: 68, hco3: 31, po2: 52, fio2: 21, age: 72 })),
      h('div', { class: 'fields' }, fld('pH', f.ph), fld('PaCO₂ (mmHg)', f.pco2), fld('HCO₃⁻ (mmol/L)', f.hco3), fld('PaO₂ (mmHg)', f.po2), fld('FiO₂ (%)', f.fio2), fld('Na (mmol/L)', f.na), fld('Cl (mmol/L)', f.cl), fld('Albumin (g/dL)', f.alb), fld('Age (years)', f.age)));
    return shell(tool, form, out, function () { return text; }, function () { for (var k in f) f[k].value = k === 'fio2' ? 21 : ''; calc(); });
  };

  /* ---------- 4 · CURB-65 ---------- */
  BUILD.curb = function (tool) {
    var conf = h('input', { type: 'checkbox' }), unit = sel([['mmol', 'mmol/L (urea)'], ['bun', 'mg/dL (BUN)']], 'mmol'), urea = ni('e.g. 8', '0.1'), rr = ni('e.g. 28', '1'), sbp = ni('e.g. 100', '1'), dbp = ni('e.g. 60', '1'), age = ni('e.g. 72', '1');
    var out = resultCard(), text = '';
    function calc() {
      var r = C.curb65({ confusion: conf.checked, urea: urea.value, unit: unit.value, rr: rr.value, sbp: sbp.value, dbp: dbp.value, age: age.value });
      text = 'CURB-65 = ' + r.score + ' (' + r.band.label + '). ' + r.band.text;
      var cls = r.score <= 1 ? 'gA' : r.score === 2 ? 'gB' : 'gE';
      out.replaceChildren(h('div', { class: 'big-result' }, h('div', { class: 'letter ' + cls }, r.score + '/5'), h('div', null, h('h2', null, r.band.label), h('p', null, r.band.text))),
        r.points.length ? h('p', null, h('b', null, 'Points: '), r.points.join(' · ')) : h('p', { class: 'muted' }, 'No criteria met.'),
        r.missing.length ? h('p', { class: 'muted small' }, 'Not entered (counted as 0): ' + r.missing.join(', ')) : null);
    }
    wire([conf, unit, urea, rr, sbp, dbp, age], calc); calc();
    var form = h('div', { class: 'fields' }, h('label', { class: 'check' }, conf, h('span', null, 'New confusion (AMT ≤8 or disorientation)')), fld('Urea unit', unit), fld('Urea / BUN', urea), fld('Respiratory rate (/min)', rr), fld('Systolic BP (mmHg)', sbp), fld('Diastolic BP (mmHg)', dbp), fld('Age (years)', age));
    return shell(tool, form, out, function () { return text; }, function () { conf.checked = false; [urea, rr, sbp, dbp, age].forEach(function (i) { i.value = ''; }); calc(); });
  };

  /* ---------- 5 · Asthma stepwise ---------- */
  BUILD.asthma = function (tool) {
    var step = sel([['1', 'Step 1'], ['2', 'Step 2'], ['3', 'Step 3'], ['4', 'Step 4'], ['5', 'Step 5']], '2'), ctl = sel([['uncontrolled', 'Poorly controlled'], ['partly', 'Partly controlled'], ['well', 'Well controlled ≥3 months']], 'partly');
    var out = resultCard(), text = '';
    function calc() {
      var r = C.asthmaStep({ step: step.value, control: ctl.value }), s = +step.value;
      function tbl(title, rows, cur) {
        return h('div', { class: 'steptbl' }, h('h4', null, title), h('ol', null, rows.map(function (x, i) { var lo = [1, 2, 3, 4, 5][i], on = (title.indexOf('Track 1') >= 0) ? (i === 0 ? s <= 2 : i === s - 2) : (i === s - 1); return h('li', { class: on ? 'cur' : '' }, x); })));
      }
      text = r.msg;
      out.replaceChildren(h('div', { class: 'big-result' }, h('div', { class: 'letter ' + (r.kind === 'up' ? 'gE' : 'gA') }, r.kind === 'up' ? '↑' : '↓'), h('div', null, h('h2', null, r.kind === 'up' ? 'Step up' : 'Review / step down'), h('p', null, r.msg))),
        h('div', { class: 'grid2' }, tbl('Track 1 (preferred): ICS-formoterol reliever', r.track1), tbl('Track 2: SABA reliever', r.track2)),
        h('p', { class: 'muted small' }, 'Adults and adolescents ≥12 years. Children 6–11 and ≤5 follow different steps.'));
    }
    wire([step, ctl], calc); calc();
    return shell(tool, h('div', { class: 'fields' }, fld('Current step', step), fld('Control', ctl)), out, function () { return text; }, null);
  };

  /* ---------- 6 · Inhaler guide ---------- */
  BUILD.inhaler = function (tool) {
    var flow = sel([['1', 'Yes — can inhale fast and deeply'], ['0', 'No / weak']], '1'), coord = sel([['1', 'Yes'], ['0', 'No']], '1'), cog = sel([['0', 'Normal'], ['1', 'Limited / child / acute illness']], '0');
    var rec = h('div'), devWrap = h('div'), cur = 'pmdi', step = 0, timer = null;
    function recalc() {
      var r = C.chooseDevice({ flow: flow.value === '1', coord: coord.value === '1', cognitive: cog.value === '1' });
      rec.replaceChildren(h('div', { class: 'tipbox' }, h('b', null, 'SUGGESTED'), r.map(function (x) { var d = C.DEVICES.filter(function (y) { return y.id === x.id; })[0]; return h('p', null, h('button', { class: 'link', type: 'button', onclick: function () { pick(x.id); } }, d.name), ' — ', x.why); })));
    }
    function pick(id) { cur = id; step = 0; stop(); drawDev(); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    App.onLeave(stop);
    function drawDev() {
      var d = C.DEVICES.filter(function (x) { return x.id === cur; })[0], n = d.steps.length;
      var tabs = h('div', { class: 'chips' }, C.DEVICES.map(function (x) { return h('button', { class: 'chip' + (x.id === cur ? ' on' : ''), type: 'button', onclick: function () { pick(x.id); } }, x.name); }));
      var play = h('button', { class: 'btn ghost sm', type: 'button', onclick: function () { if (timer) { stop(); drawDev(); } else { timer = setInterval(function () { step = (step + 1) % n; drawDev(); }, 3200); drawDev(); } } }, icon('play', 14), timer ? 'Pause' : 'Auto-play');
      devWrap.replaceChildren(tabs, h('div', { class: 'card inner' }, h('h3', null, d.name), h('p', { class: 'muted' }, d.best),
        h('div', { class: 'stepper' }, h('div', { class: 'step-no' }, step + 1, h('small', null, '/' + n)), h('p', { class: 'step-text' }, d.steps[step])),
        h('div', { class: 'bar' }, h('i', { style: { width: ((step + 1) / n * 100) + '%' } })),
        h('div', { class: 'row between' }, h('button', { class: 'btn ghost sm', type: 'button', disabled: step === 0, onclick: function () { step--; stop(); drawDev(); } }, icon('left', 14), t('back')), play, h('button', { class: 'btn primary sm', type: 'button', disabled: step === n - 1, onclick: function () { step++; stop(); drawDev(); } }, t('next'), icon('right', 14))),
        h('h4', null, 'Common mistakes'), h('ul', null, d.mistakes.map(function (x) { return h('li', null, x); }))));
    }
    wire([flow, coord, cog], recalc); recalc(); drawDev();
    var root = h('div', { class: 'page narrow' });
    root.appendChild(h('nav', { class: 'crumbs' }, h('a', { href: '#/tools' }, t('tools')), icon('chevr', 14), tool.name()));
    root.appendChild(h('h1', null, tool.name())); root.appendChild(h('p', { class: 'muted' }, tool.desc())); root.appendChild(srcLine(null));
    root.appendChild(h('div', { class: 'card form' }, h('div', { class: 'fields' }, fld('Inspiratory flow', flow), fld('Hand–breath coordination', coord), fld('Ability to follow instructions', cog)), rec));
    root.appendChild(devWrap);
    root.appendChild(h('a', { class: 'link', href: '#/lecture/l-inhal' }, 'Inhaler types infographic', icon('chevr', 16)));
    root.appendChild(h('p', { class: 'disc' }, icon('alert', 16), ' ', 'Always follow the manufacturer\'s leaflet for the exact device. Check technique at every visit.'));
    return root;
  };

  /* ---------- 7 · Oxygen ---------- */
  BUILD.oxygen = function (tool) {
    var lpm = h('input', { type: 'range', min: 1, max: 6, step: 1, value: 2 }), risk = h('input', { type: 'checkbox' }), out = resultCard(), text = '', lblSpan = h('span', null, '');
    function calc() {
      lblSpan.textContent = 'Nasal cannula flow: ' + lpm.value + ' L/min';
      var f = C.ncFiO2(+lpm.value), tgt = risk.checked ? G.oxygen.hypercapnicRisk : G.oxygen.general;
      text = 'Nasal cannula ' + lpm.value + ' L/min ≈ FiO₂ ' + f + '%. Target SpO₂ ' + tgt + '.';
      out.replaceChildren(h('div', { class: 'big-result' }, h('div', { class: 'letter gB' }, f + '%'), h('div', null, h('h2', null, 'Nasal cannula ' + lpm.value + ' L/min'), h('p', null, 'Estimated FiO₂ ≈ ' + f + '% (21 + 4 × L/min; varies with breathing pattern).'))),
        h('div', { class: 'tipbox' }, h('b', null, 'TARGET SpO₂'), ' ' + tgt + (risk.checked ? ' — risk of hypercapnic respiratory failure (e.g. COPD): use controlled oxygen and check ABG.' : ' — most acutely ill adults.')));
    }
    wire([lpm, risk], calc); calc();
    var table = h('table', { class: 'table' }, h('thead', null, h('tr', null, ['Device', 'Flow', 'FiO₂ (approx.)', 'Note'].map(function (x) { return h('th', null, x); }))), h('tbody', null, [
      ['Nasal cannula', '1–6 L/min', '24–44%', 'Comfortable; FiO₂ not fixed'], ['Simple face mask', '5–10 L/min', '35–50%', 'Use ≥5 L/min to avoid CO₂ rebreathing'], ['Venturi mask', 'per valve', '24–60% (fixed)', 'Preferred when precise FiO₂ matters (e.g. COPD)'],
      ['Non-rebreather mask', '10–15 L/min', '60–90%', 'Reservoir bag must stay inflated'], ['High-flow nasal oxygen', 'up to 60 L/min', '21–100%', 'Titrate flow and FiO₂ separately']].map(function (r) { return h('tr', null, r.map(function (c) { return h('td', null, c); })); })));
    return shell(tool, h('div', { class: 'fields' }, h('label', { class: 'fld' }, lblSpan, lpm), h('label', { class: 'check' }, risk, h('span', null, 'At risk of hypercapnic respiratory failure'))), h('div', null, out, h('div', { class: 'card' }, table)), function () { return text; }, null);
  };

  /* ---------- 8 · Pack-years & BMI ---------- */
  BUILD.pack = function (tool) {
    var cigs = ni('cigarettes/day', '1'), yrs = ni('years smoked', '0.5'), kg = ni('kg', '0.1'), cm = ni('cm', '0.1'), asia = h('input', { type: 'checkbox', checked: true }), out = resultCard(), text = '';
    function calc() {
      var parts = [], tx = [];
      if (cigs.value && yrs.value) { var py = C.packYears(cigs.value, yrs.value); parts.push(h('div', { class: 'big-result' }, h('div', { class: 'letter gB' }, py), h('div', null, h('h2', null, 'Pack-years'), h('p', { class: 'muted' }, '(cigarettes per day ÷ 20) × years. ≥10 pack-years is a recognised COPD risk threshold in many case-finding tools.')))); tx.push('Pack-years: ' + py); }
      if (kg.value && cm.value) { var b = C.bmi(kg.value, cm.value, asia.checked); parts.push(h('div', { class: 'big-result' }, h('div', { class: 'letter gA' }, b.v), h('div', null, h('h2', null, 'BMI: ' + b.cat), h('p', { class: 'muted' }, asia.checked ? 'Asia-Pacific cut-offs (overweight ≥23, obese ≥25).' : 'WHO cut-offs (overweight ≥25, obese ≥30).')))); tx.push('BMI: ' + b.v + ' (' + b.cat + ')'); }
      text = tx.join('. '); out.replaceChildren.apply(out, parts.length ? parts : [empty('Enter values to calculate.')]);
    }
    wire([cigs, yrs, kg, cm, asia], calc); calc();
    return shell(tool, h('div', { class: 'fields' }, fld('Cigarettes per day', cigs), fld('Years smoked', yrs), fld('Weight (kg)', kg), fld('Height (cm)', cm), h('label', { class: 'check' }, asia, h('span', null, 'Use Asia-Pacific BMI cut-offs'))), out, function () { return text; }, function () { [cigs, yrs, kg, cm].forEach(function (i) { i.value = ''; }); calc(); });
  };
})();
