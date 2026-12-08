import { firebaseConfig, defaultWhatsAppNumber } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, getIdTokenResult } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, addDoc, deleteDoc, updateDoc, onSnapshot, query, where, orderBy, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const UI_MESSAGES = {
  addToCart: 'أضف للسلة', wishlistTitle: 'المفضلة', categoryExplore: 'استكشف',
  emptyCart: 'حقيبة التسوق فارغة حالياً.', noSearchResults: 'لا توجد منتجات مطابقة لبحثك.',
  addedToCart: 'تمت إضافة المنتج إلى السلة', removedFromWishlist: 'تمت الإزالة من المفضلة',
  addedToWishlist: 'تمت الإضافة إلى المفضلة ♥', emptyCheckout: 'السلة فارغة!',
  orderFailed: 'تعذر تسجيل الطلب. حاول مرة أخرى بعد قليل.', orderComplete: 'تم تسجيل طلبك وتحويلك إلى واتساب', whatsappMissing: 'رقم واتساب المتجر غير مضبوط. تواصل مع المتجر أو أبلغ الإدارة.',
  newsletterFailed: 'تعذر الاشتراك الآن. حاول مرة أخرى.', newsletterComplete: 'تم اشتراكك في نشرة VELOR بنجاح ✨',
  productFailed: 'تعذر حفظ المنتج. تأكد من صلاحيات الأدمن.', productSaved: 'تم حفظ المنتج بنجاح',
  settingsFailed: 'تعذر حفظ الإعدادات. تأكد من صلاحيات الأدمن.', settingsSaved: 'تم حفظ الإعدادات',
  contentFailed: 'تعذر حفظ المحتوى. تأكد من صلاحيات الأدمن.', contentSaved: 'تم حفظ ونشر المحتوى',
  productDeleteFailed: 'تعذر حذف المنتج من Firebase', productDeleted: 'تم حذف المنتج',
  adminRequired: 'سجّل الدخول بحساب أدمن للمتابعة.', adminSetupMissing: 'إعداد Firebase غير مكتمل.',
  notAnAdmin: 'الحساب لا يملك صلاحية الأدمن.', loginFailed: 'تعذر تسجيل الدخول. تحقق من الحساب وكلمة المرور.',
  productsFailed: 'تعذر تحميل المنتجات من Firebase', ordersFailed: 'تعذر تحميل الطلبات'
};

const UI_MESSAGE_LABELS = {
  addToCart: 'زر إضافة المنتج للسلة', wishlistTitle: 'تسمية زر المفضلة', categoryExplore: 'زر استكشاف القسم',
  emptyCart: 'رسالة السلة الفارغة', noSearchResults: 'رسالة عدم وجود نتائج بحث',
  addedToCart: 'رسالة إضافة منتج للسلة', removedFromWishlist: 'رسالة إزالة من المفضلة',
  addedToWishlist: 'رسالة إضافة للمفضلة', emptyCheckout: 'رسالة تأكيد طلب بسلة فارغة',
  orderFailed: 'رسالة فشل تسجيل الطلب', orderComplete: 'رسالة نجاح تسجيل الطلب', whatsappMissing: 'رسالة عدم إعداد رقم واتساب',
  newsletterFailed: 'رسالة فشل الاشتراك', newsletterComplete: 'رسالة نجاح الاشتراك',
  productFailed: 'رسالة فشل حفظ المنتج', productSaved: 'رسالة نجاح حفظ المنتج',
  settingsFailed: 'رسالة فشل حفظ الإعدادات', settingsSaved: 'رسالة نجاح حفظ الإعدادات',
  contentFailed: 'رسالة فشل حفظ المحتوى', contentSaved: 'رسالة نجاح حفظ المحتوى',
  productDeleteFailed: 'رسالة فشل حذف المنتج', productDeleted: 'رسالة نجاح حذف المنتج',
  adminRequired: 'رسالة طلب صلاحية الأدمن', adminSetupMissing: 'رسالة نقص إعداد Firebase',
  notAnAdmin: 'رسالة حساب بلا صلاحية أدمن', loginFailed: 'رسالة فشل تسجيل الدخول',
  productsFailed: 'رسالة تعذر تحميل المنتجات', ordersFailed: 'رسالة تعذر تحميل الطلبات'
};

const hasFirebase = firebaseConfig.apiKey && !firebaseConfig.apiKey.includes('YOUR_');
let auth = null;
let db = null;

if (hasFirebase) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

const state = {
  products: [],
  orders: JSON.parse(localStorage.getItem('velor_luxury_orders') || '[]'),
  cart: JSON.parse(localStorage.getItem('velor_luxury_cart') || '[]'),
  wishlist: JSON.parse(localStorage.getItem('velor_luxury_wish') || '[]'),
  whatsapp: (localStorage.getItem('velor_luxury_wa') === '201000000000' ? '' : localStorage.getItem('velor_luxury_wa')) || defaultWhatsAppNumber,
  siteContent: { text: {}, heroes: [], categories: [], categoryLabels: {}, messages: {}, currencyLabel: 'EGP' },
  isAdmin: false,
  filter: 'all',
  search: '',
  heroIndex: 0
};

const $ = (s) => document.querySelector(s);
const money = (n) => `${Number(n || 0).toLocaleString('en-US')} ${state.siteContent.currencyLabel || 'EGP'}`;
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const uiText = (key) => state.siteContent.messages?.[key] || UI_MESSAGES[key] || key;
let cmsBindings = new Map();
let stopOrdersListener = null;

function ignoredForCMS(element) {
  return !element || element.closest([
    '.admin-view', '#heroEyebrow', '#heroMainTitle', '#heroDesc', '#heroBtn',
    '#categoryStrip', '#filters', '#menuProducts', '#marketProductsGrid', '#cartItems',
    '#recentOrders', '#allOrders', '#adminProducts', '#toast', '[data-cms-ignore]'
  ].join(','));
}

