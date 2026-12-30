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
      kw: ['موقع', 'سايت', 'ويب', 'web', 'site', 'website', 'صفحه', 'لاندنج', 'landing', 'متجر', 'shop', 'store', 'اونلاين'],
      feats: [
        'تصميم مخصص من الصفر، مش تمبلت جاهز',
        'نسختان: عربي وإنجليزي',
        'ربط الدومين والاستضافة لمدة سنة',
        'ضمان ٣٠ يوم على أي عطل سببه الشغل',
      ],
    },
    logo: {
      title: 'لوجو وهوية بصرية',
      kw: ['لوجو', 'logo', 'هويه', 'براند', 'brand', 'identity', 'علامه', 'شعار'],
      feats: [
        'ثلاثة مقترحات للوجو تختار منهم',
        'ملفات مفتوحة وجاهزة للطبع',
        'دليل استخدام مبسط للهوية',
        'تعديلان مجانًا بعد التسليم',
      ],
    },
    social: {
      title: 'إدارة سوشيال ميديا',
      kw: ['سوشيال', 'social', 'انستجرام', 'instagram', 'فيسبوك', 'facebook', 'تيك', 'tiktok', 'محتوي', 'بوست', 'posts', 'صفحه'],
      feats: [
        '١٢ بوست شهريًا بتصميم مخصص',
        'كتابة الكابشن والهاشتاج',
        'جدول نشر شهري',
        'تقرير أداء آخر الشهر',
      ],
    },
    video: {
      title: 'مونتاج فيديو',
      kw: ['مونتاج', 'فيديو', 'video', 'edit', 'مونتير', 'ريل', 'reel', 'كليب'],
      feats: [
        'مونتاج كامل مع تصحيح ألوان',
        'موسيقى ومؤثرات صوتية',
        'نسختان للمراجعة',
        'تسليم بجودة عالية للمنصات',
      ],
    },
    ads: {
      title: 'حملة إعلانية',
      kw: ['اعلان', 'حملة', 'ads', 'ad', 'campaign', 'ماركتنج', 'تسويق', 'ترويج'],
      feats: [
        'إعداد الحملة والاستهداف',
        'ثلاث نسخ إعلانية للاختبار',
        'متابعة أول أسبوعين',
        'تقرير بالنتائج والتكلفة',
      ],
    },
    seo: {
      title: 'تحسين محركات البحث',
      kw: ['سيو', 'seo', 'بحث', 'جوجل', 'google', 'ظهور', 'ترتيب'],
      feats: [
        'تحليل الموقع والمنافسين',
        'كلمات مفتاحية مستهدفة',
        'تحسين الصفحات والعناوين',
        'تقرير شهري بالترتيب',
      ],
    },
  };

  const FALLBACK = {
    title: 'خدمة تصميم',
    feats: [
      'تنفيذ مخصص حسب الطلب',
      'مراجعتان مجانًا',
      'تسليم الملفات النهائية',
      'ضمان ٣٠ يوم على الشغل',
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
  const defaults = { client: '', domain: '', price: 0, currency: 'EGP', service: '', no: 1 };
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
    cur: $('[data-out="cur"]'),
    service: $('[data-out="service"]'),
    features: $('[data-out="features"]'),
    no: $('[data-out="no"]'),
    date: $('[data-out="date"]'),
    match: $('[data-match]'),
    inClient: $('[data-field="client"]'),
    inDomain: $('[data-field="domain"]'),
    inPrice: $('[data-field="price"]'),
    inService: $('[data-field="service"]'),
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
    const d = new Date();
    els.date.textContent = d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
    els.date.dateTime = d.toISOString().slice(0, 10);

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

  const saveImage = async () => {
    const sheet = $('#sheet');
    const btn = $('[data-image]');
    const label = btn.innerHTML;
    btn.disabled = true;
    try {
      const css = await fetch('style.css').then((r) => r.text());
      const clone = sheet.cloneNode(true);
      const imgs = [...clone.querySelectorAll('img')];
      const srcs = await Promise.all([...sheet.querySelectorAll('img')].map(toDataURL));
      imgs.forEach((im, i) => { if (srcs[i]) im.src = srcs[i]; else im.remove(); });
      clone.querySelectorAll('.watermark').forEach((w) => {
        const u = getComputedStyle(sheet.querySelector('.watermark')).backgroundImage;
        if (u && u !== 'none') w.style.backgroundImage = u;
      });
      const w = Math.round(sheet.getBoundingClientRect().width);
      const h = sheet.scrollHeight;
      const scale = 2;
      const markup = new XMLSerializer().serializeToString(clone);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}">`
        + `<foreignObject x="0" y="0" width="${w}" height="${h}">`
        + `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${w}px;background:#fff">`
        + `<style>${css}</style>${markup}</div></foreignObject></svg>`;
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      const img = new Image();
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
      const canvas = document.createElement('canvas');
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const name = `seentrx-${invoiceNo()}-${(state.client.trim() || 'invoice').replace(/\s+/g, '-')}.png`;
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.warn('image export failed', err);
      window.print();
    } finally {
      btn.disabled = false;
      btn.innerHTML = label;
    }
  };
  $('[data-image]').addEventListener('click', saveImage);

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
  bind(els.inService, 'service');

  els.inDomain.addEventListener('blur', () => {
    const clean = els.inDomain.value.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '').toLowerCase();
    if (clean !== els.inDomain.value) { els.inDomain.value = clean; state.domain = clean; save(); render(); }
  });

  els.inPrice.addEventListener('blur', () => {
    els.inPrice.value = state.price ? fmtNum(state.price) : '';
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
    els.inService.value = state.service;
  };

  writeInputs();
  render();
  if (isNarrow()) setPanel(false);
})();
