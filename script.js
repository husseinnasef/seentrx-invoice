/*
  فاتورة سينتريكس — النسخة اللي بتتكتب من الخانة الجانبية.
  مفيش تعديل على الورقة نفسها: الورقة بتقرا من الحالة، والخانة هي اللي بتكتب فيها.
  المطابقة بين نص الخدمة والمميزات بتشتغل على الجهاز بكلمات مفتاحية، مش على سيرفر.
*/
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const STORE_KEY = 'seentrx-invoice-v2';

  /* ---------- كتالوج الخدمات: الاسم + كلمات المطابقة + المميزات ---------- */
  const SERVICES = {
    website: {
      title: 'تصميم وتطوير موقع',
      kind: 'site',
      kw: ['موقع', 'سايت', 'ويب', 'web', 'site', 'website', 'صفحه', 'لاندنج', 'landing', 'متجر', 'shop', 'store', 'اونلاين', 'انترنت'],
      feats: [
        'تصميم مخصص من الصفر، مش تمبلت جاهز',
        'نسختان كاملتان: عربي وإنجليزي',
        'متوافق مع الموبايل والتابلت',
        'سرعة تحميل عالية ومحسّنة',
        'تهيئة أساسية لمحركات البحث',
        'ربط الدومين والاستضافة لمدة سنة',
        'صفحة تواصل وزر واتساب مباشر',
        'تسليم الكود المصدري كامل',
        'تدريب على إدارة المحتوى',
        'نسخة احتياطية ودعم أول شهر',
      ],
    },
    ecommerce: {
      title: 'متجر إلكتروني',
      kind: 'site',
      kw: ['متجر', 'ايكوميرس', 'تجاره', 'بيع', 'منتجات', 'ecommerce', 'cart', 'دفع'],
      feats: [
        'متجر كامل بالمنتجات والأقسام',
        'سلة شراء ودفع إلكتروني',
        'ربط شركات الشحن',
        'إدارة المخزون والأسعار',
        'كوبونات وعروض خصم',
        'حسابات العملاء والطلبات',
        'ربط انستاباي وفوري',
        'لوحة تحكم بالعربي',
        'تدريب على إدارة المتجر',
        'دعم فني أول شهر',
      ],
    },
    landing: {
      title: 'لاندنج بيدج',
      kind: 'site',
      kw: ['لاندنج', 'landing', 'صفحه هبوط', 'صفحه واحده', 'حملة'],
      feats: [
        'صفحة واحدة مركزة على التحويل',
        'كتابة العنوان والنصوص الإعلانية',
        'نموذج تسجيل وربطه بالواتساب',
        'تحميل سريع جدًا',
        'تتبع الزوار والتحويلات',
        'نسختان للاختبار',
        'تصميم متوافق مع الإعلانات',
        'تسليم في أسبوع',
      ],
    },
    app: {
      title: 'تطبيق ويب',
      kind: 'site',
      kw: ['ابلكيشن', 'تطبيق', 'app', 'pwa', 'موبايل', 'برنامج'],
      feats: [
        'تطبيق ويب يشتغل على كل الأجهزة',
        'حسابات مستخدمين وتسجيل دخول',
        'لوحة تحكم كاملة',
        'إشعارات فورية',
        'ربط واجهات برمجية API',
        'تصميم متوافق مع أبل وأندرويد',
        'نشر وتهيئة على المتاجر',
        'تحديثات أول ثلاثة شهور',
      ],
    },
    logo: {
      title: 'لوجو وهوية بصرية',
      kind: 'brand',
      kw: ['لوجو', 'شعار', 'هويه', 'براند', 'logo', 'brand', 'identity'],
      feats: [
        'ثلاثة مقترحات للوجو تختار منهم',
        'نسخة أفقية ونسخة رأسية',
        'ألوان وخطوط محددة للهوية',
        'دليل استخدام مبسط',
        'ملفات مفتوحة جاهزة للطبع',
        'تطبيق على الكارت والورق الرسمي',
        'أيقونة حساب للسوشيال',
        'تعديلان مجانًا بعد التسليم',
      ],
    },
    social: {
      title: 'إدارة سوشيال ميديا',
      kind: 'social',
      kw: ['سوشيال', 'social', 'فيس', 'انستا', 'تيك توك', 'محتوي', 'بوستات', 'اداره صفحات'],
      feats: [
        'خطة محتوى شهرية',
        '١٢ تصميم بوست شهريًا',
        'كتابة الكابشن والهاشتاج',
        'ستوري أسبوعية',
        'جدول نشر منظم',
        'إدارة الردود والرسائل',
        'توحيد شكل الحساب',
        'تقرير أداء آخر الشهر',
        'تعديلات على التصميمات',
      ],
    },
    video: {
      title: 'مونتاج فيديو',
      kind: 'video',
      kw: ['مونتاج', 'فيديو', 'video', 'edit', 'ريلز', 'reels', 'محتوي مرئي'],
      feats: [
        'مونتاج كامل مع تصحيح ألوان',
        'موسيقى ومؤثرات صوتية',
        'سبتايتل عربي وإنجليزي',
        'نسختان للمراجعة',
        'مقاسات لكل منصة',
        'تصدير بجودة عالية',
        'أرشيف المشروع لمدة سنة',
        'تسليم سريع',
      ],
    },
    ads: {
      title: 'حملة إعلانية',
      kind: 'ads',
      kw: ['اعلان', 'اعلانات', 'حملة', 'ads', 'فيسبوك', 'جوجل', 'تسويق', 'ماركتنج'],
      feats: [
        'إعداد الحملة والاستهداف',
        'ثلاث نسخ إعلانية للاختبار',
        'كتابة النص الإعلاني',
        'إعداد البيكسل والتتبع',
        'متابعة أول أسبوعين',
        'تحسين الاستهداف',
        'تقرير بالنتائج والتكلفة',
        'اقتراح ميزانية مناسبة',
        'تعديلات خلال مدة الحملة',
      ],
    },
    seo: {
      title: 'تحسين محركات البحث',
      kind: 'seo',
      kw: ['سيو', 'seo', 'بحث', 'جوجل', 'ظهور', 'كلمات مفتاحيه'],
      feats: [
        'تحليل الكلمات المفتاحية',
        'تحسين الصفحات داخليًا',
        'كتابة وصف الميتا',
        'خريطة موقع محدثة',
        'ربط Search Console',
        'تحسين سرعة الموقع',
        'خطة محتوى للظهور',
        'تقرير شهري بالنتائج',
      ],
    },
    brand: {
      title: 'هوية كاملة',
      kind: 'brand',
      kw: ['هويه كامله', 'براند بوك', 'brand book', 'هويه متكامله'],
      feats: [
        'لوجو وهوية بصرية كاملة',
        'نظام ألوان وخطوط',
        'دليل هوية PDF',
        'تطبيقات مطبوعة',
        'كيت للسوشيال ميديا',
        'قوالب جاهزة',
        'ملفات تسليم منظمة',
        'تعديلان مجانًا',
      ],
    },
    photo: {
      title: 'تصوير',
      kind: 'photo',
      kw: ['تصوير', 'فوتو', 'photo', 'صور', 'كاميرا'],
      feats: [
        'تصوير منتجات أو مكان',
        'ريتوش وتعديل لوني',
        'خلفيات جاهزة',
        'تسليم بدقة عالية',
        'مقاسات للسوشيال',
        'حق استخدام تجاري',
      ],
    },
    voice: {
      title: 'تعليق صوتي',
      kind: 'voice',
      kw: ['صوت', 'فويس', 'voice', 'تعليق', 'تسجيل'],
      feats: [
        'كتابة السكريبت',
        'تسجيل بصوت احترافي',
        'مكس وماستر',
        'نسختان للمراجعة',
        'موسيقى خلفية',
        'تصدير لكل المنصات',
      ],
    },
    copy: {
      title: 'كتابة محتوى',
      kind: 'copy',
      kw: ['كتابه', 'محتوي', 'copy', 'نصوص', 'سكريبت'],
      feats: [
        'نصوص الموقع كاملة',
        'تحديد نبرة العلامة',
        'كتابة إعلانات',
        'سكريبت فيديو',
        'مراجعة لغوية',
        'نسختان للتعديل',
      ],
    },
    maintenance: {
      title: 'صيانة ومتابعة',
      kind: 'care',
      kw: ['صيانه', 'متابعه', 'دعم', 'maintenance', 'تحديثات'],
      feats: [
        'متابعة شهرية للموقع',
        'تحديثات أمان دورية',
        'نسخ احتياطي منتظم',
        'مراقبة السرعة والأعطال',
        'إصلاح الأعطال',
        'تقرير شهري',
        'دعم على الواتساب',
      ],
    },
    print: {
      title: 'مطبوعات',
      kind: 'print',
      kw: ['مطبوعات', 'كارت', 'فلاير', 'بروشور', 'print', 'بانر'],
      feats: [
        'كارت شخصي أو فلاير',
        'تصميم بروشور',
        'بانر إعلاني',
        'ملفات جاهزة للطبع',
        'مقاسات الطباعة الصحيحة',
        'نسختان للتعديل',
      ],
    },
    motion: {
      title: 'موشن جرافيك',
      kind: 'video',
      kw: ['موشن', 'motion', 'انفوجرافيك', 'جرافيك'],
      feats: [
        'موشن جرافيك كامل',
        'كتابة السكريبت',
        'ستوري بورد',
        'تعليق صوتي',
        'نسختان للمراجعة',
        'تصدير لكل منصة',
      ],
    },
  };

  const SITE_KINDS = ['موقع تعريفي', 'متجر إلكتروني', 'لاندنج بيدج', 'موقع شركة', 'بورتفوليو', 'منصة تعليمية'];

  const FALLBACK = {
    title: 'خدمة تصميم',
    kind: '',
    feats: [
      'تنفيذ مخصص حسب الطلب',
      'مراجعتان مجانًا',
      'تسليم الملفات النهائية',
      'ضمان سنة كاملة على الموقع',
      'دعم على الواتساب',
    ],
  };

  const CURRENCIES = { EGP: 'ج.م', USD: '$', SAR: 'ر.س' };

  /* ---------- تطبيع العربي قبل المطابقة ---------- */
  const norm = (s) => (s || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىي]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const matchService = (query) => {
    const q = norm(query);
    if (!q) return { key: '', ...FALLBACK, matched: false };
    let best = null;
    let bestScore = 0;
    for (const [key, svc] of Object.entries(SERVICES)) {
      let score = 0;
      for (const kw of svc.kw) {
        const k = norm(kw);
        if (!k) continue;
        if (q === k) score += 3;
        else if (q.includes(k)) score += 2;
        else if (k.includes(q) && q.length > 2) score += 1;
      }
      if (score > bestScore) { bestScore = score; best = key; }
    }
    if (!best) return { key: '', ...FALLBACK, matched: false };
    return { key: best, ...SERVICES[best], matched: true };
  };

  /* ---------- الحالة ---------- */
  const defaults = { client: '', domain: '', price: 0, discount: '', currency: 'EGP', service: '', site: '', date: '', no: 1 };
  const load = () => {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(STORE_KEY) || '{}') }; }
    catch { return { ...defaults }; }
  };
  const state = load();
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* private mode */ } };

  const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');
  const invoiceNo = () => `SNX-${new Date().getFullYear()}-${String(state.no).padStart(4, '0')}`;

  const els = {
    client: $('[data-out="client"]'),
    domain: $('[data-out="domain"]'),
    price: $('[data-out="price"]'),
    price2: $('[data-out="price2"]'),
    priceTop: $('[data-out="priceTop"]'),
    cur: $('[data-out="cur"]'),
    cur2: $('[data-out="cur2"]'),
    curTop: $('[data-out="curTop"]'),
    cur3: $('[data-out="cur3"]'),
    save: $('[data-out="save"]'),
    before: $('[data-out="before"]'),
    saving: $('[data-out="saving"]'),
    pct: $('[data-out="pct"]'),
    service: $('[data-out="service"]'),
    site: $('[data-out="site"]'),
    features: $('[data-out="features"]'),
    no: $('[data-out="no"]'),
    date: $('[data-out="date"]'),
    match: $('[data-match]'),
    inClient: $('[data-field="client"]'),
    inDomain: $('[data-field="domain"]'),
    inPrice: $('[data-field="price"]'),
    inDiscount: $('[data-field="discount"]'),
    inService: $('[data-field="service"]'),
    inSite: $('[data-field="site"]'),
    inDate: $('[data-field="date"]'),
    siteField: $('[data-site-field]'),
  };

  const render = () => {
    const client = state.client.trim();
    const domain = state.domain.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '').toLowerCase();

    els.client.textContent = client || 'اسم العميل';
    els.client.style.color = client ? '' : '#a9a6a0';
    els.domain.textContent = domain || 'example.com';
    els.domain.style.color = domain ? '' : '#a9a6a0';
    els.price.textContent = fmtNum(state.price);
    els.cur.textContent = CURRENCIES[state.currency];
    if (els.price2) els.price2.textContent = fmtNum(state.price);
    if (els.priceTop) els.priceTop.textContent = fmtNum(state.price);
    if (els.cur2) els.cur2.textContent = CURRENCIES[state.currency];
    if (els.curTop) els.curTop.textContent = CURRENCIES[state.currency];
    if (els.cur3) els.cur3.textContent = CURRENCIES[state.currency];

    const price = Number(state.price) || 0;
    const rawDiscount = String(state.discount || '').trim();
    let before = 0, saved = 0, pctTxt = '';
    if (rawDiscount && price > 0) {
      if (rawDiscount.includes('%')) {
        const p = Math.min(95, Math.max(0, parseFloat(rawDiscount.replace(/[^\d.]/g, '')) || 0));
        if (p > 0) { before = Math.round(price / (1 - p / 100)); saved = before - price; pctTxt = '(' + p + '%)'; }
      } else {
        const amt = Number(rawDiscount.replace(/[^\d]/g, '')) || 0;
        if (amt > 0) { saved = amt; before = price + amt; }
      }
    }
    if (els.save) {
      const on = saved > 0 && before > price;
      els.save.hidden = !on;
      if (on) {
        els.before.textContent = fmtNum(before);
        els.saving.textContent = fmtNum(saved) + ' ' + CURRENCIES[state.currency];
        els.pct.textContent = pctTxt;
      }
    }

    const typed = state.service.trim();
    const svc = matchService(typed);
    const name = typed ? (svc.matched ? svc.title : typed) : FALLBACK.title;
    els.service.textContent = name;
    els.service.style.color = typed ? '' : '#a9a6a0';

    els.features.replaceChildren(...svc.feats.map((f) => {
      const li = document.createElement('li');
      li.textContent = f;
      return li;
    }));

    els.no.textContent = invoiceNo();
    const d = state.date ? new Date(state.date + 'T00:00:00') : new Date();
    const dOk = !Number.isNaN(d.getTime());
    els.date.textContent = (dOk ? d : new Date()).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
    els.date.dateTime = (dOk ? d : new Date()).toISOString().slice(0, 10);
    if (els.inDate && els.inDate.value !== (dOk ? d : new Date()).toISOString().slice(0, 10)) {
      els.inDate.value = (dOk ? d : new Date()).toISOString().slice(0, 10);
    }

    const siteLine = svc.kind === 'site' ? state.site.trim() : '';
    if (els.site) {
      els.site.textContent = siteLine;
      els.site.hidden = !siteLine;
    }
    if (els.siteField) els.siteField.hidden = svc.kind !== 'site';

    if (!typed) {
      els.match.innerHTML = 'اكتب الخدمة أو دوس على واحدة من فوق، والمميزات هتتكتب لوحدها.';
    } else if (svc.matched) {
      els.match.innerHTML = `المطابقة: <b>${svc.title}</b> — ${svc.feats.length} مميزات هتتكتب في الفاتورة.`;
    } else {
      els.match.innerHTML = `مفيش خدمة مطابقة لكلمة «${typed}»، فهتتكتب زي ما هي مع مميزات عامة. جرّب: موقع، لوجو، سوشيال، مونتاج، حملة، سيو.`;
    }

    $$('[data-cur]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cur === state.currency)));
    mark();
  };


  /* ---------- البصمة والكود ---------- */
  const hashOf = (str) => {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    return h.toString(36).toUpperCase().padStart(7, '0').slice(0, 7);
  };

  const fingerprint = () => hashOf([
    invoiceNo(),
    state.client.trim(),
    state.domain.trim().toLowerCase(),
    state.price,
    state.discount,
    state.currency,
    state.service.trim(),
  ].join('|'));

  const qrEl = $('[data-out="qr"]');
  const hashEl = $('[data-out="hash"]');

  const mark = () => {
    const code = fingerprint();
    if (hashEl) hashEl.textContent = code;
    if (!qrEl) return;
    const payload = [
      invoiceNo(),
      state.client.trim() || '-',
      `${fmtNum(state.price)} ${CURRENCIES[state.currency]}`,
      state.service.trim() || '-',
      code,
    ].join(' | ');
    try {
      if (typeof qrcode !== 'function') throw new Error('no lib');
      const qr = qrcode(0, 'M');
      qr.addData(payload);
      qr.make();
      qrEl.src = qr.createDataURL(4, 0);
      qrEl.hidden = false;
    } catch {
      qrEl.hidden = true;
    }
  };

  /* ---------- حفظ كصورة ---------- */
  const toDataURL = (img) => new Promise((res) => {
    if (!img || !img.src) return res(null);
    const c = document.createElement('canvas');
    const done = () => {
      try {
        c.width = img.naturalWidth || img.width;
        c.height = img.naturalHeight || img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        res(c.toDataURL('image/png'));
      } catch { res(null); }
    };
    if (img.complete && img.naturalWidth) done();
    else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', () => res(null), { once: true }); }
  });

  const b64 = (buf) => {
    const bytes = new Uint8Array(buf);
    let out = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(out);
  };

  const fontCSS = async () => {
    const links = [...document.querySelectorAll('link[rel="stylesheet"][href*="fonts.googleapis.com"]')];
    const keepRange = /U\+0(0[0-9A-F]{2}|6[0-9A-F]{2})|U\+06[0-9A-F]{2}/i;
    let css = '';
    for (const l of links) {
      let txt;
      try { txt = await (await fetch(l.href)).text(); } catch { continue; }
      const blocks = txt.split('@font-face').slice(1);
      for (const b of blocks) {
        const body = b.slice(0, b.indexOf('}') + 1);
        if (!keepRange.test(body)) continue;
        const m = body.match(/url\((https:[^)]+)\)/);
        if (!m) continue;
        try {
          const buf = await (await fetch(m[1])).arrayBuffer();
          css += '@font-face' + body.replace(m[1], 'data:font/woff2;base64,' + b64(buf)) + '\n';
        } catch { css += '@font-face' + body + '\n'; }
      }
    }
    return css;
  };

  const buildImage = async () => {
    const sheet = $('#sheet');
    const w = Math.round(sheet.getBoundingClientRect().width);
    const h = Math.round(sheet.getBoundingClientRect().height);
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch {} }
    const [fonts, pageCss] = await Promise.all([
      fontCSS(),
      fetch('style.css', { cache: 'reload' }).then((r) => r.text()).catch(() => ''),
    ]);
    const clone = sheet.cloneNode(true);
    // anything hidden in the page must not be painted into the image,
    // independent of whatever CSS the export happens to fetch
    clone.querySelectorAll('[hidden]').forEach((el) => el.remove());
    const srcImgs = [...sheet.querySelectorAll('img')];
    const dstImgs = [...clone.querySelectorAll('img')];
    for (let i = 0; i < dstImgs.length; i++) {
      try {
        const d = await toDataURL(srcImgs[i]);
        if (d) dstImgs[i].setAttribute('src', d);
      } catch {}
    }
    clone.style.margin = '0';
    clone.style.width = w + 'px';
    clone.style.transform = 'none';
    clone.style.filter = 'none';
    const xhtml = new XMLSerializer().serializeToString(clone);
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '">' +
      '<foreignObject width="100%" height="100%">' +
      '<div xmlns="http://www.w3.org/1999/xhtml" style="direction:rtl;background:#fff">' +
      '<style>' + fonts + pageCss + '</style>' + xhtml +
      '</div></foreignObject></svg>';
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await new Promise((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('svg render failed')); });
    const scale = 2;
    const raw = document.createElement('canvas');
    raw.width = w * scale; raw.height = h * scale;
    const rctx = raw.getContext('2d');
    rctx.fillStyle = '#ffffff';
    rctx.fillRect(0, 0, raw.width, raw.height);
    rctx.drawImage(img, 0, 0, raw.width, raw.height);

    // trim the empty tail the clone's shadow leaves behind
    const data = rctx.getImageData(0, 0, raw.width, raw.height).data;
    const rowInk = (y) => {
      for (let x = 0; x < raw.width; x += 3) {
        const i = (y * raw.width + x) * 4;
        if (data[i + 3] > 8 && (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250)) return true;
      }
      return false;
    };
    let last = raw.height - 1;
    while (last > 10 && !rowInk(last)) last--;

    const out = document.createElement('canvas');
    out.width = raw.width;
    out.height = Math.min(raw.height, last + 24);
    const octx = out.getContext('2d');
    octx.drawImage(raw, 0, 0);

    // the paper's torn edges are a CSS mask, which the SVG pass cannot carry:
    // punch the same zigzag into the bitmap so the file matches the sheet
    const tooth = Math.max(4, Math.round(5 * scale));
    octx.globalCompositeOperation = 'destination-out';
    for (let x = 0; x < out.width; x += tooth * 2) {
      octx.beginPath();
      octx.moveTo(x, 0);
      octx.lineTo(x + tooth * 2, 0);
      octx.lineTo(x + tooth, tooth);
      octx.closePath();
      octx.fill();
      octx.beginPath();
      octx.moveTo(x, out.height);
      octx.lineTo(x + tooth * 2, out.height);
      octx.lineTo(x + tooth, out.height - tooth);
      octx.closePath();
      octx.fill();
    }
    octx.globalCompositeOperation = 'source-over';
    return out;
  };

  const saveImage = async () => {
    const btn = $('[data-image]');
    const name = `seentrx-${invoiceNo()}-${(state.client.trim() || 'invoice').replace(/\s+/g, '-')}.png`;
    btn.disabled = true;
    try {
      const canvas = await buildImage();
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.warn('image export failed, falling back to print', err);
      window.print();
    } finally {
      btn.disabled = false;
    }
  };
  $('[data-image]').addEventListener('click', saveImage);
  window.SeentrxImage = buildImage;

  $$('[data-site-suggest]').forEach((b) => b.addEventListener('click', () => {
    state.site = b.dataset.siteSuggest;
    if (els.inSite) els.inSite.value = state.site;
    save();
    render();
  }));

  /* ---------- الخانة ---------- */
  const panel = $('#panel');
  const isNarrow = () => window.matchMedia('(max-width: 900px)').matches;
  const setPanel = (open) => {
    panel.classList.toggle('is-open', open);
    if (isNarrow()) document.body.style.overflow = open ? 'hidden' : '';
  };
  $('[data-open]').addEventListener('click', () => setPanel(true));
  $('[data-close]').addEventListener('click', () => setPanel(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('is-open')) setPanel(false); });

  /* ---------- الحقول ---------- */
  const bind = (input, key, transform) => {
    input.addEventListener('input', () => {
      state[key] = transform ? transform(input.value) : input.value;
      save();
      render();
    });
  };
  bind(els.inClient, 'client');
  bind(els.inDomain, 'domain');
  bind(els.inPrice, 'price', (v) => Number(v.replace(/[^\d]/g, '').slice(0, 12) || 0));
  bind(els.inDiscount, 'discount', (v) => v.replace(/[^\d.%]/g, '').slice(0, 8));
  bind(els.inService, 'service');
  bind(els.inDate, 'date');
  bind(els.inSite, 'site');

  els.inDomain.addEventListener('blur', () => {
    const clean = els.inDomain.value.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '').toLowerCase();
    if (clean !== els.inDomain.value) { els.inDomain.value = clean; state.domain = clean; save(); render(); }
  });

  els.inPrice.addEventListener('blur', () => {
    els.inPrice.value = state.price ? fmtNum(state.price) : '';
    if (els.inDiscount) els.inDiscount.value = state.discount || '';
  });
  els.inPrice.addEventListener('focus', () => {
    els.inPrice.value = state.price ? String(state.price) : '';
  });

  $$('[data-cur]').forEach((btn) => btn.addEventListener('click', () => {
    state.currency = btn.dataset.cur;
    save();
    render();
  }));

  $$('[data-suggest]').forEach((btn) => btn.addEventListener('click', () => {
    state.service = SERVICES[btn.dataset.suggest].title;
    els.inService.value = state.service;
    save();
    render();
  }));

  /* ---------- الطباعة ---------- */
  $('[data-print]').addEventListener('click', () => {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (isNarrow()) setPanel(false);
    setTimeout(() => window.print(), 60);
  });

  /* ---------- فاتورة جديدة ---------- */
  const dialog = $('#new-dialog');
  $('[data-new]').addEventListener('click', () => dialog.showModal());
  $('[data-cancel]').addEventListener('click', () => dialog.close());
  $('[data-confirm]').addEventListener('click', () => {
    state.client = '';
    state.domain = '';
    state.price = 0;
    state.service = '';
    state.no += 1;
    save();
    writeInputs();
    render();
    dialog.close();
    els.inClient.focus();
  });

  /* ---------- التهيئة ---------- */
  const writeInputs = () => {
    els.inClient.value = state.client;
    els.inDomain.value = state.domain;
    els.inPrice.value = state.price ? fmtNum(state.price) : '';
    if (els.inDiscount) els.inDiscount.value = state.discount || '';
    els.inService.value = state.service;
  };

  writeInputs();
  render();
  if (isNarrow()) setPanel(false);
})();