function discoverCMSFields() {
  const root = document.body;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue.trim() || ignoredForCMS(node.parentElement)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  textNodes.forEach((node, index) => {
    const parent = node.parentElement;
    if (parent.matches('[data-cms-key]') || parent.hasAttribute('data-cms-key')) return;
    const key = `text:${index}`;
    const span = document.createElement('span');
    span.dataset.cmsKey = key;
    span.textContent = node.nodeValue;
    node.replaceWith(span);
  });

  cmsBindings = new Map([...document.querySelectorAll('[data-cms-key]')].map((element) => [element.dataset.cmsKey, { type: 'text', element }]));
  const attrNames = ['placeholder', 'aria-label', 'title', 'alt'];
  let attrIndex = 0;
  [...document.body.querySelectorAll('*')].filter((element) => !ignoredForCMS(element)).forEach((element) => {
    attrNames.forEach((attribute) => {
      const value = element.getAttribute(attribute);
      if (!value || element.hasAttribute(`data-cms-${attribute}`)) return;
      const key = `attr:${attrIndex++}:${attribute}`;
      element.dataset[`cms${attribute.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join('')}`] = key;
      cmsBindings.set(key, { type: 'attribute', element, attribute });
    });
  });
  cmsBindings.set('meta:pageTitle', { type: 'text', element: document.querySelector('title') });
  const description = document.querySelector('meta[name="description"]');
  if (description) cmsBindings.set('meta:description', { type: 'attribute', element: description, attribute: 'content' });
}

function applyStaticContent() {
  Object.entries(state.siteContent.text || {}).forEach(([key, value]) => {
    const binding = cmsBindings.get(key);
    if (!binding || !binding.element) return;
    if (binding.type === 'text') binding.element.textContent = value;
    else binding.element.setAttribute(binding.attribute, value);
  });
}

function renderContentEditor() {
  const currentText = Object.fromEntries([...cmsBindings].filter(([, binding]) => binding.element).map(([key, binding]) => [key, binding.type === 'text' ? binding.element.textContent : binding.element.getAttribute(binding.attribute)]));
  const copyField = (key, value) => `<label class="content-field"><span>${escapeHtml(String(value).trim().slice(0, 72) || key)}</span><textarea data-copy-key="${escapeHtml(key)}" rows="2">${escapeHtml(state.siteContent.text?.[key] ?? value)}</textarea></label>`;
  $('#staticContentFields').innerHTML = [...cmsBindings].filter(([key, binding]) => binding.element && currentText[key] != null).map(([key]) => copyField(key, currentText[key] || key)).join('');
  $('#heroContentFields').innerHTML = (state.siteContent.heroes || []).length ? (state.siteContent.heroes || []).map((slide, index) => `
    <fieldset class="content-card"><legend>الشريحة ${index + 1}</legend>
      ${['eyebrow', 'title', 'desc', 'cta', 'href'].map((field) => `<label>${({ eyebrow: 'العنوان الصغير', title: 'العنوان الرئيسي', desc: 'الوصف', cta: 'نص الزر', href: 'رابط الزر' })[field]}<input data-hero="${index}" data-field="${field}" value="${escapeHtml(slide[field] || '')}"></label>`).join('')}
      <button type="button" class="icon-btn danger" data-hero-delete="${index}">حذف الشريحة</button>
    </fieldset>`).join('') : '<p class="muted">لا توجد شرائح. أضف شريحة من زر الإضافة.</p>';
  $('#categoryContentFields').innerHTML =
    `<label>اسم فلتر عرض الكل<input data-category-label="all" value="${escapeHtml(state.siteContent.categoryLabels?.all || 'الكل')}"></label>` +
    `<label>نص استكشاف القسم<input data-ui-message="categoryExplore" value="${escapeHtml(state.siteContent.messages?.categoryExplore || UI_MESSAGES.categoryExplore)}"></label>` +
    (state.siteContent.categories || []).map((category, index) => `
      <fieldset class="content-card">
        <legend>${escapeHtml(category.title || `القسم ${index + 1}`)}</legend>
        <label>الاسم<input data-category="${index}" data-field="title" value="${escapeHtml(category.title)}"></label>
        <label>الوصف<input data-category="${index}" data-field="sub" value="${escapeHtml(category.sub)}"></label>
        <label>الرمز<input data-category="${index}" data-field="icon" value="${escapeHtml(category.icon)}"></label>
        <button type="button" class="icon-btn danger category-delete-btn" data-category-delete="${escapeHtml(category.id)}">حذف القسم</button>
      </fieldset>`).join('');
  $('#messageFields').innerHTML = Object.entries(UI_MESSAGES).filter(([key]) => key !== 'categoryExplore').map(([key, fallback]) => `<label>${escapeHtml(UI_MESSAGE_LABELS[key] || key)}<input data-ui-message="${key}" value="${escapeHtml(state.siteContent.messages?.[key] || '')}"></label>`).join('');
  $('#messageFields').insertAdjacentHTML('afterbegin', `<label>رمز العملة<input data-currency-label value="${escapeHtml(state.siteContent.currencyLabel || 'EGP')}"></label>`);
}

function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 2600);
}

function saveLocal() {
  localStorage.removeItem('velor_luxury_products');
  localStorage.setItem('velor_luxury_orders', JSON.stringify(state.orders));
  localStorage.setItem('velor_luxury_cart', JSON.stringify(state.cart));
  localStorage.setItem('velor_luxury_wish', JSON.stringify(state.wishlist));
  localStorage.setItem('velor_luxury_wa', state.whatsapp);
}

/* HERO SLIDER */
function renderHeroSlide() {
  const slides = state.siteContent.heroes || [];
  const hero = $('#home');
  if (!slides.length) {
    hero?.classList.add('hidden');
    return;
  }
  hero?.classList.remove('hidden');
  state.heroIndex = Math.min(state.heroIndex, slides.length - 1);
  const slide = slides[state.heroIndex];
  $('#heroEyebrow').textContent = slide.eyebrow || '';
  $('#heroMainTitle').textContent = slide.title || '';
  $('#heroDesc').textContent = slide.desc || '';
  const btn = $('#heroBtn');
  btn.innerHTML = `${escapeHtml(slide.cta || '')} <span>←</span>`;
  btn.href = /^#[\w-]+$/.test(slide.href || '') || /^https?:\/\//i.test(slide.href || '') ? slide.href : '#featured';
  $('#heroDots').innerHTML = slides.map((_, idx) => `<button type="button" class="hero-dot ${idx === state.heroIndex ? 'active' : ''}" data-hero-dot="${idx}"></button>`).join('');
  $('#heroPrev').classList.toggle('hidden', slides.length < 2);
  $('#heroNext').classList.toggle('hidden', slides.length < 2);
}

