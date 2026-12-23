/* ==========================================================================
   Clinical calculators — pure functions (no DOM). All guideline numbers come
   from window.GUIDE (data.js). The self-test page runs the tests at the bottom.
   ========================================================================== */
(function () {
  var G = window.GUIDE;
  function rnd(x, d) { var m = Math.pow(10, d == null ? 1 : d); return Math.round(x * m) / m; }
  function num(v) { if (v === '' || v == null) return null; var n = Number(v); return isFinite(n) ? n : null; }

  /* ---------- COPD GOLD A / B / E ---------- */
  function goldClass(p) {
    var g = G.gold, mmrc = num(p.mmrc), caat = num(p.caat);
    var mod = num(p.mod) || 0, sev = num(p.sev) || 0, eos = num(p.eos);
    var exac = mod + sev, notes = [];
    var symHigh = null;
    if (mmrc != null) symHigh = mmrc >= g.mmrcHigh;
    if (caat != null) symHigh = (symHigh || false) || caat >= g.symptomCut;
    var group;
    if (exac >= 1) group = 'E';
    else if (symHigh == null) return { error: 'Enter an mMRC grade or a CAAT score (needed to separate A from B).' };
    else group = symHigh ? 'B' : 'A';
    var triple = (group === 'E') && eos != null && eos >= g.eosCut;
    if (group === 'E') notes.push('Group E applies whatever the symptom score.');
    if (triple) notes.push('Blood eosinophils ≥' + g.eosCut + ' cells/µL: consider initial triple therapy (LABA + LAMA + ICS).');
    if (group !== 'E' && eos != null && eos >= g.eosCut) notes.push('Eosinophils ≥' + g.eosCut + ' noted: ICS is a later consideration if exacerbations occur.');
    return { group: group, exac: exac, symptomsHigh: symHigh, initial: g.initial[group], defn: g.groups[group], triple: triple, notes: notes, always: g.always };
  }
  function goldGrade(fev1pct) {
    var g = G.gold.grades; if (fev1pct == null) return null;
    for (var i = 0; i < g.length; i++) { if (fev1pct >= g[i].min) return g[i]; }
    return g[g.length - 1];
  }

  /* ---------- CURB-65 ---------- */
  function curb65(p) {
    var c = G.curb65, pts = [], missing = [];
    var ur = num(p.urea), rr = num(p.rr), sbp = num(p.sbp), dbp = num(p.dbp), age = num(p.age);
    if (p.confusion) pts.push('Confusion');
    if (ur != null) { if (ur > (p.unit === 'bun' ? c.ureaBun : c.ureaMmol)) pts.push('Urea >' + (p.unit === 'bun' ? c.ureaBun + ' mg/dL BUN' : c.ureaMmol + ' mmol/L')); } else missing.push('urea');
    if (rr != null) { if (rr >= c.rr) pts.push('Respiratory rate ≥' + c.rr); } else missing.push('respiratory rate');
    if (sbp != null || dbp != null) { if ((sbp != null && sbp < c.sbp) || (dbp != null && dbp <= c.dbp)) pts.push('Blood pressure (SBP <' + c.sbp + ' or DBP ≤' + c.dbp + ')'); } else missing.push('blood pressure');
    if (age != null) { if (age >= c.age) pts.push('Age ≥' + c.age); } else missing.push('age');
    var score = pts.length, band = c.bands[c.bands.length - 1];
    for (var i = 0; i < c.bands.length; i++) { if (score <= c.bands[i].max) { band = c.bands[i]; break; } }
    return { score: score, points: pts, band: band, missing: missing };
  }

  /* ---------- Spirometry ---------- */
  function spiro(p) {
    var g = G.gold, fev1 = num(p.fev1), fvc = num(p.fvc), fev1pct = num(p.fev1pct), fvcpct = num(p.fvcpct), pre = num(p.pre);
    if (!fev1 || !fvc) return { error: 'Enter FEV1 and FVC (litres).' };
    var ratio = fev1 / fvc, notes = [], pattern, kind;
    if (ratio < g.ratioCut) { pattern = 'Obstructive pattern'; kind = 'obs'; }
    else if ((fvcpct != null && fvcpct < 80) || (fev1pct != null && fev1pct < 80)) { pattern = 'Preserved ratio, reduced volumes — possible restriction (or PRISm)'; kind = 'res'; notes.push('Confirm restriction with lung volumes (TLC) before labelling it.'); }
    else { pattern = 'Normal spirometry'; kind = 'norm'; }
    var grade = null;
    if (kind === 'obs') {
      grade = goldGrade(fev1pct);
      if (!p.post) notes.push('Pre-bronchodilator values: COPD needs a post-bronchodilator ratio <' + g.ratioCut.toFixed(2) + ' to confirm.');
      else notes.push('Post-bronchodilator ratio <' + g.ratioCut.toFixed(2) + ' confirms persistent airflow obstruction in a compatible clinical picture.');
      if (fev1pct == null) notes.push('Add FEV1 % predicted to get the GOLD grade.');
    }
    if (ratio >= g.ratioGrey[0] && ratio <= g.ratioGrey[1]) notes.push('Ratio between ' + g.ratioGrey[0].toFixed(2) + ' and ' + g.ratioGrey[1].toFixed(2) + ': repeat spirometry on another occasion before deciding (GOLD 2027 summary).');
    var rev = null;
    if (pre != null && pre > 0) {
      var dMl = Math.round((fev1 - pre) * 1000), dPct = (fev1 - pre) / pre * 100;
      rev = { ml: dMl, pct: rnd(dPct, 1), significant: dPct > G.spiro.revPct && dMl > G.spiro.revMl };
    }
    return { ratio: ratio, pattern: pattern, kind: kind, grade: grade, notes: notes, rev: rev };
  }

  /* ---------- ABG ---------- */
  function band(v, a, tol) { return Math.abs(v - a) <= tol; }
  function abg(p) {
    var ph = num(p.ph), co2 = num(p.pco2), hco3 = num(p.hco3), po2 = num(p.po2), fio2 = num(p.fio2),
      na = num(p.na), cl = num(p.cl), alb = num(p.alb), age = num(p.age);
    if (ph == null || co2 == null || hco3 == null) return { error: 'Enter pH, PaCO₂ and HCO₃⁻.' };
    var out = { steps: [], flags: [], primary: '', numbers: {} };
    var phCalc = 9 - Math.log10(24 * co2 / hco3);
    if (Math.abs(phCalc - ph) > 0.1) out.flags.push('Values look internally inconsistent (Henderson–Hasselbalch gives pH ≈ ' + rnd(phCalc, 2) + '). Re-check the numbers.');
    var acid = ph < 7.35, alk = ph > 7.45;
    var cHi = co2 > 45, cLo = co2 < 35, bLo = hco3 < 22, bHi = hco3 > 26;
    var primary, comp = '';
    out.steps.push({ t: '1 · pH', x: ph < 7.35 ? 'Acidaemia (pH <7.35).' : ph > 7.45 ? 'Alkalaemia (pH >7.45).' : 'pH within 7.35–7.45 (a mixed or fully compensated disorder may still be present).' });
    if (acid) {
      if (cHi && bLo) primary = 'Mixed respiratory + metabolic acidosis';
      else if (cHi) primary = 'Respiratory acidosis';
      else if (bLo) primary = 'Metabolic acidosis';
      else primary = 'Acidaemia with PaCO₂ and HCO₃⁻ in range — re-check the values';
    } else if (alk) {
      if (cLo && bHi) primary = 'Mixed respiratory + metabolic alkalosis';
      else if (cLo) primary = 'Respiratory alkalosis';
      else if (bHi) primary = 'Metabolic alkalosis';
      else primary = 'Alkalaemia with PaCO₂ and HCO₃⁻ in range — re-check the values';
    } else {
      if (!cHi && !cLo && !bLo && !bHi) primary = 'Normal acid–base status';
      else primary = 'Normal pH with abnormal PaCO₂/HCO₃⁻ — fully compensated or mixed disorder';
    }
    out.steps.push({ t: '2–3 · PaCO₂ and HCO₃⁻', x: 'PaCO₂ ' + co2 + ' mmHg (' + (cHi ? 'high' : cLo ? 'low' : 'normal') + '), HCO₃⁻ ' + hco3 + ' mmol/L (' + (bHi ? 'high' : bLo ? 'low' : 'normal') + '). ➜ ' + primary + '.' });

    // 4 compensation
    if (cHi && !bLo && !alk) {                       // respiratory acidosis family
      var d = (co2 - 40) / 10, eA = 24 + d, eC = 24 + 3.5 * d;
      if (hco3 < eA - 2) comp = 'HCO₃⁻ is lower than expected for acute respiratory acidosis (≈' + rnd(eA) + ') — concurrent metabolic acidosis.';
      else if (hco3 <= eA + 2) comp = 'Acute respiratory acidosis: HCO₃⁻ ≈ ' + rnd(eA) + ' expected (rises ~1 per 10 mmHg).';
      else if (hco3 >= eC - 2 && hco3 <= eC + 2) comp = 'Chronic (compensated) respiratory acidosis: HCO₃⁻ ≈ ' + rnd(eC) + ' expected (rises ~3.5 per 10 mmHg).';
      else if (hco3 < eC - 2) comp = 'Acute-on-chronic respiratory acidosis: HCO₃⁻ lies between the acute (≈' + rnd(eA) + ') and chronic (≈' + rnd(eC) + ') expectations.';
      else comp = 'HCO₃⁻ is higher than expected even for chronic respiratory acidosis (≈' + rnd(eC) + ') — concurrent metabolic alkalosis.';
      if (!acid) comp += ' (pH is normal, so this is well compensated.)';
    } else if (cLo && !bHi && !acid) {               // respiratory alkalosis family
      var d2 = (40 - co2) / 10, eA2 = 24 - 2 * d2, eC2 = 24 - 4 * d2;
      if (hco3 > eA2 + 2) comp = 'HCO₃⁻ is higher than expected (≈' + rnd(eA2) + ' acute) — concurrent metabolic alkalosis.';
      else if (hco3 >= eA2 - 2) comp = 'Acute respiratory alkalosis: HCO₃⁻ ≈ ' + rnd(eA2) + ' expected (falls ~2 per 10 mmHg).';
      else if (hco3 >= eC2 - 2) comp = 'Chronic respiratory alkalosis: HCO₃⁻ ≈ ' + rnd(eC2) + ' expected (falls ~4 per 10 mmHg).';
      else comp = 'HCO₃⁻ is lower than expected even for chronic respiratory alkalosis (≈' + rnd(eC2) + ') — concurrent metabolic acidosis.';
    } else if (bLo && !cHi && !alk) {                // metabolic acidosis
      var w = 1.5 * hco3 + 8;
      out.numbers.winters = rnd(w);
      if (co2 > w + 2) comp = 'Winter\'s: expected PaCO₂ = 1.5 × ' + hco3 + ' + 8 = ' + rnd(w) + ' ± 2. Actual ' + co2 + ' is higher — inadequate compensation (concurrent respiratory acidosis).';
      else if (co2 < w - 2) comp = 'Winter\'s: expected PaCO₂ = ' + rnd(w) + ' ± 2. Actual ' + co2 + ' is lower — concurrent respiratory alkalosis.';
      else comp = 'Winter\'s: expected PaCO₂ = ' + rnd(w) + ' ± 2. Actual ' + co2 + ' — appropriate respiratory compensation.';
    } else if (bHi && !cLo && !acid) {               // metabolic alkalosis
      var e = 40 + 0.7 * (hco3 - 24);
      if (co2 > e + 5) comp = 'Expected PaCO₂ ≈ ' + rnd(e) + ' ± 5. Actual ' + co2 + ' is higher — concurrent respiratory acidosis.';
      else if (co2 < e - 5) comp = 'Expected PaCO₂ ≈ ' + rnd(e) + ' ± 5. Actual ' + co2 + ' is lower — concurrent respiratory alkalosis.';
      else comp = 'Expected PaCO₂ ≈ ' + rnd(e) + ' ± 5. Actual ' + co2 + ' — appropriate compensation.';
    } else if (/Mixed/.test(primary)) comp = 'Both components move the pH the same way, so this is a mixed disorder — no compensation rule applies.';
    else comp = 'No compensation rule needed for this combination.';
    out.steps.push({ t: '4 · Compensation', x: comp });
    out.primary = primary; out.compensation = comp;

    // 5 anion gap
    if (na != null && cl != null) {
      var ag = na - (cl + hco3), corr = ag, txt = 'Anion gap = ' + na + ' − (' + cl + ' + ' + hco3 + ') = ' + rnd(ag) + '.';
      if (alb != null) { corr = ag + 2.5 * (4.0 - alb); txt += ' Albumin-corrected = ' + rnd(corr) + '.'; }
      out.numbers.ag = rnd(ag); out.numbers.agCorr = rnd(corr);
      var high = corr > 12;
      txt += high ? ' HIGH (>12): high-anion-gap metabolic acidosis (e.g. ketoacidosis, lactate, uraemia, toxic alcohols).' : ' Normal (≈8–12).';
      if (high && hco3 < 24) {
        var dr = (corr - 12) / (24 - hco3); out.numbers.delta = rnd(dr, 2);
        txt += ' Delta ratio ' + rnd(dr, 2) + ': ' + (dr < 0.4 ? 'also a normal-gap (hyperchloraemic) acidosis.' : dr < 1 ? 'mixed high-gap and normal-gap acidosis.' : dr <= 2 ? 'pure high-gap acidosis.' : 'also a metabolic alkalosis (or high baseline HCO₃⁻).');
      } else if (!high && bLo) txt += ' Low HCO₃⁻ with a normal gap: normal-gap (hyperchloraemic) acidosis — e.g. diarrhoea, renal tubular acidosis.';
      out.steps.push({ t: '5 · Anion gap', x: txt });
    } else out.steps.push({ t: '5 · Anion gap', x: 'Enter Na and Cl (and albumin) to calculate the anion gap.' });

    // oxygenation
    if (po2 != null) {
      var f = fio2 == null ? 0.21 : (fio2 > 1 ? fio2 / 100 : fio2), txt2 = '';
      var hyp = po2 < 60;
      if (hyp && cHi) txt2 = 'PaO₂ <60 with high PaCO₂: type 2 (hypercapnic) respiratory failure. ';
      else if (hyp) txt2 = 'PaO₂ <60 mmHg with normal/low PaCO₂: type 1 (hypoxaemic) respiratory failure. ';
      else if (cHi) txt2 = 'Hypercapnia without hypoxaemia. ';
      else txt2 = 'PaO₂ not in the failure range. ';
      var aa = f * (760 - 47) - co2 / 0.8 - po2; out.numbers.aa = rnd(aa);
      txt2 += 'A–a gradient ' + rnd(aa) + ' mmHg';
      if (age != null) { var ex = age / 4 + 4; txt2 += ' (expected on room air ≈ ' + rnd(ex) + '; ' + (aa > ex + 5 ? 'raised — V/Q mismatch, shunt or diffusion problem' : 'normal — hypoventilation or low inspired O₂ if hypoxic') + ')'; }
      txt2 += '. ';
      var pf = po2 / f; out.numbers.pf = rnd(pf, 0);
      txt2 += 'P/F ratio ' + rnd(pf, 0) + (pf >= 400 ? ' (normal).' : pf >= 300 ? ' (mildly reduced).' : pf >= 200 ? ' (200–300 range).' : pf >= 100 ? ' (100–200 range).' : ' (<100).') + ' Berlin ARDS grading also needs PEEP ≥5 and other criteria.';
      if (fio2 == null) txt2 += ' FiO₂ assumed 21%.';
      out.steps.push({ t: 'Oxygenation', x: txt2 });
    }
    return out;
  }

  /* ---------- Asthma stepwise helper ---------- */
  function asthmaStep(p) {
    var a = G.asthma, step = Number(p.step) || 1, ctl = p.control;
    var msg, kind;
    if (ctl === 'uncontrolled') {
      kind = 'up'; msg = step >= 5 ? 'Already at Step 5: refer for specialist phenotypic assessment and consider add-on biologic therapy.' : 'Consider stepping UP to Step ' + (step + 1) + '. ' + a.checkFirst;
    } else if (ctl === 'partly') {
      kind = 'up'; msg = step >= 5 ? 'Optimise Step 5 care and refer to a specialist.' : 'Consider stepping UP to Step ' + (step + 1) + ' after checking the basics. ' + a.checkFirst;
    } else {
      kind = 'down'; msg = step <= 1 ? 'Well controlled on the lowest step: continue and review regularly.' : 'If well controlled for ≥3 months and the lung function is stable, consider stepping DOWN to Step ' + (step - 1) + ' (low-risk patients, with a written plan).';
    }
    return { msg: msg, kind: kind, track1: a.track1, track2: a.track2 };
  }

  /* ---------- Oxygen ---------- */
  function ncFiO2(lpm) { var f = 21 + 4 * lpm; return Math.min(f, 44); }

  /* ---------- Pack-years and BMI ---------- */
  function packYears(cigs, yrs) { return rnd(num(cigs) / 20 * num(yrs), 1); }
  function bmi(kg, cm, asia) {
    var m = num(cm) / 100, v = num(kg) / (m * m), cat;
    if (asia) cat = v < 18.5 ? 'Underweight' : v < 23 ? 'Normal range' : v < 25 ? 'Overweight (at risk)' : v < 30 ? 'Obese class I' : 'Obese class II';
    else cat = v < 18.5 ? 'Underweight' : v < 25 ? 'Normal range' : v < 30 ? 'Overweight' : 'Obese';
    return { v: rnd(v, 1), cat: cat };
  }

  /* ---------- Devices (inhaler guide) ---------- */
  var DEVICES = [
    { id: 'pmdi', name: 'Pressurised MDI (pMDI)', best: 'Good hand–breath coordination; add a spacer if not.',
      steps: ['Remove cap, shake well, check the mouthpiece is clean.', 'Breathe out gently, away from the device.', 'Seal lips round the mouthpiece, head slightly tilted back.', 'Start a SLOW, deep breath in and press the canister once.', 'Hold your breath about 10 seconds.', 'Wait 30–60 seconds before a second puff.', 'If it contains a steroid, rinse and spit.'],
      mistakes: ['Pressing before or after breathing in', 'Breathing in too fast', 'Not shaking', 'Not holding the breath'] },
    { id: 'spacer', name: 'pMDI + spacer', best: 'Children, older adults, poor coordination, during exacerbations.',
      steps: ['Shake the inhaler and attach it to the spacer.', 'Breathe out, seal lips round the spacer mouthpiece.', 'Press ONE puff into the spacer.', 'Breathe in slowly and deeply (or 4–5 gentle tidal breaths).', 'Hold about 10 seconds if able.', 'Repeat for each puff, one at a time. Rinse and spit after steroid.'],
      mistakes: ['Firing several puffs together', 'Waiting too long before inhaling', 'Washing with a cloth (static) instead of air-drying'] },
    { id: 'dpi', name: 'Dry-powder inhaler (DPI)', best: 'Patients who can inhale fast and deeply; no coordination needed.',
      steps: ['Prepare the dose exactly as the device requires (click, slide, twist or load capsule).', 'Breathe out fully, away from the device. Never blow into it.', 'Seal lips; inhale FAST, deep and forcefully.', 'Hold your breath about 10 seconds.', 'Close the device. Rinse and spit if it contains a steroid.'],
      mistakes: ['Exhaling into the device', 'Inhaling too slowly', 'Tilting before dose is loaded', 'Storing in a humid bathroom'] },
    { id: 'smi', name: 'Soft-mist inhaler (SMI)', best: 'Weak inspiratory flow or limited coordination; slow mist.',
      steps: ['Prepare the cartridge/priming as the device instructs.', 'Hold upright, turn the base, open the cap.', 'Breathe out fully, seal lips (do not cover the air vents).', 'Press the dose-release button as you START a slow, deep breath.', 'Hold about 10 seconds; close the cap.'],
      mistakes: ['Skipping priming', 'Covering the air vents', 'Not turning the base fully'] },
    { id: 'neb', name: 'Nebuliser', best: 'Cannot use other devices, severe exacerbation, infants. Not better drug delivery than a spacer in most cases.',
      steps: ['Wash hands; assemble tubing, chamber and mask/mouthpiece.', 'Add the prescribed solution only.', 'Sit upright; seal mask or mouthpiece.', 'Breathe normally until the mist stops (5–10 minutes).', 'Rinse and air-dry parts after every use. Wipe face after steroid.'],
      mistakes: ['Poor mask seal', 'Not cleaning parts', 'Using it as a routine substitute for a spacer'] }
  ];
  function chooseDevice(a) {
    var out = [];
    if (a.cognitive) out.push({ id: 'spacer', why: 'Limited ability to follow multi-step instructions: pMDI + spacer is the most forgiving.' }, { id: 'neb', why: 'If a spacer cannot be used, a nebuliser may be needed.' });
    else {
      if (!a.flow) out.push({ id: 'pmdi', why: 'Weak inspiratory flow: pMDI (with spacer) or soft-mist suits better than a DPI.' }, { id: 'smi', why: 'Soft-mist inhalers need less inspiratory flow.' });
      else if (!a.coord) out.push({ id: 'dpi', why: 'Good inspiratory flow with poor coordination: a DPI needs no coordination.' }, { id: 'spacer', why: 'Or add a spacer to a pMDI.' });
      else out.push({ id: 'pmdi', why: 'Good flow and coordination: any device works — choose by drug availability and patient preference.' }, { id: 'dpi', why: 'A DPI is an alternative.' });
    }
    return out;
  }

  /* ---------- SHA-256 (pure JS, ASCII input) — used to hash premium access codes ---------- */
  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var mp = Math.pow, mw = mp(2, 32), i, j, result = '', words = [], bits = ascii.length * 8;
    var hash = sha256.h = sha256.h || [], k = sha256.k = sha256.k || [], pc = k.length, comp = {};
    for (var c = 2; pc < 64; c++) {
      if (!comp[c]) { for (i = 0; i < 313; i += c) comp[i] = c; hash[pc] = (mp(c, 0.5) * mw) | 0; k[pc++] = (mp(c, 1 / 3) * mw) | 0; }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) { j = ascii.charCodeAt(i); if (j >> 8) return ''; words[i >> 2] |= j << ((3 - i) % 4) * 8; }
    words[words.length] = ((bits / mw) | 0); words[words.length] = bits;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), old = hash; hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
        var t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ (~e & hash[6])) + k[i] +
          (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash); hash[4] = (hash[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + old[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; result += (b < 16 ? '0' : '') + b.toString(16); }
    return result;
  }

  /* ---------- file kinds, Google Drive links, AI prompts ---------- */
  function fileKind(src, hint) {
    if (hint && hint !== 'auto') return hint;
    var raw = String(src || ''), low = raw.toLowerCase(), s = low.split('?')[0].split('#')[0];
    if (/youtu\.be\/|youtube\.com\/|youtube-nocookie\.com\/|vimeo\.com\/|fb\.watch\/|facebook\.com\/.*(video|watch|reel)/.test(low)) return 'video';
    if (/drive\.google\.com\//.test(low)) return 'drive';
    var m = s.match(/\.([a-z0-9]+)$/), e = m ? m[1] : '';
    if (e === 'pdf') return 'pdf';
    if (/^(mp4|webm|mov|m4v|ogv)$/.test(e)) return 'video';
    if (/^(mp3|wav|m4a|ogg|aac|oga)$/.test(e)) return 'audio';
    if (/^(png|jpe?g|gif|webp|svg)$/.test(e)) return 'image';
    if (/^https?:/.test(s) && !e) return 'link';
    return 'file';
  }
  function driveInfo(url) {
    var m = String(url || '').match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{10,})/);
    return m ? { id: m[1], preview: 'https://drive.google.com/file/d/' + m[1] + '/preview', download: 'https://drive.google.com/uc?export=download&id=' + m[1] } : null;
  }
  var AI_TASKS = [
    { id: 'explain', label: 'Explain it simply', text: 'Explain this lecture in simple language for a {level} learner, then list 3 take-home points.' },
    { id: 'quiz', label: 'Quiz me (5 questions)', text: 'Write 5 multiple-choice questions (4 options each) from these notes. Ask them one at a time, wait for my answer, then tell me if I am right and explain why.' },
    { id: 'flash', label: 'Make flashcards', text: 'Make 10 flashcards (front and back) from these notes and show them as a table.' },
    { id: 'case', label: 'Give me a clinical case', text: 'Write one short clinical case based on these notes with 3 step-by-step questions. Wait for my answers before you reveal the explanations.' },
    { id: 'check', label: 'Test my understanding', text: 'Ask me 3 open questions about these notes, one at a time, and give feedback on each answer.' },
    { id: 'teach', label: 'Help me teach it', text: 'Help me teach this topic in 5 minutes: an outline, one analogy, and two questions to ask the class.' }
  ];
  function buildAiPrompt(l, taskId, max, seriesTitle) {
    var task = AI_TASKS.filter(function (x) { return x.id === taskId; })[0] || AI_TASKS[0];
    var lvl = { student: 'student', resident: 'resident doctor', gp: 'GP or nurse' }[l.level] || 'student';
    var head = 'You are a careful pulmonology tutor. Use ONLY the lecture notes below. If something is not in the notes, say so instead of guessing. End with a reminder to check the original guideline and local protocols.\n\n';
    var title = 'Lecture: ' + (l.title_en || l.title || '') + (seriesTitle ? ' (' + seriesTitle + ')' : '') + '\nLevel: ' + lvl + '\n';
    var sum = l.summary ? 'Summary: ' + l.summary + '\n' : '';
    var pts = (l.keyPoints || []).slice(), refs = (l.refs || []).length ? 'References: ' + l.refs.join('; ') + '\n' : '';
    var tail = '\nTask: ' + task.text.replace('{level}', lvl);
    function assemble() { return head + title + sum + (pts.length ? 'Key points:\n' + pts.map(function (p, i) { return (i + 1) + '. ' + p; }).join('\n') + '\n' : '') + refs + tail; }
    var out = assemble();
    if (max) {
      while (out.length > max && pts.length > 1) { pts.pop(); out = assemble(); }
      if (out.length > max) { refs = ''; out = assemble(); }
      if (out.length > max) { sum = sum.slice(0, 160) + '…\n'; out = assemble(); }
    }
    return out;
  }

  /* ---------- registration helpers ---------- */
  function addDays(ymd, n) {
    var p = String(ymd).split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    d.setUTCDate(d.getUTCDate() + (+n || 0));
    return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
  }
  // Reads the registration message a learner sends (see register.js) back into fields
  function parseRequest(text) {
    var o = {}, s = String(text || '');
    function g(re) { var m = s.match(re); return m ? m[1].trim() : ''; }
    o.req = g(/(REG-[A-Z0-9]{4,10})/i).toUpperCase();
    o.planId = g(/Plan:[^\n]*\[([\w-]+)\]/i);
    o.planName = g(/Plan:\s*([^\n\[(]+)/i);
    o.name = g(/Name:\s*([^\n]+)/i); o.contact = g(/Contact:\s*([^\n]+)/i);
    o.email = g(/Email:\s*([^\n]+)/i); if (o.email === '-') o.email = '';
    o.method = g(/Payment method:\s*([^\n]+)/i); o.ref = g(/Payment reference:\s*([^\n]+)/i);
    return o;
  }

  /* ---------- Self-tests (shown on #/selftest) ---------- */
  var TESTS = [
    ['GOLD: mMRC 1, no exacerbation → A', function () { return goldClass({ mmrc: 1, mod: 0, sev: 0 }).group === 'A'; }],
    ['GOLD: mMRC 3, no exacerbation → B', function () { return goldClass({ mmrc: 3, mod: 0, sev: 0 }).group === 'B'; }],
    ['GOLD: CAAT 14 + 1 moderate → E', function () { return goldClass({ caat: 14, mod: 1, sev: 0 }).group === 'E'; }],
    ['GOLD: E with eos 340 → triple considered', function () { return goldClass({ mmrc: 0, mod: 1, eos: 340 }).triple === true; }],
    ['GOLD: CAAT 9 + mMRC 0 → A', function () { return goldClass({ mmrc: 0, caat: 9 }).group === 'A'; }],
    ['GOLD grade: FEV1 62% → GOLD 2', function () { return goldGrade(62).g === 2; }],
    ['GOLD grade: FEV1 29% → GOLD 4', function () { return goldGrade(29).g === 4; }],
    ['CURB-65: age 70 + confusion → 2 (moderate)', function () { var r = curb65({ confusion: true, urea: 6, unit: 'mmol', rr: 24, sbp: 120, dbp: 80, age: 70 }); return r.score === 2 && r.band.label === 'Moderate risk'; }],
    ['CURB-65: all five → 5 (high)', function () { var r = curb65({ confusion: true, urea: 10, unit: 'mmol', rr: 32, sbp: 85, dbp: 50, age: 80 }); return r.score === 5; }],
    ['CURB-65: BUN 25 mg/dL counts', function () { return curb65({ urea: 25, unit: 'bun', rr: 20, sbp: 120, dbp: 80, age: 40 }).score === 1; }],
    ['Spirometry: 1.6/3.0 L → obstructive', function () { return spiro({ fev1: 1.6, fvc: 3.0, fev1pct: 62, post: true }).kind === 'obs'; }],
    ['Spirometry: FEV1 62% → grade 2', function () { return spiro({ fev1: 1.6, fvc: 3.0, fev1pct: 62, post: true }).grade.g === 2; }],
    ['Spirometry: 2.5/3.0, FVC 60% → possible restriction', function () { return spiro({ fev1: 2.55, fvc: 3.0, fev1pct: 62, fvcpct: 60, post: true }).kind === 'res'; }],
    ['Spirometry: reversibility +14% and +320 mL → significant', function () { return spiro({ fev1: 2.6, fvc: 3.4, pre: 2.28, post: true }).rev.significant === true; }],
    ['ABG: 7.25 / 60 / 26 → respiratory acidosis (acute)', function () { var r = abg({ ph: 7.25, pco2: 60, hco3: 26 }); return r.primary === 'Respiratory acidosis' && /Acute respiratory acidosis/.test(r.compensation); }],
    ['ABG: 7.28 / 68 / 31 → acute-on-chronic', function () { return /Acute-on-chronic/.test(abg({ ph: 7.28, pco2: 68, hco3: 31 }).compensation); }],
    ['ABG: 7.10 / 40 / 12 → inadequate compensation', function () { var r = abg({ ph: 7.10, pco2: 40, hco3: 12 }); return r.primary === 'Metabolic acidosis' && r.numbers.winters === 26 && /inadequate/.test(r.compensation); }],
    ['ABG: 7.50 / 30 / 22 → acute respiratory alkalosis', function () { return /Acute respiratory alkalosis/.test(abg({ ph: 7.50, pco2: 30, hco3: 22 }).compensation); }],
    ['ABG: AG = 140 − (100 + 12) = 28', function () { return abg({ ph: 7.10, pco2: 26, hco3: 12, na: 140, cl: 100 }).numbers.ag === 28; }],
    ['ABG: P/F 80 on 40% → 200', function () { return abg({ ph: 7.4, pco2: 40, hco3: 24, po2: 80, fio2: 40 }).numbers.pf === 200; }],
    ['Pack-years: 20 cig/day × 40 y = 40', function () { return packYears(20, 40) === 40; }],
    ['BMI: 70 kg, 170 cm = 24.2', function () { return bmi(70, 170).v === 24.2; }],
    ['O₂: nasal cannula 2 L/min ≈ 29%', function () { return ncFiO2(2) === 29; }],
    ['SHA-256("abc") matches the standard value', function () { return sha256('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'; }],
    ['SHA-256("") matches the standard value', function () { return sha256('') === 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'; }],
    ['SHA-256 of a 2-block input matches the NIST value', function () { return sha256('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq') === '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'; }],
    ['SHA-256 gives the same answer when called twice', function () { return sha256('dls1|DEMOCODE0001') === sha256('dls1|DEMOCODE0001'); }],
    ['File kind: .PDF, .mp4, .mp3, .docx, youtube, plain page', function () { return fileKind('media/A.PDF') === 'pdf' && fileKind('x/v.mp4?x=1') === 'video' && fileKind('s.mp3') === 'audio' && fileKind('r.docx') === 'file' && fileKind('https://youtu.be/abcdefghijk') === 'video' && fileKind('https://example.com/page') === 'link' && fileKind('a.pdf', 'file') === 'file'; }],
    ['Google Drive link becomes a preview + download link', function () { var d = driveInfo('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQ/view?usp=sharing'); return d && d.id === '1AbCdEfGhIjKlMnOpQ' && /\/preview$/.test(d.preview) && /export=download/.test(d.download) && fileKind('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQ/view') === 'drive'; }],
    ['AI prompt holds title, key points and the task', function () { var p = buildAiPrompt({ title_en: 'Test lecture', level: 'resident', summary: 'S', keyPoints: ['Alpha point', 'Beta point'], refs: ['GOLD'] }, 'quiz', 0, 'COPD'); return /Lecture: Test lecture \(COPD\)/.test(p) && /1\. Alpha point/.test(p) && /2\. Beta point/.test(p) && /Task: Write 5 multiple-choice/.test(p) && /ONLY the lecture notes/.test(p); }],
    ['addDays: +30 days across a month and year end', function () { return addDays('2026-12-23', 30) === '2027-01-22' && addDays('2026-02-20', 10) === '2026-03-02' && addDays('2026-12-31', 1) === '2027-01-01'; }],
    ['Registration message is read back into its fields', function () { var r = parseRequest('Registration request REG-K7MQ2X\nPlan: Monthly — all premium [pl-month] (US$9)\nName: Sok Dara\nContact: @sokdara / 012 345 678\nEmail: -\nPayment method: ABA\nPayment reference: TXN 99812\nApp: https://x.netlify.app/'); return r.req === 'REG-K7MQ2X' && r.planId === 'pl-month' && r.name === 'Sok Dara' && r.contact === '@sokdara / 012 345 678' && r.email === '' && r.method === 'ABA' && r.ref === 'TXN 99812'; }],
    ['AI prompt is shortened to the limit (drops last key points first)', function () { var pts = []; for (var i = 0; i < 12; i++) pts.push('Point number ' + i + ' ' + new Array(180).join('x')); var p = buildAiPrompt({ title_en: 'Long', level: 'student', summary: 'S', keyPoints: pts, refs: ['R'] }, 'explain', 900); return p.length <= 900 && /1\. Point number 0/.test(p) && /Task: Explain this lecture/.test(p); }]
  ];

  window.CALC = { goldClass: goldClass, goldGrade: goldGrade, curb65: curb65, spiro: spiro, abg: abg, asthmaStep: asthmaStep, ncFiO2: ncFiO2, packYears: packYears, bmi: bmi, DEVICES: DEVICES, chooseDevice: chooseDevice, TESTS: TESTS, num: num, rnd: rnd, sha256: sha256, fileKind: fileKind, driveInfo: driveInfo, AI_TASKS: AI_TASKS, buildAiPrompt: buildAiPrompt, addDays: addDays, parseRequest: parseRequest };
})();
