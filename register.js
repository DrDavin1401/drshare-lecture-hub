/* ==========================================================================
   Register & pay: choose a plan, enter details, see how to pay, create a request
   message to send to the host (Telegram / email / WhatsApp), then type the access
   code that comes back. The app never handles money and stores nothing online.
   ========================================================================== */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, icon = App.icon;

  function planName(p) { return App.loc(p, 'name'); }
  /* a plan with no real price yet (empty, '[set price]' or 'Ask for price') shows 'Ask for price' in the chosen language */
  function noPrice(p) { var x = String(p.price || '').trim().toLowerCase(); return !x || x === '[set price]' || x === 'ask for price'; }
  function priceShow(p) { return noPrice(p) ? t('askPrice') : p.price; }
  function priceMsg(p) { return noPrice(p) ? 'ask for price' : p.price; }
  function duration(p) { return p.days ? t('validFor') + ' ' + p.days + ' ' + t('days') + ' ' + t('fromFirstUse') : t('lifetime'); }
  App.planName = planName; App.planDuration = duration;

  function redeemCard() {
    var msg = h('p', { class: 'bad small', role: 'alert' }), inp = h('input', { type: 'text', placeholder: 'XXXX-XXXX-XXXX', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': t('accessCode') });
    function go() { var r = App.redeem(inp.value); if (!r.ok) { msg.textContent = r.msg; return; } App.toast(t('unlocked'), 'ok'); App.go('/me'); }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    return h('section', { class: 'card unlock' }, h('h2', null, t('haveCode')), h('div', { class: 'row wrap' }, inp, h('button', { class: 'btn primary', type: 'button', onclick: go }, icon('check', 18), t('unlock'))), msg,
      h('p', { class: 'muted small' }, t('haveAccount') + ' ', h('a', { href: '#/signin' }, t('signIn'))));
  }

  App.route(/^\/register$/, function (m, q) {
    var P = App.premiumCfg(), s = App.db.settings, root = h('div', { class: 'page narrow' });
    var plans = (App.db.plans || []).filter(function (p) { return p.status !== 'draft'; });
    root.appendChild(h('h1', null, t('registerPay')));
    if (!App.premiumOn() || !plans.length) { root.appendChild(h('div', { class: 'card muted center' }, t('noPlans'))); return root; }
    root.appendChild(h('div', { class: 'card tint' }, t('regIntro')));

    var sel = q.plan && plans.some(function (p) { return p.id === q.plan; }) ? q.plan : plans[0].id, priceEl = h('b', { class: 'price' }, '');
    var radios = plans.map(function (p) {
      return h('label', { class: 'radio-card plan-card' }, h('input', { type: 'radio', name: 'plan', value: p.id, checked: p.id === sel, onchange: function () { sel = p.id; refresh(); } }),
        h('span', { class: 'grow' }, h('b', null, planName(p)), h('br'), h('small', { class: 'muted' }, duration(p) + ' · ' + App.scopeLabel(p.scope))), h('span', { class: 'price' }, priceShow(p)));
    });
    function cur() { return plans.filter(function (p) { return p.id === sel; })[0]; }
    function refresh() { priceEl.textContent = priceShow(cur()); }

    var name = h('input', { type: 'text', value: App.user.name || '', autocomplete: 'name', 'aria-label': t('yourName') }), contact = h('input', { type: 'text', autocomplete: 'tel', placeholder: '@telegram / 012 345 678', 'aria-label': t('contactField') }), email = h('input', { type: 'text', autocomplete: 'email', 'aria-label': t('emailOptional') });
    var methods = (P.methods || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    var method = h('select', { 'aria-label': t('paymentMethod') }, (methods.length ? methods : ['Bank / KHQR / wallet']).map(function (x) { return h('option', { value: x.split(':')[0].trim() }, x); }));
    var ref = h('input', { type: 'text', 'aria-label': t('payRef') });

    var form = h('div');
    form.appendChild(h('section', { class: 'card' }, h('h2', null, t('choosePlan')), h('div', { class: 'radios plans' }, radios)));
    form.appendChild(h('section', { class: 'card form' }, h('h2', null, t('yourDetails')),
      h('div', { class: 'fields' }, h('label', { class: 'fld' }, h('span', null, t('yourName')), name), h('label', { class: 'fld' }, h('span', null, t('contactField')), contact), h('label', { class: 'fld wide' }, h('span', null, t('emailOptional')), email)),
      h('p', { class: 'muted small' }, t('regPrivacy'))));
    form.appendChild(h('section', { class: 'card' }, h('h2', null, t('payHow')),
      h('p', null, t('planPrice') + ': ', priceEl), h('h4', null, t('payTo')),
      h('ul', { class: 'plain pay-methods' }, (methods.length ? methods : ['—']).map(function (x) { return h('li', null, icon('check', 14), ' ', x); })),
      P.qr ? h('img', { class: 'qr', src: P.qr, alt: 'Payment QR code' }) : null,
      h('div', { class: 'tipbox' }, h('b', null, 'TIP'), ' ', t('noteRef')),
      h('div', { class: 'fields' }, h('label', { class: 'fld' }, h('span', null, t('paymentMethod')), method), h('label', { class: 'fld' }, h('span', null, t('payRef')), ref)),
      h('p', { class: 'muted small' }, t('payNote'))));
    var out = h('div');
    form.appendChild(h('section', { class: 'card' }, h('h2', null, t('sendReq')), h('button', { class: 'btn accent lg', type: 'button', onclick: create }, icon('send', 18), t('createRequest'))));
    refresh();

    function create() {
      var p = cur(), nm = name.value.trim(), ct = contact.value.trim();
      if (!nm || !ct) { App.toast(t('fillRequired'), 'bad'); return; }
      var id = 'REG-' + App.makeCode().replace(/-/g, '').slice(0, 6);
      var msg = ['Registration request ' + id, 'Plan: ' + p.name_en + ' [' + p.id + '] (' + priceMsg(p) + ')', 'Name: ' + nm, 'Contact: ' + ct, 'Email: ' + (email.value.trim() || '-'), 'Payment method: ' + method.value, 'Payment reference: ' + (ref.value.trim() || '(receipt attached)'), 'App: ' + location.origin + location.pathname].join('\n');
      if (!App.user.name) App.user.name = nm;
      App.user.requests.push({ id: id, plan: p.id, planName: p.name_en, price: priceMsg(p), name: nm, contact: ct, date: new Date().toISOString(), msg: msg }); App.saveUser();
      App.toast(t('requestSaved'), 'ok'); showResult(id, msg, p);
    }
    function showResult(id, msg, p) {
      var ta = h('textarea', { rows: 8, readonly: true, 'aria-label': t('copyRequest') }); ta.value = msg;
      var links = [];
      if (P.contact) links.push(h('a', { class: 'btn primary', href: P.contact, target: '_blank', rel: 'noopener', onclick: function () { App.copy(msg); } }, icon('send', 18), t('sendVia') + ' Telegram / Messenger'));
      links.push(h('a', { class: 'btn ghost', href: 'https://wa.me/?text=' + encodeURIComponent(msg), target: '_blank', rel: 'noopener' }, icon('msg', 18), 'WhatsApp'));
      if (s.email) links.push(h('a', { class: 'btn ghost', href: 'mailto:' + s.email + '?subject=' + encodeURIComponent('Registration ' + id) + '&body=' + encodeURIComponent(msg) }, icon('send', 18), 'Email'));
      links.push(h('button', { class: 'btn ghost', type: 'button', onclick: function () { App.copy(msg); } }, icon('copy', 18), t('copyRequest')));
      out.replaceChildren(h('section', { class: 'card result-req' }, h('small', { class: 'muted' }, t('requestCode')), h('div', { class: 'req-code' }, id), h('p', null, t('requestReady')), h('div', { class: 'tipbox' }, h('b', null, 'TIP'), ' ', t('noteRef')), ta, h('div', { class: 'row wrap' }, links)));
      form.hidden = true; out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    root.appendChild(form); root.appendChild(out);

    var mine = App.user.requests.slice().reverse();
    if (mine.length) root.appendChild(h('section', { class: 'card' }, h('h2', null, t('myRequests')), mine.map(function (r) {
      return h('details', null, h('summary', null, h('b', null, r.id), ' · ' + (r.planName || r.plan) + ' · ' + App.fmtDate(r.date)), h('p', { class: 'muted small' }, t('statusSent')), h('p', { class: 'prompt-text' }, r.msg), h('button', { class: 'btn ghost sm', type: 'button', onclick: function () { App.copy(r.msg); } }, icon('copy', 14), t('copyRequest')));
    })));
    root.appendChild(redeemCard());
    return root;
  });
})();