/* CATEGORY STRIP & FILTER PILLS */
function renderProductCategoryOptions(selectedValue = '') {
  const select = $('#productCategory');
  if (!select) return;
  const categories = state.siteContent.categories || [];
  select.innerHTML = categories.length
    ? categories.map((category) => `<option value="${escapeHtml(category.id)}">${escapeHtml(category.title)}</option>`).join('')
    : '<option value="">أضف قسمًا أولاً من إدارة الأقسام</option>';
  select.disabled = categories.length === 0;
  if (selectedValue && categories.some((category) => category.id === selectedValue)) {
    select.value = selectedValue;
  }
}

function renderCategories() {
  const categories = state.siteContent.categories || [];
  const categoryLabels = Object.fromEntries(categories.map((c) => [c.id, c.title]));
  $('#categoryStrip').innerHTML = categories.map((c) => `
    <div class="cat-card ${state.filter === c.id ? 'active' : ''}" data-cat-pick="${c.id}">
      <div class="cat-thumb">${c.icon}</div>
      <div class="cat-info">
        <h3>${escapeHtml(c.title)}</h3>
        <p>${escapeHtml(c.sub)}</p>
        <span class="cat-explore">${escapeHtml(uiText('categoryExplore'))} <span>←</span></span>
      </div>
    </div>
  `).join('');

  document.querySelector('.categories-wrap')?.classList.toggle('hidden', categories.length === 0);
  $('#filters').innerHTML = categories.length ? `<button type="button" class="filter-btn ${state.filter === 'all' ? 'active' : ''}" data-filter="all">الكل</button>` + categories.map(({id,title}) => `<button type="button" class="filter-btn ${state.filter === id ? 'active' : ''}" data-filter="${escapeHtml(id)}">${escapeHtml(title)}</button>`).join('') : '';
  if (!categories.some((c) => c.id === state.filter)) state.filter = 'all';
}

// Show a branded fallback when a stored image URL cannot be loaded.
document.addEventListener('error',(event)=>{
  const image=event.target;
  if(!(image instanceof HTMLImageElement)||!image.closest('.product-visual-stage')) return;
  image.closest('.product-visual-stage').innerHTML='<div class="product-bottle-mock"><span>✨</span><small>VELOR</small></div>';
},true);

