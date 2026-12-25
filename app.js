/* ============================================================
   سيدار للمفروشات — واجهة المتجر
   ============================================================ */
'use strict';

const CFG = Object.assign({ supabaseUrl: '', supabaseKey: '', phone: '' }, window.SIDAR_CONFIG || {});
const CART_KEY = 'sidar_cart_v1';

const state = { catalog: null, cart: loadCart(), sel: {}, q: '', error: null };

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => Number(n).toLocaleString('ar-EG') + ' ج';

function toast(msg, ms = 2400) {
  const box = $('#toast');
  if (!box) return;
  box.innerHTML = '<div class="t show">' + esc(msg) + '</div>';
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { const t = $('.t', box); if (t) t.classList.remove('show'); }, ms);
}
function loadCart() { try { const a = JSON.parse(localStorage.getItem(CART_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function saveCart() { try { localStorage.setItem(CART_KEY, JSON.stringify(state.cart)); } catch (e) {} }
function cartCount() { return state.cart.reduce((n, l) => n + (l.qty || 1), 0); }

function api(path, opts) {
  if (!CFG.supabaseUrl || !CFG.supabaseKey) return Promise.reject(new Error('nodb'));
  const o = Object.assign({
    headers: { apikey: CFG.supabaseKey, Authorization: 'Bearer ' + CFG.supabaseKey, 'Content-Type': 'application/json' },
  }, opts || {});
  return fetch(CFG.supabaseUrl.replace(/\/$/, '') + path, o).then((r) =>
    r.text().then((t) => { if (!r.ok) throw new Error('api ' + r.status + ' ' + t.slice(0, 140)); return t ? JSON.parse(t) : null; }));
}
const rpc = (fn, args) => api('/rest/v1/rpc/' + fn, { method: 'POST', body: JSON.stringify(args || {}) });

/* ---------------- icons ---------------- */
const I = {
  cart: '<svg viewBox="0 0 24 24"><path d="M6 7h12l-1.2 12.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1Z"/></svg>',
  grid: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.6"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M6.5 4h3l1.5 4-2 1.5a12 12 0 0 0 5.5 5.5L16 13l4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4Z"/></svg>',
  fb: '<svg viewBox="0 0 24 24"><path d="M14.5 9V7.2c0-.8.4-1.2 1.3-1.2H17V3.2h-2c-2.4 0-3.6 1.2-3.6 3.5V9H9.6v2.9h1.8V21h3.1v-9.1h2.2l.3-2.9Z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s6.5-5.7 6.5-10.3A6.5 6.5 0 0 0 5.5 10.7C5.5 15.3 12 21 12 21Z"/><circle cx="12" cy="10.5" r="2.4"/></svg>',
  tick: '<svg viewBox="0 0 24 24"><path d="M5 13l4.5 4.5L19 7"/></svg>',
  bag: '<svg viewBox="0 0 24 24"><path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9.5 8V6.5a2.5 2.5 0 0 1 5 0V8"/></svg>',
  truck: '<svg viewBox="0 0 24 24"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.6"/><circle cx="17.5" cy="18" r="1.6"/></svg>',
};

/* ---------------- data ---------------- */
const CATS = () => (state.catalog && state.catalog.categories) || [];
const PRODS = () => (state.catalog && state.catalog.products) || [];
const SET = () => (state.catalog && state.catalog.settings) || {};
const productById = (id) => PRODS().find((p) => p.id === id) || null;
const categoryOf = (k) => CATS().find((c) => c.key === k) || null;
const productsOf = (cat) => (cat && cat !== 'all' ? PRODS().filter((p) => p.cat === cat) : PRODS());
const shopPhone = () => SET().phone || CFG.phone || '';
const shopName = () => SET().name || 'سيدار للمفروشات';

/* ---------------- chrome ---------------- */
function headerHTML(showBack) {
  return `<header class="top"><div class="top-in">
    ${showBack ? `<button class="icon-btn" data-act="back" aria-label="رجوع">${I.back}</button>` : `<a class="icon-btn" href="#/search" aria-label="بحث">${I.search}</a>`}
    <a class="brand" href="#/"><b>${esc(shopName())}</b><span>SIDAR</span></a>
    <a class="icon-btn" href="#/cart" aria-label="السلة">${I.cart}${cartCount() ? `<i class="badge">${cartCount()}</i>` : ''}</a>
  </div></header>`;
}

function tabsHTML(active) {
  const items = [['#/', 'الرئيسية', I.home, 'home'], ['#/c/all', 'الأقسام', I.grid, 'all'], ['#/about', 'عننا', I.info, 'about']];
  return `<nav class="tabs">${items.map(([h, l, ic, k]) => `<a href="${h}" class="${active === k ? 'on' : ''}">${ic}<span>${l}</span></a>`).join('')}
    <a href="#/cart" class="${active === 'cart' ? 'on' : ''}">${I.bag}<span>السلة${cartCount() ? ` (${cartCount()})` : ''}</span></a></nav>`;
}

function footerHTML() {
  const s = SET();
  return `<footer class="foot">
    <div class="fbrand">${esc(shopName())}</div>
    <p>${esc(s.tagline || 'مفروشات وجهاز عرايس — المحلة الكبرى')}</p>
    ${shopPhone() ? `<a class="row" href="tel:${esc(shopPhone())}">${I.phone}<span dir="ltr">${esc(shopPhone())}</span></a>` : ''}
    ${s.address ? `<div class="row">${I.pin}<span>${esc(s.address)}</span></div>` : ''}
    ${s.shipping ? `<div class="row">${I.truck}<span>${esc(s.shipping)}</span></div>` : ''}
    ${s.hours ? `<div class="row">${I.clock}<span>${esc(s.hours)}</span></div>` : ''}
    ${s.facebook ? `<a class="row" href="${esc(s.facebook)}" target="_blank" rel="noopener">${I.fb}<span>صفحتنا على فيسبوك</span></a>` : ''}
    <div class="copy">كل الحقوق محفوظة — ${esc(shopName())}</div>
  </footer>`;
}

function priceHTML(p) {
  if (p.price != null && p.price !== '') return `<div class="price">${money(p.price)}</div>`;
  return '<div class="price ask">السعر يتحدد على واتساب</div>';
}

function productCard(p) {
  const cat = categoryOf(p.cat);
  return `<a class="card" href="#/p/${esc(p.id)}">
    <div class="ph"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">
      ${cat ? `<span class="tag">${esc(cat.short || cat.name)}</span>` : ''}</div>
    <div class="body"><h3>${esc(p.name)}</h3>
      ${p.sizes && p.sizes.length ? `<div class="meta">${esc(p.sizes.join(' · '))}</div>` : ''}
      ${priceHTML(p)}</div></a>`;
}

/* ---------------- views ---------------- */
function viewHome() {
  const s = SET();
  const cats = CATS();
  const all = PRODS();
  const bridal = all.filter((p) => p.cat === 'bridal').slice(0, 4);
  const rest = all.filter((p) => p.cat !== 'bridal').slice(0, 8);
  return `${headerHTML(false)}
  <section class="hero">
    <img src="${esc(s.hero_image || 'assets/hero.jpg')}" alt="">
    <div class="hero-txt">
      <div class="hero-kicker">${esc(s.hero_kicker || 'المحلة الكبرى · شحن لكل المحافظات')}</div>
      <h1>${esc(s.hero_title || 'بيتك يستاهل يبقى أحلى')}</h1>
      <p>${esc(s.hero_sub || 'مفروشات ومراتب ولحف وديكور، وجهاز عرايس كامل — تختاري اللي يعجبك وتسيبي طلبك، وإحنا نكلمك.')}</p>
      <a class="btn-light" href="#/c/all">شوف التشكيلة</a>
    </div>
  </section>

  <section class="sec"><div class="sec-head"><h2>الأقسام</h2><a href="#/c/all">الكل</a></div></section>
  <div class="cats">${cats.map((c) => `<a class="cat" href="#/c/${esc(c.key)}">
      <img src="${esc(c.image)}" alt="" loading="lazy"><span>${esc(c.name)}${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</span></a>`).join('')}</div>

  ${bridal.length ? `<section class="sec"><div class="sec-head"><h2>جهاز العرايس</h2><a href="#/c/bridal">الكل</a></div>
    <div class="lead">جهاز كامل يجهّز بيتك من أول مرتبة لآخر قطعة ديكور.</div></section>
    <div class="grid">${bridal.map(productCard).join('')}</div>` : ''}

  ${rest.length ? `<section class="sec"><div class="sec-head"><h2>من تشكيلتنا</h2><a href="#/c/all">شوف الكل</a></div></section>
    <div class="grid">${rest.map(productCard).join('')}</div>` : ''}

  <section class="sec"><div class="sec-head"><h2>إزاي تطلب؟</h2></div></section>
  <div class="steps">
    <div class="step"><div class="n">١</div><div><b>اختار اللي يعجبك</b><span>من الأقسام، وشوف الصور والتفاصيل</span></div></div>
    <div class="step"><div class="n">٢</div><div><b>سيبلنا طلبك</b><span>اسمك ورقمك، والطلب بيوصلنا على طول</span></div></div>
    <div class="step"><div class="n">٣</div><div><b>إحنا نكلمك</b><span>نأكد معاك التفاصيل والسعر والتوصيل</span></div></div>
  </div>
  ${footerHTML()}
  ${tabsHTML('home')}`;
}

function viewCategory(key) {
  const cat = categoryOf(key);
  const list = productsOf(key);
  return `${headerHTML(true)}
  <div class="page"><h1>${esc(cat ? cat.name : 'كل التشكيلة')}</h1>
    <div style="font-size:12.5px;color:var(--muted)">${list.length} قطعة</div></div>
  <div class="filters">
    <a class="chip ${key === 'all' ? 'on' : ''}" href="#/c/all">الكل</a>
    ${CATS().map((c) => `<a class="chip ${key === c.key ? 'on' : ''}" href="#/c/${esc(c.key)}">${esc(c.name)}</a>`).join('')}
  </div>
  <div class="grid" style="margin-top:14px">${list.map(productCard).join('')}</div>
  ${list.length ? '' : '<div class="empty"><b>مفيش قطع في القسم ده دلوقتي</b><span>بص على باقي الأقسام</span></div>'}
  ${footerHTML()}
  ${tabsHTML('all')}`;
}

function viewProduct(id) {
  const p = productById(id);
  if (!p) return notFound();
  const cat = categoryOf(p.cat);
  const sel = state.sel[p.id] || {};
  const sizes = p.sizes || [];
  const colors = p.colors || [];
  return `${headerHTML(true)}
  <div class="pd-img"><button class="back" data-act="back" aria-label="رجوع">${I.back}</button>
    <img src="${esc(p.image)}" alt="${esc(p.name)}"></div>
  <div class="pd">
    ${cat ? `<div class="crumb"><a href="#/c/${esc(cat.key)}">${esc(cat.name)}</a></div>` : ''}
    <h1>${esc(p.name)}</h1>
    <div class="price-row">${p.price != null && p.price !== '' ? `<span class="price-now">${money(p.price)}</span>` : '<span class="price-ask">السعر يتحدد على واتساب</span>'}</div>
    ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ''}
    ${sizes.length ? `<div class="field"><label>المقاس</label><div class="chips">
      ${sizes.map((s) => `<button class="chip ${sel.size === s ? 'on' : ''}" data-act="size" data-size="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <div class="hint">لو مقاسك مش موجود، اكتبه في الملاحظات وإحنا نظبطه معاك.</div></div>` : ''}
    ${colors.length ? `<div class="field"><label>اللون</label><div class="chips">
      ${colors.map((c) => `<button class="chip ${sel.color === c ? 'on' : ''}" data-act="color" data-color="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>` : ''}
    <div class="note">السعر النهائي والتوصيل بنأكدهم معاك على واتساب قبل التنفيذ.</div>
  </div>
  <div class="buybar"><div class="buybar-in">
    <button class="btn btn-primary btn-block" data-act="add" data-id="${esc(p.id)}">أضف للسلة</button>
  </div></div>
  ${footerHTML()}`;
}

function viewSearch() {
  const q = (state.q || '').trim();
  const all = PRODS();
  const list = q ? all.filter((p) => (p.name + ' ' + (p.desc || '')).includes(q)) : [];
  return `${headerHTML(true)}
  <div class="page" style="padding-bottom:0"><h1>بحث</h1></div>
  <div class="searchbar"><input class="inp" id="q" value="${esc(q)}" placeholder="اسم القطعة أو القسم" autocomplete="off">${I.search}</div>
  ${q ? `<div class="grid" style="margin-top:14px">${list.map(productCard).join('')}</div>
    ${list.length ? '' : '<div class="empty"><b>مفيش نتائج</b><span>جرب كلمة تانية</span></div>'}` : ''}
  ${footerHTML()}
  ${tabsHTML('all')}`;
}

function viewCart() {
  if (!state.cart.length) return `${headerHTML(true)}
    <div class="empty">${I.bag}<b>السلة فاضية</b><span>اختار القطع اللي عجبتك وارجع هنا</span>
      <div style="margin-top:18px"><a class="btn btn-primary" href="#/c/all">شوف التشكيلة</a></div></div>
    ${tabsHTML('cart')}`;
  return `${headerHTML(true)}
  <div class="page"><h1>السلة</h1>
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:10px">${cartCount()} قطعة</div>
    ${state.cart.map((l, i) => {
      const p = productById(l.id);
      if (!p) return '';
      return `<div class="line"><img src="${esc(p.image)}" alt="">
        <div class="info"><h4>${esc(p.name)}</h4>
          <div class="sm">${l.size ? 'المقاس: ' + esc(l.size) : ''}${l.color ? ' · اللون: ' + esc(l.color) : ''}</div>
          <div class="qty"><button data-act="qty" data-i="${i}" data-d="-1" aria-label="أقل">−</button>
            <span>${l.qty || 1}</span>
            <button data-act="qty" data-i="${i}" data-d="1" aria-label="أكتر">+</button>
            <button class="rm" data-act="rm" data-i="${i}" style="margin-right:auto">حذف</button></div></div></div>`;
    }).join('')}
    <div class="note">الأسعار والتوصيل بنأكدهم معاك على واتساب حسب القطعة والمقاس.</div>
    <a class="btn btn-primary btn-block" href="#/order">كمّل الطلب</a>
  </div>
  ${tabsHTML('cart')}`;
}

function viewCheckout() {
  if (!state.cart.length) { location.hash = '#/cart'; return ''; }
  return `${headerHTML(true)}
  <div class="page"><h1>إتمام الطلب</h1>
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:18px">اكتب بياناتك والطلب هيوصلنا، وإحنا نكلمك على واتساب.</div>
    <form id="orderForm" novalidate>
      <div class="field"><label for="f-name">الاسم</label>
        <input class="inp" id="f-name" name="name" placeholder="اسمك" autocomplete="name">
        <div class="ferr" data-err="name">اكتب اسمك</div></div>
      <div class="field"><label for="f-phone">رقم الموبايل <i>(واتساب)</i></label>
        <input class="inp" id="f-phone" name="phone" inputmode="numeric" placeholder="01xxxxxxxxx" dir="ltr" autocomplete="tel">
        <div class="ferr" data-err="phone">اكتب رقم موبايل مصري صحيح</div></div>
      <div class="field"><label for="f-address">المحافظة والعنوان <i>(اختياري)</i></label>
        <input class="inp" id="f-address" name="address" placeholder="المحافظة، المدينة، العنوان"></div>
      <div class="field"><label for="f-note">ملاحظات <i>(اختياري)</i></label>
        <textarea class="inp" id="f-note" name="note" placeholder="مقاس معين، لون، أو أي تفاصيل تحب تقولها"></textarea></div>
      <div class="summary">
        <div class="row"><span>عدد القطع</span><b>${cartCount()}</b></div>
        <div class="row"><span>السعر</span><b>يتحدد على واتساب</b></div>
      </div>
      <div style="height:16px"></div>
      <button class="btn btn-primary btn-block" type="submit" id="submitBtn">أكّد الطلب</button>
      <div class="hint" style="text-align:center;margin-top:12px">بالضغط على «أكّد الطلب» طلبك بيوصل للمحل، والمحل هيكلمك على واتساب.</div>
    </form></div>`;
}

function viewDone(code) {
  return `${headerHTML(false)}
  <div class="done"><div class="tick">${I.tick}</div>
    <h1>طلبك وصل</h1>
    <p>المحل هيكلمك على واتساب على الرقم اللي كتبته، لتأكيد التفاصيل والسعر والتوصيل.</p>
    <div class="code" dir="ltr">${esc(code)}</div>
    <div style="font-size:12px;color:var(--muted);margin-bottom:22px">احتفظ بكود الطلب ده</div>
    <a class="btn btn-ghost" href="#/c/all">شوف باقي التشكيلة</a></div>
  ${tabsHTML('')}`;
}

function viewAbout() {
  const s = SET();
  return `${headerHTML(true)}
  <div class="page"><h1>عننا</h1>
    <p style="color:var(--ink2);font-size:13.5px;line-height:1.9">${esc(s.about || '')}</p>
    <div class="summary" style="margin-top:18px">
      ${s.address ? `<div class="row"><span>العنوان</span><b>${esc(s.address)}</b></div>` : ''}
      ${s.shipping ? `<div class="row"><span>التوصيل</span><b>${esc(s.shipping)}</b></div>` : ''}
      ${s.hours ? `<div class="row"><span>المواعيد</span><b>${esc(s.hours)}</b></div>` : ''}
      ${shopPhone() ? `<div class="row"><span>الموبايل</span><b dir="ltr">${esc(shopPhone())}</b></div>` : ''}
    </div>
    <div class="note" style="margin-top:18px">الطلب من الموقع بيوصل للمحل على طول، والمحل بيكلمك على واتساب لتأكيد السعر والتوصيل قبل التنفيذ.</div>
  </div>
  ${footerHTML()}
  ${tabsHTML('about')}`;
}

function notFound() {
  return `${headerHTML(true)}<div class="empty"><b>الصفحة مش موجودة</b><a class="btn btn-primary" href="#/">الرئيسية</a></div>`;
}

/* ---------------- render ---------------- */
function parseRoute() {
  const raw = (location.hash || '#/').replace(/^#/, '');
  const [path, qs] = raw.split('?');
  return { parts: path.split('/').filter(Boolean), query: new URLSearchParams(qs || '') };
}

function render() {
  const app = $('#app');
  if (!app) return;
  if (!state.catalog) {
    app.innerHTML = `${headerHTML(false)}<div class="grid" style="margin-top:16px">
      ${Array.from({ length: 6 }).map(() => '<div class="card"><div class="ph skel"></div><div class="body"><div class="skel" style="height:12px;border-radius:6px"></div></div></div>').join('')}</div>`;
    return;
  }
  const r = parseRoute();
  const p0 = r.parts[0] || '';
  if (r.query.get('q') != null) state.q = r.query.get('q');
  let html;
  if (p0 === '') html = viewHome();
  else if (p0 === 'c') html = viewCategory(r.parts[1] || 'all');
  else if (p0 === 'p') html = viewProduct(r.parts[1]);
  else if (p0 === 'cart') html = viewCart();
  else if (p0 === 'order') html = viewCheckout();
  else if (p0 === 'done') html = viewDone(r.parts[1] || '');
  else if (p0 === 'about') html = viewAbout();
  else if (p0 === 'search') html = viewSearch();
  else html = notFound();
  app.innerHTML = html;
  window.scrollTo(0, 0);
  afterRender();
}

function afterRender() {
  const q = $('#q');
  if (q) {
    q.addEventListener('input', () => {
      state.q = q.value;
      const v = q.value.trim();
      const list = v ? PRODS().filter((p) => (p.name + ' ' + (p.desc || '')).includes(v)) : [];
      const grid = $('.grid');
      if (grid) grid.innerHTML = list.map(productCard).join('');
    });
    if (state.q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }
  const form = $('#orderForm');
  if (form) form.addEventListener('submit', submitOrder);
}

/* ---------------- actions ---------------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  if (act === 'back') { e.preventDefault(); if (history.length > 1) history.back(); else location.hash = '#/'; return; }
  if (act === 'size' || act === 'color') {
    const id = parseRoute().parts[1];
    const s = state.sel[id] || (state.sel[id] = {});
    if (act === 'size') s.size = el.dataset.size; else s.color = el.dataset.color;
    $$('.chip', el.parentElement).forEach((c) => c.classList.remove('on'));
    el.classList.add('on');
    return;
  }
  if (act === 'add') {
    const id = el.dataset.id;
    const p = productById(id);
    if (!p) return;
    const s = state.sel[id] || {};
    if (p.sizes && p.sizes.length && !s.size) { toast('اختار المقاس الأول'); return; }
    const line = { id, size: s.size || '', color: s.color || '', qty: 1 };
    const ex = state.cart.find((l) => l.id === line.id && l.size === line.size && l.color === line.color);
    if (ex) ex.qty = (ex.qty || 1) + 1; else state.cart.push(line);
    saveCart(); toast('اتضافت للسلة'); render();
    return;
  }
  if (act === 'qty') {
    const l = state.cart[Number(el.dataset.i)];
    if (!l) return;
    l.qty = Math.max(1, (l.qty || 1) + Number(el.dataset.d));
    saveCart(); render();
    return;
  }
  if (act === 'rm') { state.cart.splice(Number(el.dataset.i), 1); saveCart(); render(); }
});

async function submitOrder(e) {
  e.preventDefault();
  const f = e.target;
  const name = f.name.value.trim();
  const phone = f.phone.value.replace(/[\s-]/g, '').trim();
  const address = f.address.value.trim();
  const note = f.note.value.trim();
  let ok = true;
  const setErr = (k, on) => {
    const inp = f.querySelector('[name="' + k + '"]');
    const err = f.querySelector('[data-err="' + k + '"]');
    if (inp) inp.classList.toggle('err', on);
    if (err) err.classList.toggle('on', on);
    if (on) ok = false;
  };
  setErr('name', name.length < 3);
  setErr('phone', !/^01[0125][0-9]{8}$/.test(phone));
  if (!ok) return;

  const btn = $('#submitBtn');
  btn.disabled = true; btn.textContent = 'بيتبعت…';
  const lines = state.cart.map((l) => {
    const p = productById(l.id) || {};
    return { id: l.id, name: p.name || '', size: l.size || '', color: l.color || '', qty: l.qty || 1 };
  });
  try {
    const res = await rpc('create_order', { p_name: name, p_phone: phone, p_address: address, p_note: note, p_lines: lines });
    if (!res || !res.ok) throw new Error((res && res.error) || 'failed');
    state.cart = []; saveCart();
    location.hash = '#/done/' + encodeURIComponent(res.code);
  } catch (err) {
    btn.disabled = false; btn.textContent = 'أكّد الطلب';
    toast('مش عارفين نسجل الطلب دلوقتي — جرب تاني');
  }
}

/* ---------------- boot ---------------- */
async function boot() {
  try {
    const data = await rpc('catalog', {});
    state.catalog = data || { products: [], categories: [], settings: {} };
  } catch (err) {
    state.error = err;
    state.catalog = window.SIDAR_CATALOG || { products: [], categories: [], settings: {} };
  }
  render();
}
window.addEventListener('hashchange', render);
document.addEventListener('DOMContentLoaded', boot);
if (document.readyState !== 'loading') boot();
