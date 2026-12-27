/* ============================================================
   Gardens Produce – App (app.html)
   The order goes out by WhatsApp or text message to (571) 645-9610.
   The phone remembers the restaurant name and the last order.
   ============================================================ */
(function () {
  const PHONE = '15716459610';
  const P = (window.GP_PRODUCTS || []).map((p, i) => ({ id: 'p' + i, name: p.n, cat: p.c, img: p.i }));
  const CATS = ['All'].concat(window.GP_CATS || []);
  const POPULAR = ['Avocado Villita 48ct Green / Ripe', 'Roma Jumbo', 'Lime Mx 200ct'];
  const $ = (id) => document.getElementById(id);
  const store = {
    get(k, d) { try { const v = localStorage.getItem('gp_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('gp_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, u) => n === 1 ? u : (u === 'box' ? 'boxes' : u === 'lb' ? 'lb' : u === 'bunch' ? 'bunches' : u + 's');

  const state = { qty: {}, extras: [], filter: 'All', search: '', reqQty: 1, reqUnit: 'case' };

  /* ---------- screens ---------- */
  const screens = { home: 'sHome', list: 'sList', request: 'sRequest', cart: 'sCart', done: 'sDone' };
  function go(name) {
    Object.values(screens).forEach((id) => $(id).classList.remove('is-on'));
    $(screens[name]).classList.add('is-on');
    $('listDock').style.display = name === 'list' ? '' : 'none';
    if (name === 'list') renderList();
    if (name === 'cart') renderCart();
    if (name === 'home') renderHome();
    window.scrollTo(0, 0);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) go(b.dataset.go);
  });

  /* ---------- home ---------- */
  function renderHome() {
    const biz = store.get('biz', '');
    if (biz) { $('helloSmall').textContent = 'Welcome back,'; $('helloName').innerHTML = esc(biz); }
    const last = store.get('last', null);
    $('repeatBtn').disabled = !last;
    let favNames = POPULAR;
    if (last && last.items && last.items.length) {
      const mine = last.items.map((x) => x.name).filter((n) => P.some((p) => p.name === n));
      if (mine.length) { favNames = mine.concat(POPULAR.filter((n) => !mine.includes(n))).slice(0, 3); $('favTitle').textContent = 'Your favorites'; }
    }
    $('favs').innerHTML = favNames.map((n) => P.find((p) => p.name === n)).filter(Boolean).map((p) =>
      `<button class="fav" data-add="${p.id}"><img src="${p.img}" alt="" loading="lazy"><span>${esc(p.name)}</span></button>`).join('');
  }
  $('favs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    state.qty[b.dataset.add] = (state.qty[b.dataset.add] || 0) + 1; go('list');
  });
  $('repeatBtn').addEventListener('click', () => {
    const last = store.get('last', null); if (!last) return;
    state.qty = {}; state.extras = [];
    (last.items || []).forEach((x) => { const p = P.find((q) => q.name === x.name); if (p) state.qty[p.id] = x.qty; });
    state.extras = (last.extras || []).slice();
    go('cart');
  });

  /* ---------- fresh list ---------- */
  $('chips').innerHTML = CATS.map((c) => `<button class="chip${c === 'All' ? ' is-on' : ''}" role="tab" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
  $('chips').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    state.filter = b.dataset.cat;
    document.querySelectorAll('.chip').forEach((x) => x.classList.toggle('is-on', x === b));
    renderList();
  });
  $('q').addEventListener('input', (e) => { state.search = e.target.value; renderList(); });

  function renderList() {
    const t = state.search.trim().toLowerCase();
    const shown = P.filter((p) => (state.filter === 'All' || p.cat === state.filter) && (!t || p.name.toLowerCase().includes(t)));
    let html = shown.map((p) => `
      <div class="item">
        <img src="${p.img}" alt="" loading="lazy">
        <div class="nm"><b>${esc(p.name)}</b><small>${esc(p.cat)}</small></div>
        <div class="qty"><button data-less="${p.id}" aria-label="Less ${esc(p.name)}">−</button><span>${state.qty[p.id] || 0}</span><button class="plus" data-more="${p.id}" aria-label="More ${esc(p.name)}">+</button></div>
      </div>`).join('');
    if (!shown.length) html = `<div class="empty">We don't show "${esc(state.search)}" here, but we can bring it. Request it below.</div>`;
    html += `<button class="ask" data-go="request"><i>+</i><span><b>Can't find it? Request it here</b><small>Tell us what you need and we'll bring it</small></span></button>`;
    $('list').innerHTML = html;
    updateCount();
  }
  $('list').addEventListener('click', (e) => {
    const m = e.target.closest('[data-more]'), l = e.target.closest('[data-less]');
    const id = m ? m.dataset.more : l ? l.dataset.less : null; if (!id) return;
    state.qty[id] = Math.max(0, (state.qty[id] || 0) + (m ? 1 : -1));
    (m || l).parentElement.querySelector('span').textContent = state.qty[id];
    updateCount();
  });
  function lines() {
    return P.filter((p) => state.qty[p.id] > 0).map((p) => ({ id: p.id, name: p.name, qty: state.qty[p.id] }));
  }
  function updateCount() {
    const n = lines().length + state.extras.length;
    $('count').textContent = n === 1 ? '1 item' : n + ' items';
  }

  /* ---------- request ---------- */
  const UNITS = ['case', 'box', 'bag', 'bunch', 'lb'];
  function renderReq() {
    $('reqQtyLbl').textContent = state.reqQty + ' ' + plural(state.reqQty, state.reqUnit);
    $('units').innerHTML = UNITS.map((u) => `<button class="chip${u === state.reqUnit ? ' is-on' : ''}" data-unit="${u}">${u.charAt(0).toUpperCase() + u.slice(1)}</button>`).join('');
  }
  $('units').addEventListener('click', (e) => { const b = e.target.closest('[data-unit]'); if (b) { state.reqUnit = b.dataset.unit; renderReq(); } });
  $('reqLess').addEventListener('click', () => { state.reqQty = Math.max(1, state.reqQty - 1); renderReq(); });
  $('reqMore').addEventListener('click', () => { state.reqQty += 1; renderReq(); });
  $('reqAdd').addEventListener('click', () => {
    const name = $('reqName').value.trim();
    if (!name) { $('fReq').classList.add('bad'); $('reqName').focus(); return; }
    $('fReq').classList.remove('bad');
    state.extras.push({ name, qty: state.reqQty, unit: state.reqUnit });
    $('reqName').value = ''; state.reqQty = 1; state.reqUnit = 'case'; renderReq();
    go('cart');
  });
  renderReq();

  /* ---------- cart ---------- */
  function renderCart() {
    const L = lines();
    let html = '';
    if (!L.length && !state.extras.length) html = `<div class="empty">Your order is empty. Add produce from the Fresh List.</div>`;
    html += L.map((x) => `<div class="line"><div><b>${esc(x.name)}</b></div><div><span class="q">Qty ${x.qty}</span><button class="x" data-del="${x.id}" aria-label="Remove ${esc(x.name)}">×</button></div></div>`).join('');
    html += state.extras.map((x, i) => `<div class="line"><div><b>${esc(x.name)}</b><small>Special request</small></div><div><span class="q">${x.qty} ${plural(x.qty, x.unit)}</span><button class="x" data-delx="${i}" aria-label="Remove ${esc(x.name)}">×</button></div></div>`).join('');
    html += `<button class="linkbtn" style="display:block;padding:12px 0" data-go="list">+ Add more items</button>`;
    $('cart').innerHTML = html;
    $('biz').value = $('biz').value || store.get('biz', '');
    $('who').value = $('who').value || store.get('who', '');
  }
  $('cart').addEventListener('click', (e) => {
    const d = e.target.closest('[data-del]'), dx = e.target.closest('[data-delx]');
    if (d) { delete state.qty[d.dataset.del]; renderCart(); }
    if (dx) { state.extras.splice(+dx.dataset.delx, 1); renderCart(); }
  });

  function message() {
    const biz = $('biz').value.trim(), who = $('who').value.trim(), note = $('note').value.trim();
    let t = `Hi Gardens Produce! New order from ${biz}${who ? ' (' + who + ')' : ''}:\n`;
    lines().forEach((x) => { t += `\n• ${x.qty} × ${x.name}`; });
    state.extras.forEach((x) => { t += `\n• ${x.qty} ${plural(x.qty, x.unit)} × ${x.name} (special request)`; });
    if (note) t += `\n\nNote: ${note}`;
    t += `\n\nSent from the Gardens Produce app`;
    return t;
  }
  function send(kind) {
    if (!lines().length && !state.extras.length) { go('list'); return; }
    const biz = $('biz').value.trim();
    if (!biz) { $('fBiz').classList.add('bad'); $('biz').focus(); return; }
    $('fBiz').classList.remove('bad');
    store.set('biz', biz); store.set('who', $('who').value.trim());
    store.set('last', { items: lines().map((x) => ({ name: x.name, qty: x.qty })), extras: state.extras });
    const text = encodeURIComponent(message());
    const url = kind === 'wa' ? `https://wa.me/${PHONE}?text=${text}` : `sms:+${PHONE}${/iPhone|iPad|iPod/.test(navigator.userAgent) ? '&' : '?'}body=${text}`;
    $('reopen').href = url; $('reopen').target = kind === 'wa' ? '_blank' : '_self';
    $('reopenTxt').textContent = kind === 'wa' ? 'Open WhatsApp again' : 'Open Messages again';
    const w = window.open(url, kind === 'wa' ? '_blank' : '_self');
    state.qty = {}; state.extras = []; $('note').value = '';
    go('done');
  }
  $('sendWa').addEventListener('click', () => send('wa'));
  $('sendSms').addEventListener('click', () => send('sms'));

  /* ---------- add to home screen ---------- */
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const isPhone = /Android|iPhone|iPad|iPod/.test(navigator.userAgent);
  let deferred = null;
  if (!standalone && !store.get('noInstall', false)) {
    if (isIOS) {
      $('installTxt').innerHTML = 'Tap <svg class="share-ico" viewBox="0 0 24 24" aria-label="Share"><path d="M12 15V3M8 7l4-4 4 4"/><path d="M6 11v9h12v-9"/></svg> <b style="display:inline">Share</b> at the bottom of Safari, then <b style="display:inline">Add to Home Screen</b>.';
      $('install').classList.add('is-on');
    } else if (isPhone) {
      $('installTxt').textContent = 'Open your browser menu ⋮ and tap "Add to Home screen" or "Install app".';
      $('install').classList.add('is-on');
    }
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); deferred = e;
    if (standalone || store.get('noInstall', false)) return;
    $('installTxt').textContent = 'Order in a few taps, right from your home screen.';
    $('installBtn').hidden = false; $('install').classList.add('is-on');
  });
  $('installBtn').addEventListener('click', async () => {
    if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('install').classList.remove('is-on');
  });
  $('installClose').addEventListener('click', () => { $('install').classList.remove('is-on'); store.set('noInstall', true); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

  go('home');
})();