/* PRODUCT CARD TEMPLATE (MATCHING REFERENCE MOCKUP) */
function productCard(p) {
  const liked = state.wishlist.includes(p.id);
  const disc = Number(p.discount || 0);
  const finalPrice = disc > 0 ? Math.round(p.price * (1 - disc / 100)) : Number(p.price);
  const reviews = p.ratingCount || 84;

  return `
    <article class="product-card">
      ${disc > 0 ? `<span class="discount-pill">-${disc}%</span>` : ''}
      <button type="button" class="wish-btn ${liked ? 'liked' : ''}" data-wish="${escapeHtml(p.id)}" title="${escapeHtml(uiText('wishlistTitle'))}">${liked ? '♥' : '♡'}</button>
      <div>
        <div class="product-visual-stage">
          ${p.image
            ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy">`
            : `<div class="product-bottle-mock"><span>${escapeHtml(p.emoji || '✨')}</span><small>VELOR</small></div>`}
        </div>
        <h3>${escapeHtml(p.name)}</h3>
        <p class="product-sub">${escapeHtml(p.description || state.siteContent.categoryLabels?.[p.category] || (state.siteContent.categories || []).find((c) => c.id === p.category)?.title || 'VELOR')}</p>
      </div>
      <div>
        <div class="price-row">
          <span class="price-now">${money(finalPrice)}</span>
          ${disc > 0 ? `<span class="price-old">${money(p.price)}</span>` : ''}
        </div>
        <div class="rating-row">
          <span class="stars">★★★★★</span>
          <span class="rating-count">(${reviews})</span>
        </div>
        <button type="button" class="btn-add-gold" data-add="${escapeHtml(p.id)}">${escapeHtml(uiText('addToCart'))}</button>
      </div>
    </article>
  `;
}

function renderStore() {
  const q = state.search.trim().toLowerCase();
  const matches = (p) => !q || p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q);

  const mainItems = state.products.filter((p) => (state.filter === 'all' || p.category === state.filter) && matches(p));

  $('#menuProducts').innerHTML = mainItems.length
    ? mainItems.map(productCard).join('')
    : `<p class="muted">${state.products.length ? escapeHtml(uiText('noSearchResults')) : 'لا توجد منتجات حاليًا. أضف منتجاتك من لوحة التحكم.'}</p>`;

  $('#marketProductsGrid').innerHTML = '';
  $('#collections')?.classList.add('hidden');
  updateBadges();
}

function updateBadges() {
  const totalQty = state.cart.reduce((sum, i) => sum + i.qty, 0);
  $('#cartCount').textContent = totalQty;
  $('#wishCount').textContent = state.wishlist.length;
}

function addToCart(id) {
  const p = state.products.find((item) => item.id === id);
  if (!p) return;
  const disc = Number(p.discount || 0);
  const unitPrice = disc > 0 ? Math.round(p.price * (1 - disc / 100)) : Number(p.price);
  const existing = state.cart.find((item) => item.id === id);
  if (existing) existing.qty += 1;
  else state.cart.push({ id: p.id, name: p.name, price: unitPrice, qty: 1 });
  saveLocal();
  renderCart();
  updateBadges();
  toast(`${uiText('addedToCart')}: "${p.name}"`);
}

function toggleWish(id) {
  const idx = state.wishlist.indexOf(id);
  if (idx >= 0) {
    state.wishlist.splice(idx, 1);
    toast(uiText('removedFromWishlist'));
  } else {
    state.wishlist.push(id);
    toast(uiText('addedToWishlist'));
  }
  saveLocal();
  renderStore();
}

function renderCart() {
  const wrap = $('#cartItems');
  if (!state.cart.length) {
    wrap.innerHTML = `<p class="muted">${escapeHtml(uiText('emptyCart'))}</p>`;
    $('#cartTotal').textContent = '0 EGP';
    return;
  }
  wrap.innerHTML = state.cart.map((item) => `
    <div class="cart-item">
      <div>
        <b>${escapeHtml(item.name)}</b>
        <div class="muted">${money(item.price)} × ${item.qty}</div>
      </div>
      <div class="qty">
        <button type="button" data-qty="${escapeHtml(item.id)}:-1">-</button>
        <span>${item.qty}</span>
        <button type="button" data-qty="${escapeHtml(item.id)}:1">+</button>
      </div>
    </div>
  `).join('');
  const total = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
  $('#cartTotal').textContent = money(total);
}

/* ADMIN DASHBOARD */
function renderAdmin() {
  renderProductCategoryOptions($('#productCategory')?.value || '');
  const totalSales = state.orders.reduce((s, o) => s + Number(o.total || 0), 0);
  $('#statOrders').textContent = state.orders.length;
  $('#statSales').textContent = money(totalSales);
  $('#statProducts').textContent = state.products.length;
  $('#whatsappSetting').value = state.whatsapp;

  $('#adminProducts').innerHTML = state.products.map((p) => `
    <tr>
      <td>${escapeHtml(p.emoji || '✨')} <b>${escapeHtml(p.name)}</b></td>
      <td>${escapeHtml(state.siteContent.categoryLabels?.[p.category] || (state.siteContent.categories || []).find((c) => c.id === p.category)?.title || p.category)}</td>
      <td>${money(p.price)}</td>
      <td>${p.discount ? p.discount + '%' : '-'}</td>
      <td>
        <button type="button" class="icon-btn" data-edit="${escapeHtml(p.id)}">تعديل</button>
        <button type="button" class="icon-btn danger" data-del="${escapeHtml(p.id)}">حذف</button>
      </td>
    </tr>
  `).join('');

  const orderStatuses = { new: 'جديد', confirmed: 'تم التأكيد', shipped: 'تم الشحن', completed: 'مكتمل', cancelled: 'ملغي' };
  const orderTpl = (o) => {
    const created = o.createdAt?.toDate ? o.createdAt.toDate().toLocaleString('ar-EG') : 'وقت غير متاح';
    const status = orderStatuses[o.status] ? o.status : 'new';
    return `
      <article class="order-card">
        <div class="order-top">
          <div><b>${escapeHtml(o.customerName)}</b> • <span class="muted">${escapeHtml(o.customerPhone)}</span></div>
          <div><b>${money(o.total)}</b></div>
        </div>
        <div class="order-meta"><span>${escapeHtml(created)}</span><span class="order-status status-${status}">${orderStatuses[status]}</span></div>
        <div class="muted">العنوان: ${escapeHtml(o.customerAddress)}</div>
        <div class="muted">المنتجات: ${(o.items || []).map((i) => `${escapeHtml(i.name)} (${Number(i.qty) || 0})`).join(' + ')}</div>
        ${o.notes ? `<div class="muted">ملاحظات: ${escapeHtml(o.notes)}</div>` : ''}
        <label class="order-status-control">تحديث الحالة
          <select data-order-status="${escapeHtml(o.id)}">
            ${Object.entries(orderStatuses).map(([value, label]) => `<option value="${value}" ${status === value ? 'selected' : ''}>${label}</option>`).join('')}
          </select>
        </label>
      </article>
    `;
  };
  $('#recentOrders').innerHTML = state.orders.slice(0, 5).map(orderTpl).join('') || '<p class="muted">لا توجد طلبات بعد.</p>';
  $('#allOrders').innerHTML = state.orders.map(orderTpl).join('') || '<p class="muted">لا توجد طلبات بعد.</p>';
  if (state.isAdmin) renderContentEditor();
}

function checkRoute() {
  const isAdmin = location.hash === '#admin';
  $('#storeView').classList.toggle('hidden', isAdmin);
  $('#adminView').classList.toggle('hidden', !isAdmin);
  if (isAdmin) {
    if (!hasFirebase) {
      $('#adminLogin').classList.remove('hidden');
      $('#dashboard').classList.add('hidden');
      $('#loginError').textContent = uiText('adminSetupMissing');
    }
    renderAdmin();
  }
}

/* EVENTS */
document.addEventListener('click', (e) => {
  const addBtn = e.target.closest('[data-add]');
  if (addBtn) return addToCart(addBtn.dataset.add);

  const wishBtn = e.target.closest('[data-wish]');
  if (wishBtn) return toggleWish(wishBtn.dataset.wish);

  const catPick = e.target.closest('[data-cat-pick]');
  if (catPick) {
    state.filter = catPick.dataset.catPick;
    renderCategories();
    renderStore();
    document.getElementById('featured')?.scrollIntoView({ behavior: 'smooth' });
    return;
  }

  const filterBtn = e.target.closest('[data-filter]');
  if (filterBtn) {
    state.filter = filterBtn.dataset.filter;
    renderCategories();
    renderStore();
    return;
  }

  const qtyBtn = e.target.closest('[data-qty]');
  if (qtyBtn) {
    const [id, deltaStr] = qtyBtn.dataset.qty.split(':');
    const delta = Number(deltaStr);
    const item = state.cart.find((x) => x.id === id);
    if (item) {
      item.qty += delta;
      if (item.qty <= 0) state.cart = state.cart.filter((x) => x.id !== id);
      saveLocal();
      renderCart();
      updateBadges();
    }
    return;
  }

  const dot = e.target.closest('[data-hero-dot]');
  if (dot) {
    state.heroIndex = Number(dot.dataset.heroDot);
    renderHeroSlide();
    return;
  }

  const contentSubtab = e.target.closest('.content-subtab');
  if (contentSubtab) {
    document.querySelectorAll('.content-subtab').forEach((button) => button.classList.toggle('active', button === contentSubtab));
    document.querySelectorAll('[data-content-panel]').forEach((panel) => {
      panel.classList.toggle('hidden', panel.dataset.contentPanel !== contentSubtab.dataset.contentSection);
    });
    return;
  }

  const sideTab = e.target.closest('.side-tab');
  if (sideTab) {
    document.querySelectorAll('.side-tab').forEach((b) => b.classList.remove('active'));
    sideTab.classList.add('active');
    document.querySelectorAll('.admin-tab').forEach((t) => t.classList.add('hidden'));
    $(`#tab-${sideTab.dataset.tab}`)?.classList.remove('hidden');
    const subnav = $('#contentSubnav');
    if (subnav) subnav.classList.toggle('visible', sideTab.dataset.tab === 'content');
    return;
  }

  const editBtn = e.target.closest('[data-edit]');
  if (editBtn) {
    const p = state.products.find((x) => x.id === editBtn.dataset.edit);
    if (!p) return;
    $('#modalTitle').textContent = 'تعديل المنتج';
    $('#productId').value = p.id;
    $('#productName').value = p.name;
    $('#productPrice').value = p.price;
    $('#productDiscount').value = p.discount || '';
    renderProductCategoryOptions(p.category);
    $('#productCategory').value = p.category;
    $('#productEmoji').value = p.emoji || '';
    $('#productImage').value = p.image || '';
    $('#productDescription').value = p.description || '';
    $('#productModal').classList.remove('hidden');
    return;
  }

  const delBtn = e.target.closest('[data-del]');
  if (delBtn) {
    if (!db || !state.isAdmin) return toast('سجّل الدخول بحساب أدمن لحذف المنتج.');
    deleteDoc(doc(db, 'products', delBtn.dataset.del)).then(() => {
      state.products = state.products.filter((x) => x.id !== delBtn.dataset.del);
      saveLocal();
      renderStore();
      renderAdmin();
      toast(uiText('productDeleted'));
    }).catch(() => toast(uiText('productDeleteFailed')));
  }
});

document.addEventListener('change', async (e) => {
  const statusSelect = e.target.closest('[data-order-status]');
  if (!statusSelect) return;
  if (!db || !state.isAdmin) return toast(uiText('adminRequired'));
  const orderId = statusSelect.dataset.orderStatus;
  const allowed = ['new', 'confirmed', 'shipped', 'completed', 'cancelled'];
  if (!allowed.includes(statusSelect.value)) return;
  statusSelect.disabled = true;
  try {
    await updateDoc(doc(db, 'orders', orderId), { status: statusSelect.value });
    toast('تم تحديث حالة الطلب');
  } catch (error) {
    toast('تعذر تحديث حالة الطلب');
  } finally {
    statusSelect.disabled = false;
  }
});

$('#heroPrev')?.addEventListener('click', () => {
  const slides = state.siteContent.heroes || [];
  if (slides.length < 2) return;
  state.heroIndex = (state.heroIndex - 1 + slides.length) % slides.length;
  renderHeroSlide();
});
$('#heroNext')?.addEventListener('click', () => {
  const slides = state.siteContent.heroes || [];
  if (slides.length < 2) return;
  state.heroIndex = (state.heroIndex + 1) % slides.length;
  renderHeroSlide();
});

$('#searchInput')?.addEventListener('input', (e) => {
  state.search = e.target.value;
  renderStore();
});

$('#menuToggle')?.addEventListener('click', () => {
  $('#mainNav').classList.toggle('open');
});

$('#cartOpen')?.addEventListener('click', () => {
  $('#cartDrawer').classList.add('open');
  $('#cartBackdrop').classList.add('open');
  renderCart();
});
const closeCart = () => {
  $('#cartDrawer').classList.remove('open');
  $('#cartBackdrop').classList.remove('open');
};
$('#cartClose')?.addEventListener('click', closeCart);
$('#cartBackdrop')?.addEventListener('click', closeCart);

$('#checkoutForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.cart.length) return toast(uiText('emptyCheckout'));
  if (!/^\d{6,20}$/.test(state.whatsapp || '')) return toast(uiText('whatsappMissing'));
  const total = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
  const order = {
    customerName: $('#customerName').value.trim(),
    customerPhone: $('#customerPhone').value.trim(),
    customerAddress: $('#customerAddress').value.trim(),
    notes: $('#orderNotes').value.trim(),
    items: [...state.cart],
    total,
    status: 'new',
    createdAt: serverTimestamp()
  };
  const whatsappTab = window.open('about:blank', '_blank');
  try {
    if (!db) throw new Error('Firebase is not configured');
    await addDoc(collection(db, 'orders'), order);
  } catch (error) {
    whatsappTab?.close();
    return toast(uiText('orderFailed'));
  }
  state.cart = [];
  saveLocal();
  renderCart();
  updateBadges();
  closeCart();

  const lines = order.items.map((i) => `• ${i.name} × ${i.qty} = ${money(i.price * i.qty)}`).join('\n');
  const msg = `مرحباً VELOR ✨\nطلب جديد:\n${lines}\n\nالإجمالي: ${money(total)}\nالاسم: ${order.customerName}\nالموبايل: ${order.customerPhone}\nالعنوان: ${order.customerAddress}`;
  if (whatsappTab) whatsappTab.location.href = `https://wa.me/${state.whatsapp}?text=${encodeURIComponent(msg)}`;
  toast(uiText('orderComplete'));
});

$('#newsletterForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    if (!db) throw new Error('Firebase is not configured');
    await addDoc(collection(db, 'subscribers'), { email: $('#newsletterEmail').value.trim(), createdAt: serverTimestamp() });
  } catch (error) {
    return toast(uiText('newsletterFailed'));
  }
  $('#newsletterEmail').value = '';
  toast(uiText('newsletterComplete'));
});

$('#addProductBtn')?.addEventListener('click', () => {
  $('#modalTitle').textContent = 'إضافة منتج جديد';
  $('#productForm').reset();
  renderProductCategoryOptions();
  $('#productId').value = '';
  $('#productModal').classList.remove('hidden');
});
$('#modalClose')?.addEventListener('click', () => $('#productModal').classList.add('hidden'));

$('#productForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.siteContent.categories?.length) return toast('أضف قسمًا أولاً من محتوى الموقع قبل إضافة المنتجات.');
  const id = $('#productId').value || 'v_' + Date.now();
  const item = {
    id,
    name: $('#productName').value.trim(),
    price: Number($('#productPrice').value),
    discount: Number($('#productDiscount').value || 0),
    category: $('#productCategory').value,
    emoji: $('#productEmoji').value.trim() || '✨',
    image: $('#productImage').value.trim(),
    description: $('#productDescription').value.trim(),
    ratingCount: 50,
    published: true
  };
  try {
    if (!db || !state.isAdmin) throw new Error('Admin access required');
    await setDoc(doc(db, 'products', id), item, { merge: true });
  } catch (error) {
    return toast(uiText('productFailed'));
  }
  const idx = state.products.findIndex((p) => p.id === id);
  if (idx >= 0) state.products[idx] = { ...state.products[idx], ...item };
  else state.products.unshift(item);
  saveLocal();
  renderStore();
  renderAdmin();
  $('#productModal').classList.add('hidden');
  toast(uiText('productSaved'));
});

$('#saveSettings')?.addEventListener('click', async () => {
  const nextWhatsApp = $('#whatsappSetting').value.trim();
  if (!/^\d{6,20}$/.test(nextWhatsApp)) return toast('أدخل رقم واتساب صحيحًا بكود الدولة وبدون + أو مسافات.');
  state.whatsapp = nextWhatsApp;
  try {
    if (!db || !state.isAdmin) throw new Error('Admin access required');
    await setDoc(doc(db, 'settings', 'storeSettings'), { whatsapp: state.whatsapp });
  } catch (error) {
    return toast(uiText('settingsFailed'));
  }
  saveLocal();
  toast(uiText('settingsSaved'));
});

$('#addHeroSlideBtn')?.addEventListener('click', () => {
  if (!db || !state.isAdmin) return toast(uiText('adminRequired'));
  if ((state.siteContent.heroes || []).length >= 8) return toast('الحد الأقصى 8 شرائح.');
  state.siteContent.heroes = [...(state.siteContent.heroes || []), {
    eyebrow: '', title: '', desc: '', cta: '', href: '#featured'
  }];
  renderContentEditor();
  toast('أُضيفت شريحة جديدة. اضغط حفظ ونشر المحتوى.');
});

document.addEventListener('click', (event) => {
  const removeSlide = event.target.closest('[data-hero-delete]');
  if (!removeSlide) return;
  if (!db || !state.isAdmin) return toast(uiText('adminRequired'));
  const index = Number(removeSlide.dataset.heroDelete);
  state.siteContent.heroes = (state.siteContent.heroes || []).filter((_, i) => i !== index);
  state.heroIndex = 0;
  renderContentEditor();
  renderHeroSlide();
  toast('تم حذف الشريحة من المسودة. اضغط حفظ ونشر المحتوى.');
});

$('#repairCatalogBtn')?.addEventListener('click', async () => {
  if (!db || !state.isAdmin) return toast(uiText('adminRequired'));
  const button = $('#repairCatalogBtn');
  const output = $('#catalogAuditResult');
  if (!confirm('سيتم الاحتفاظ بنسخة واحدة من سجلات VELOR HAIR SERUM المتطابقة، وربطها بقسم «العناية بالشعر»، وحذف النسخ المكررة فقط. لن يتم حذف الطلبات أو إعدادات المتجر. هل تريد المتابعة؟')) return;
  button.disabled = true;
  output.hidden = false;
  output.textContent = 'جارٍ إصلاح كتالوج المنتجات...';
  try {
    const [productsSnapshot, contentSnapshot] = await Promise.all([
      getDocs(collection(db, 'products')), getDoc(doc(db, 'settings', 'siteContent'))
    ]);
    const products = productsSnapshot.docs.map((item) => ({...item.data(), id:item.id, _ref:item.ref}));
    const normalizeProductName = (value) => String(value || '')
      .normalize('NFKD')
      .replace(/[\\u0300-\\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const target = products.filter((p) => {
      const possibleNames = [p.name, p.title, p.productName, p.product_name];
      return possibleNames.some((value) => normalizeProductName(value).includes('velorhairserum'));
    });
    if (!target.length) {
      const availableNames = products.slice(0, 12).map((p) => String(p.name ?? p.title ?? p.productName ?? '(بدون اسم)')).join(' | ');
      throw new Error('لم يتم العثور على اسم مطابق. أسماء المنتجات التي قرأها Firebase: ' + (availableNames || '(لا توجد مستندات)') + '. لم يتم تغيير أي بيانات.');
    }
    const signature = (p) => JSON.stringify([
      String(p.name || '').trim().toLowerCase(), Number(p.price || 0), Number(p.discount || 0),
      String(p.description || '').trim(), String(p.image || '').trim(), String(p.emoji || '')
    ]);
    const groups = new Map();
    target.forEach((p) => { const k=signature(p); if(!groups.has(k)) groups.set(k,[]); groups.get(k).push(p); });
    if (groups.size !== 1) throw new Error('السجلات ليست متطابقة تمامًا؛ أوقفت الإصلاح لحماية بيانات المنتجات. عدد المجموعات: '+groups.size);
    const group = [...groups.values()][0].sort((a,b)=>a.id.localeCompare(b.id));
    const keeper=group[0], duplicates=group.slice(1);
    const saved=contentSnapshot.exists()?contentSnapshot.data():{};
    const category={id:'custom_hair_care',title:'العناية بالشعر',sub:'منتجات العناية وتصفيف الشعر',icon:'✨'};
    const categories=[...(Array.isArray(saved.categories)?saved.categories.filter(c=>c.id!==category.id):[]),category];
    const labels={...(saved.categoryLabels||{}),[category.id]:category.title};
    await setDoc(doc(db,'settings','siteContent'),{
      text:saved.text||{},heroes:saved.heroes||[],categories,categoryLabels:labels,
      messages:saved.messages||{},currencyLabel:saved.currencyLabel||'EGP',updatedAt:serverTimestamp()
    });
    await Promise.all(group.map(p=>updateDoc(p._ref,{category:category.id})));
    for(let i=0;i<duplicates.length;i+=20) await Promise.all(duplicates.slice(i,i+20).map(p=>deleteDoc(p._ref)));
    state.siteContent={text:saved.text||{},heroes:saved.heroes||[],categories,categoryLabels:labels,messages:saved.messages||{},currencyLabel:saved.currencyLabel||'EGP'};
    state.products=state.products.filter(p=>!duplicates.some(d=>d.id===p.id)).map(p=>p.id===keeper.id?{...p,category:category.id}:p);
    state.filter='all';
    renderContentEditor(); renderCategories(); renderProductCategoryOptions(); renderStore(); renderAdmin();
    output.textContent=[
      'اكتمل إصلاح الكتالوج.',
      'المنتج المحتفظ به: '+(keeper.name||'VELOR HAIR SERUM'),
      'معرّف المنتج: '+keeper.id,
      'النسخ المكررة المحذوفة: '+duplicates.length,
      'القسم المنشأ: العناية بالشعر ('+category.id+')',
      'رابط الصورة محفوظ: '+(keeper.image?'نعم':'لا يوجد'),
      'إذا لم تظهر الصورة، سنحتاج رابطًا مباشرًا صالحًا للصورة.'
    ].join('\n');
    toast('تم إصلاح تكرار المنتج وإضافة قسم العناية بالشعر.');
  } catch(error) {
    console.error('Catalog repair failed:',error);
    output.textContent='تعذر إكمال الإصلاح.\n'+(error?.code||'')+'\n'+(error?.message||String(error));
    toast('تعذر إكمال إصلاح الكتالوج.');
  } finally { button.disabled=false; }
});

$('#catalogAuditBtn')?.addEventListener('click', async () => {
  if (!db || !state.isAdmin) return toast(uiText('adminRequired'));
  const button = $('#catalogAuditBtn');
  const output = $('#catalogAuditResult');
  button.disabled = true;
  output.hidden = false;
  output.textContent = 'جارٍ فحص بيانات Firebase...';
  try {
    const [productsSnapshot, contentSnapshot] = await Promise.all([
      getDocs(collection(db, 'products')),
      getDoc(doc(db, 'settings', 'siteContent'))
    ]);
    const products = productsSnapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
    const content = contentSnapshot.exists() ? contentSnapshot.data() : {};
    const categories = Array.isArray(content.categories) ? content.categories : [];
    const keyFor = (p) => JSON.stringify([
      String(p.name || '').trim().toLowerCase(),
      String(p.category || '').trim(),
      Number(p.price || 0),
      Number(p.discount || 0),
      String(p.description || '').trim(),
      String(p.image || '').trim()
    ]);
    const groups = new Map();
    products.forEach((p) => {
      const key = keyFor(p);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(p);
    });
    const duplicates = [...groups.values()].filter((group) => group.length > 1);
    const missingImages = products.filter((p) => !String(p.image || '').trim());
    const categoryIds = new Set(categories.map((c) => c.id));
    const unknownCategoryProducts = products.filter((p) => p.category && !categoryIds.has(p.category));
    const lines = [
      'تقرير فحص VELOR (قراءة فقط)',
      '--------------------------',
      'إجمالي مستندات المنتجات: ' + products.length,
      'المنتجات المنشورة: ' + products.filter((p) => p.published === true).length,
      'المنتجات بدون صورة: ' + missingImages.length,
      'الأقسام المحفوظة: ' + categories.length,
      'منتجات تشير إلى قسم غير موجود: ' + unknownCategoryProducts.length,
      'مجموعات المنتجات المتطابقة تمامًا: ' + duplicates.length,
      '',
      'الأقسام الحالية:',
      ...(categories.length ? categories.map((c) => '- ' + (c.title || '(بدون اسم)') + ' [' + c.id + ']') : ['(لا توجد أقسام محفوظة في settings/siteContent)']),
      '',
      'مجموعات التكرار:',
      ...(duplicates.length ? duplicates.map((g, i) => (i + 1) + '. ' + g[0].name + ' | ' + g.length + ' نسخ | IDs: ' + g.map((p) => p.id).join(', ')) : ['لا توجد سجلات متطابقة تمامًا']),
      '',
      'المنتجات التي ينقصها رابط صورة:',
      ...(missingImages.length ? missingImages.map((p) => '- ' + p.name + ' [' + p.id + ']') : ['لا يوجد']),
      '',
      'المنتجات المرتبطة بأقسام غير موجودة:',
      ...(unknownCategoryProducts.length ? unknownCategoryProducts.map((p) => '- ' + p.name + ' | category=' + p.category + ' | ID=' + p.id) : ['لا يوجد'])
    ];
    output.textContent = lines.join('\n');
  } catch (error) {
    console.error('Catalog audit failed:', error);
    output.textContent = 'تعذر فحص Firebase.\n' + (error?.code || '') + '\n' + (error?.message || String(error));
  } finally {
    button.disabled = false;
  }
});

$('#clearCatalogBtn')?.addEventListener('click', async () => {
  if (!db || !state.isAdmin) return toast(uiText('adminRequired'));
  const firstConfirm = confirm('تحذير: سيتم حذف جميع مستندات المنتجات من مجموعة products، بما فيها المنتجات غير المنشورة، وحذف كل الأقسام من إعدادات الموقع. لا يمكن التراجع عن ذلك. هل تريد المتابعة؟');
  if (!firstConfirm) return;
  const secondConfirm = confirm('تأكيد أخير: هل أنت متأكد من حذف كل المنتجات وكل الأقسام نهائيًا من Firebase؟');
  if (!secondConfirm) return;
  const button = $('#clearCatalogBtn');
  button.disabled = true;
  try {
    const productsSnapshot = await getDocs(collection(db, 'products'));
    const productDocs = productsSnapshot.docs;
    // Use smaller batches to avoid overwhelming the client/network.
    for (let i = 0; i < productDocs.length; i += 50) {
      await Promise.all(productDocs.slice(i, i + 50).map((item) => deleteDoc(item.ref)));
    }

    // Write the complete content document required by Firestore validContent().
    const contentRef = doc(db, 'settings', 'siteContent');
    const contentSnapshot = await getDoc(contentRef);
    const savedContent = contentSnapshot.exists() ? contentSnapshot.data() : {};
    await setDoc(contentRef, {
      text: savedContent.text || {},
      heroes: savedContent.heroes || [],
      categories: [],
      categoryLabels: {},
      messages: savedContent.messages || {},
      currencyLabel: savedContent.currencyLabel || 'EGP',
      updatedAt: serverTimestamp()
    });
    state.products = [];
    state.siteContent.categories = [];
    state.siteContent.categoryLabels = {};
    state.filter = 'all';
    renderContentEditor();
    renderCategories();
    renderProductCategoryOptions();
    renderStore();
    renderAdmin();
    toast('تم حذف جميع المنتجات والأقسام من Firebase بنجاح.');
  } catch (error) {
    console.error('Catalog reset failed:', error);
    const reason = error?.code ? ` (${error.code})` : '';
    toast(`فشل الحذف${reason}: ${error?.message || 'راجع صلاحيات Firebase واتصال الإنترنت.'}`);
  } finally {
    button.disabled = false;
  }
});

$('#addCategoryBtn')?.addEventListener('click', () => {
  if (!db || !state.isAdmin) return toast(uiText('adminRequired'));
  const title = $('#newCategoryName').value.trim();
  const sub = $('#newCategorySub').value.trim();
  const icon = $('#newCategoryIcon').value.trim() || '✨';
  if (!title) return toast('اكتب اسم القسم أولاً.');
  const categories = state.siteContent.categories || [];
  if (categories.some((category) => category.title.trim().toLowerCase() === title.toLowerCase())) {
    return toast('هذا القسم موجود بالفعل.');
  }
  const base = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 35);
  const id = base ? `custom_${base}` : `section_${Date.now()}`;
  if (categories.some((category) => category.id === id)) return toast('يوجد قسم بمعرّف مشابه؛ جرّب اسمًا آخر.');
  state.siteContent.categories = [...categories, { id, title, sub, icon }];
  state.siteContent.categoryLabels = { ...(state.siteContent.categoryLabels || {}), [id]: title };
  $('#newCategoryName').value = '';
  $('#newCategorySub').value = '';
  $('#newCategoryIcon').value = '✨';
  renderContentEditor();
  renderProductCategoryOptions();
  toast('تمت إضافة القسم. اضغط «حفظ ونشر المحتوى» لنشره على المتجر.');
});

document.addEventListener('click', (event) => {
  const deleteButton = event.target.closest('[data-category-delete]');
  if (!deleteButton) return;
  if (!db || !state.isAdmin) return toast(uiText('adminRequired'));
  const id = deleteButton.dataset.categoryDelete;
  const category = (state.siteContent.categories || []).find((item) => item.id === id);
  if (!category) return;
  if (state.products.some((product) => product.category === id)) {
    return toast('لا يمكن حذف القسم لأنه يحتوي على منتجات. انقل المنتجات إلى قسم آخر أولاً.');
  }
  if (!confirm(`هل تريد حذف قسم «${category.title}»؟`)) return;
  state.siteContent.categories = (state.siteContent.categories || []).filter((item) => item.id !== id);
  const labels = { ...(state.siteContent.categoryLabels || {}) };
  delete labels[id];
  state.siteContent.categoryLabels = labels;
  if (state.filter === id) state.filter = 'all';
  renderContentEditor();
  renderCategories();
  renderStore();
  renderProductCategoryOptions();
  toast('تم حذف القسم من المسودة. اضغط «حفظ ونشر المحتوى» لتأكيد الحذف.');
});

$('#saveContent')?.addEventListener('click', async () => {
    if (!db || !state.isAdmin) return toast(uiText('adminRequired'));
  const text = Object.fromEntries([...$('#staticContentFields').querySelectorAll('[data-copy-key]')].map((input) => [input.dataset.copyKey, input.value]));
  const heroes = (state.siteContent.heroes || []).map((slide, index) => ({
    ...slide,
    ...Object.fromEntries([...$(`#heroContentFields`).querySelectorAll(`[data-hero="${index}"]`)].map((input) => [input.dataset.field, input.value]))
  }));
  const categories = (state.siteContent.categories || []).map((category, index) => ({
    ...category,
    ...Object.fromEntries([...$('#categoryContentFields').querySelectorAll(`[data-category="${index}"]`)].map((input) => [input.dataset.field, input.value]))
  }));
  const categoryLabels = {
    ...(state.siteContent.categoryLabels || {}),
    ...Object.fromEntries([...$('#categoryContentFields').querySelectorAll('[data-category-label]')].map((input) => [input.dataset.categoryLabel, input.value])),
    ...Object.fromEntries(categories.map((category) => [category.id, category.title]))
  };
  const messages = Object.fromEntries([...document.querySelectorAll('[data-ui-message]')].map((input) => [input.dataset.uiMessage, input.value]));
  const currencyLabel = $('#messageFields [data-currency-label]').value.trim() || 'EGP';
  const content = { text, heroes, categories, categoryLabels, messages, currencyLabel };
  try {
    await setDoc(doc(db, 'settings', 'siteContent'), { ...content, updatedAt: serverTimestamp() });
    state.siteContent = content;
    applyStaticContent();
    renderHeroSlide();
    renderCategories();
    renderProductCategoryOptions();
    renderAdmin();
    toast(uiText('contentSaved'));
  } catch (error) {
    toast(uiText('contentFailed'));
  }
});

if (hasFirebase && auth) {
  onSnapshot(query(collection(db, 'products'), where('published', '==', true)), (snapshot) => {
    state.products = snapshot.docs.map((item) => ({ ...item.data(), id: item.id })).filter((product) => product.published !== false);
    saveLocal();
    renderStore();
    renderAdmin();
  }, () => toast(uiText('productsFailed')));

  onSnapshot(doc(db, 'settings', 'storeSettings'), (snapshot) => {
    if (!snapshot.exists()) return;
    state.whatsapp = snapshot.data().whatsapp || defaultWhatsAppNumber;
    saveLocal();
    if ($('#whatsappSetting')) $('#whatsappSetting').value = state.whatsapp;
  });

  onSnapshot(doc(db, 'settings', 'siteContent'), (snapshot) => {
    if (!snapshot.exists()) return;
    const saved = snapshot.data();
    state.siteContent = {
      text: saved.text || {}, heroes: saved.heroes || [],
      categories: saved.categories || [], categoryLabels: saved.categoryLabels || {},
      messages: saved.messages || {}, currencyLabel: saved.currencyLabel || 'EGP'
    };
    applyStaticContent();
    renderHeroSlide();
    renderCategories();
    renderProductCategoryOptions();
    if (state.isAdmin) renderContentEditor();
  });

  onAuthStateChanged(auth, async (user) => {
    state.isAdmin = false;
    $('#adminLogin').classList.remove('hidden');
    $('#dashboard').classList.add('hidden');
    if (stopOrdersListener) stopOrdersListener();
    if (user) {
      try {
        const [token, adminDoc] = await Promise.all([getIdTokenResult(user, true), getDoc(doc(db, 'admins', user.uid))]);
        state.isAdmin = token.claims.admin === true || (adminDoc.exists() && adminDoc.data()?.active === true);
      } catch (error) {
        state.isAdmin = false;
      }
    }
    $('#adminLogin').classList.toggle('hidden', state.isAdmin);
    $('#dashboard').classList.toggle('hidden', !state.isAdmin);
    if (user && !state.isAdmin) {
      $('#loginError').textContent = uiText('notAnAdmin');
      await signOut(auth);
      return;
    }
    if (state.isAdmin) {
      stopOrdersListener = onSnapshot(query(collection(db, 'orders'), orderBy('createdAt', 'desc')), (snapshot) => {
        state.orders = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
        renderAdmin();
      }, () => toast(uiText('ordersFailed')));
      renderAdmin();
    }
  });
  $('#loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, $('#adminEmail').value, $('#adminPassword').value);
    } catch (err) {
      $('#loginError').textContent = uiText('loginFailed');
    }
  });
  $('#logoutBtn')?.addEventListener('click', () => signOut(auth));
}

window.addEventListener('hashchange', checkRoute);

// Init
renderHeroSlide();
renderCategories();
renderStore();
renderCart();
discoverCMSFields();
applyStaticContent();
checkRoute();
