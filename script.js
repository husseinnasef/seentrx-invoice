/*
  Seentrx invoice.
  Adapted from the Screenery "Tally" template (MIT, Copyright (c) 2026 Screenery).
  Kept from it: the till components (tick, chits, void slip, Code 39 barcode) and the
  receipt-feed choreography. New here: the three fields, their storage, the language
  switch and the printed document's own numbers.
*/
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const STORE_KEY = 'seentrx-invoice-v1';

  /* ---------- Currency ---------- */
  const CURRENCIES = {
    EGP: { ar: 'ج.م', en: 'EGP' },
    USD: { ar: '$', en: 'USD' },
    SAR: { ar: 'ر.س', en: 'SAR' },
  };

  /* ================= Components (from the Tally kit) ================= */

  /* ---------- Notices: chits of receipt paper that feed up from the bottom edge ---------- */
  const chitBox = $('[data-chits]');
  const icon = (id) => `<svg class="ic" aria-hidden="true"><use href="#${id}"/></svg>`;

  const removeChit = (chit, refocus = false) => {
    if (!chit.isConnected || chit.classList.contains('is-leaving')) return;
    clearTimeout(chit.lifeTimer);
    const back = refocus && chit.contains(document.activeElement) ? chit.opener : null;
    const gone = () => {
      chit.remove();
      if (back && back.isConnected) back.focus({ preventScroll: true });
    };
    if (reduceMotion.matches) { gone(); return; }
    chit.classList.add('is-leaving');
    setTimeout(gone, 180);
  };

  function notify({ title, text = '', kind = 'ok', key = '', life = 4200 }) {
    if (key) $$('.chit', chitBox).filter((c) => c.dataset.key === key).forEach((c) => c.remove());
    const keep = window.matchMedia('(max-width: 700px)').matches ? 0 : 2;
    $$('.chit', chitBox).slice(0, keep ? -keep : undefined).forEach((c) => c.remove());

    const chit = document.createElement('div');
    chit.className = `chit chit--${kind}`;
    chit.dataset.key = key;
    chit.opener = document.activeElement;
    chit.innerHTML = `
      <div class="chit__paper">
        <p class="chit__title">${icon(kind === 'alert' ? 'i-alert' : 'i-check')}<span></span></p>
        <p class="chit__text"></p>
        <button type="button" class="chit__close" aria-label="Dismiss notice">${icon('i-close')}</button>
      </div>`;
    $('.chit__title span', chit).textContent = title;
    $('.chit__text', chit).textContent = text;
    $('.chit__close', chit).addEventListener('click', () => removeChit(chit, true));

    const arm = () => { chit.lifeTimer = setTimeout(() => removeChit(chit, true), life); };
    const hold = () => clearTimeout(chit.lifeTimer);
    chit.addEventListener('pointerenter', hold);
    chit.addEventListener('pointerleave', arm);
    chit.addEventListener('focusin', hold);
    chit.addEventListener('focusout', arm);
    chit.addEventListener('keydown', (e) => { if (e.key === 'Escape') removeChit(chit, true); });

    chitBox.append(chit);
    arm();
    return chit;
  }

  /* ---------- Confirmation: a <dialog> slip ---------- */
  function openSlip(dialog) {
    return new Promise((resolve) => {
      const opener = document.activeElement;
      let settled = false;

      const settle = (answer) => {
        if (settled) return;
        settled = true;
        const end = () => {
          dialog.classList.remove('is-closing');
          if (dialog.open) dialog.close();
          dialog.removeEventListener('cancel', onCancel);
          dialog.removeEventListener('click', onClick);
          dialog.removeEventListener('close', onClose);
          if (opener && opener.isConnected) opener.focus({ preventScroll: true });
          resolve(answer);
        };
        if (reduceMotion.matches || !dialog.open) { end(); return; }
        dialog.classList.add('is-closing');
        setTimeout(end, 170);
      };
      const onCancel = (e) => { e.preventDefault(); settle(false); };
      const onClose = () => settle(false);
      const onClick = (e) => {
        if (e.target === dialog || e.target.closest('[data-dialog-cancel]')) settle(false);
        else if (e.target.closest('[data-dialog-confirm]')) settle(true);
      };
      dialog.addEventListener('cancel', onCancel);
      dialog.addEventListener('click', onClick);
      dialog.addEventListener('close', onClose);

      dialog.showModal();
      $('[data-dialog-cancel]', dialog).focus();
    });
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const scratch = document.createElement('textarea');
      scratch.value = text;
      scratch.setAttribute('readonly', '');
      scratch.className = 'vh';
      document.body.append(scratch);
      scratch.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      scratch.remove();
      return ok;
    }
  }

  /* ---------- Code 39 barcode ---------- */
  const CODE39 = {
    0: 'nnnwwnwnn', 1: 'wnnwnnnnw', 2: 'nnwwnnnnw', 3: 'wnwwnnnnn', 4: 'nnnwwnnnw',
    5: 'wnnwwnnnn', 6: 'nnwwwnnnn', 7: 'nnnwnnwnw', 8: 'wnnwnnwnn', 9: 'nnwwnnwnn',
    A: 'wnnnnwnnw', B: 'nnwnnwnnw', C: 'wnwnnwnnn', D: 'nnnnwwnnw', E: 'wnnnwwnnn',
    F: 'nnwnwwnnn', G: 'nnnnnwwnw', H: 'wnnnnwwnn', I: 'nnwnnwwnn', J: 'nnnnwwwnn',
    K: 'wnnnnnnww', L: 'nnwnnnnww', M: 'wnwnnnnwn', N: 'nnnnwnnww', O: 'wnnnwnnwn',
    P: 'nnwnwnnwn', Q: 'nnnnnnwww', R: 'wnnnnnwwn', S: 'nnwnnnwwn', T: 'nnnnwnwwn',
    U: 'wwnnnnnnw', V: 'nwwnnnnnw', W: 'wwwnnnnnn', X: 'nwnnwnnnw', Y: 'wwnnwnnnn',
    Z: 'nwwnwnnnn', '-': 'nwnnnnwnw', '*': 'nwnnwnwnn',
  };
  const code39 = (text, height = 56) => {
    let x = 0;
    let rects = '';
    for (const ch of `*${text}*`) {
      const pattern = CODE39[ch] || CODE39['-'];
      [...pattern].forEach((unit, i) => {
        const w = unit === 'w' ? 3 : 1;
        if (i % 2 === 0) rects += `<rect x="${x}" width="${w}" height="${height}"/>`;
        x += w;
      });
      x += 1;
    }
    return { width: x - 1, rects };
  };

  /* ================= English copy (Arabic is in the markup) ================= */
  const EN = {
    skip: 'Skip to scope of work',
    'nav.scope': 'Scope', 'nav.features': 'Features', 'nav.terms': 'Terms',
    'lcd.label': 'Total', 'key.print': 'Print PDF',
    'intro.kind': 'Invoice', 'intro.h1': 'Invoice', 'intro.stamp': 'Seentrx',
    'intro.lede': 'A statement of the amount paid for the design and build of the site, with the delivery time in hours, the scope of work and the warranty.',
    'billto.client': 'To', 'billto.domain': 'Site',
    'due.label': 'Amount paid', 'due.for': 'For the design and build of the site',
    hint: 'Tap the client, the domain or the amount to change it. It saves on this device.',
    'meta.no': 'Invoice no.', 'meta.date': 'Date',
    'meta.days': 'Delivery', 'meta.days.v': '14 working days',
    'meta.hours': 'Hours', 'meta.hours.v': '42 hours of work',
    'scope.title': 'Scope of work',
    'scope.note': 'Days are working days; hours are the hours actually worked.',
    'span.days': '14', 'span.days.u': 'working days',
    'span.hours': '42', 'span.hours.u': 'hours of work',
    'span.pages': '5', 'span.pages.u': 'pages',
    'inc.1': 'Designed from scratch, not a template',
    'inc.2': 'Two full versions: Arabic and English',
    'inc.3': 'Works on phones and tablets',
    'inc.4': 'Fast loading and basic search engine setup',
    'inc.5': 'Domain and hosting connected for one year',
    'inc.6': 'Contact form and a direct WhatsApp button',
    'inc.7': 'Full source code handed over',
    'inc.8': 'Two free changes after delivery',
    'inc.9': '30 days of technical support',
    'tags.title': 'Features',
    'tags.how': 'Every tag tied to this invoice is part of the work.',
    'tag.warranty': '30-day warranty', 'tag.warranty.d': 'On any bug caused by our build.',
    'tag.warranty.f': 'Included', 'tag.free': 'No extra charge',
    'tag.bilingual': 'Two languages', 'tag.bilingual.d': 'Arabic and English, same design.',
    'tag.code': 'Source code', 'tag.code.d': 'The site is entirely yours.',
    'tag.included': 'Included',
    'features.title': 'Features',
    'features.note': 'Every line in this table is part of what was delivered.',
    'legend.title': 'Key', 'legend.yes': 'Included', 'legend.no': 'Not included',
    'legend.num': '5', 'legend.numv': 'Quantity',
    'items.caption': 'What was delivered',
    'items.col.item': 'Item', 'items.col.detail': 'Detail',
    'g.design': 'Design',
    'r.pages': 'Designed pages', 'r.pages.v': '5', 'r.ar': 'Arabic version', 'r.en': 'English version',
    'r.rev': 'Free revisions', 'r.rev.v': '2', 'r.mobile': 'Mobile design',
    'g.build': 'Build',
    'r.seo': 'Search engine setup', 'r.ssl': 'SSL certificate',
    'r.cms': 'Content dashboard', 'r.shop': 'Online store',
    'g.deliver': 'Delivery and support',
    'r.domain': 'Domain connected', 'r.hosting': 'One year hosting',
    'r.training': 'Admin training', 'r.training.v': '30 minutes',
    'r.support': 'Technical support', 'r.support.v': '30 days',
    'terms.title': 'Terms',
    't.return.h': 'No returns or exchanges',
    't.return.p': 'There are no returns and no exchanges once work has started. The amount covers work already done, counted from the first payment.',
    't.warranty.h': 'Warranty',
    't.warranty.p': '30 days from delivery, covering any bug or outage caused by our build. It does not cover new changes, hosting problems after the first year, or code changed by the client or anyone else.',
    't.time.h': 'Time',
    't.time.p': '14 working days, starting the day the full content arrives and the design is approved. Any delay in content moves delivery by the same number of days.',
    't.scope.h': 'Edges of the work',
    't.scope.p': 'The amount covers the scope written on this invoice. Anything beyond it is priced separately before it starts.',
    perf: 'Tear here<span class="perf__long"> and keep the top for your records</span>',
    'sign.title': 'Signature and contact',
    'sign.name': 'For Seentrx', 'sign.name.v': 'Hussein Nasef', 'sign.date': 'Date',
    'sign.city': 'Alexandria, Egypt',
    'foot.copy': 'Copy invoice number', 'foot.new': 'New invoice',
    'foot.thanks': 'Thank you for trusting Seentrx.',
    'foot.legal': 'Seentrx, a web design and build studio in Alexandria, Egypt.',
    'void.title': 'Start a new invoice?',
    'void.desc': 'The client, the domain and the amount clear out, and the invoice number goes up by one. The scope, warranty and terms stay as they are.',
    'void.stamp': 'New', 'void.cancel': 'Leave it', 'void.confirm': 'New invoice',
  };

  /* Snapshot the Arabic that ships in the markup, so the switch never loses it. */
  const AR = new Map();
  $$('[data-i18n]').forEach((el) => AR.set(el, el.innerHTML));

  /* ================= State ================= */
  const defaults = { client: '', domain: '', price: 0, currency: 'EGP', lang: 'ar', no: 1 };
  const load = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      return { ...defaults, ...saved };
    } catch {
      return { ...defaults };
    }
  };
  const state = load();
  const save = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* private mode */ }
  };

  const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');
  const money = (n) => `${fmtNum(n)} ${CURRENCIES[state.currency][state.lang === 'ar' ? 'ar' : 'en']}`;

  const clientInput = $('[data-field="client"]');
  const domainInput = $('[data-field="domain"]');
  const priceInput = $('[data-field="price"]');
  const currencyBtn = $('[data-currency]');
  const lcd = $('[data-amt="lcd"]');
  const dueFor = $('[data-due-for]');
  const todayEls = $$('[data-today]');
  const noEls = $$('[data-invoice-no]');
  const barcode = $('[data-barcode]');
  const barcodeText = $('[data-barcode-text]');

  /* ---------- The till: tick an amount to its new value ---------- */
  const tick = (el, value, animate, frames = 8, fmt = money) => {
    const from = el.tallyValue;
    el.tallyValue = value;
    clearInterval(el.tallyTimer);
    if (!animate || reduceMotion.matches || from === undefined || from === value) {
      el.textContent = fmt(value);
      el.classList.remove('is-ticking');
      return;
    }
    let frame = 0;
    el.classList.add('is-ticking');
    el.tallyTimer = setInterval(() => {
      frame += 1;
      const done = frame >= frames;
      el.textContent = fmt(done ? value : Math.round(from + ((value - from) * frame) / frames));
      if (done) {
        clearInterval(el.tallyTimer);
        el.classList.remove('is-ticking');
      }
    }, 42);
  };

  const jolt = () => {
    const roll = $('.roll');
    if (!roll) return;
    roll.classList.remove('is-jolt');
    void roll.offsetWidth;
    roll.classList.add('is-jolt');
  };

  /* ---------- Document numbers ---------- */
  const invoiceNo = () => `SNX-${new Date().getFullYear()}-${String(state.no).padStart(4, '0')}`;

  const shortDate = (d) => d.toLocaleDateString(state.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
    day: 'numeric', month: 'long', year: 'numeric',
  });

  /* ---------- Render ---------- */
  const setPriceWidth = () => {
    const shown = priceInput.value || priceInput.placeholder || '';
    priceInput.style.width = `${Math.max(4, shown.length + 1)}ch`;
  };

  const render = ({ animate = false } = {}) => {
    const no = invoiceNo();
    noEls.forEach((el) => { el.textContent = no; });

    const now = new Date();
    todayEls.forEach((el) => {
      el.textContent = shortDate(now);
      el.dateTime = now.toISOString().slice(0, 10);
    });

    tick(lcd, state.price, animate, 8, fmtNum);
    $('[data-currency-label]').textContent = CURRENCIES[state.currency][state.lang === 'ar' ? 'ar' : 'en'];

    const domain = state.domain.trim();
    dueFor.textContent = state.lang === 'ar'
      ? (domain ? `عن تصميم وتطوير موقع ${domain}` : 'عن تصميم وتطوير الموقع')
      : (domain ? `For the design and build of ${domain}` : 'For the design and build of the site');

    const code = no.replace(/-/g, '');
    const bars = code39(code);
    barcode.setAttribute('viewBox', `0 0 ${bars.width} 56`);
    barcode.innerHTML = bars.rects;
    barcode.setAttribute('aria-label', `Barcode ${code}`);
    barcodeText.textContent = no;

    setPriceWidth();
  };

  /* ---------- Language ---------- */
  const applyLang = (lang) => {
    state.lang = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

    $$('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (lang === 'ar') el.innerHTML = AR.get(el);
      else if (EN[key] !== undefined) el.innerHTML = EN[key];
    });
    $$('[data-ph-ar]').forEach((el) => {
      el.placeholder = lang === 'ar' ? el.dataset.phAr : el.dataset.phEn;
    });
    $$('[data-aria-ar]').forEach((el) => {
      el.setAttribute('aria-label', lang === 'ar' ? el.dataset.ariaAr : el.dataset.ariaEn);
    });
    const langBtn = $('[data-lang-toggle]');
    $('[data-lang-label]', langBtn).textContent = lang === 'ar' ? 'EN' : 'ع';
    langBtn.setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');

    render();
  };

  /* ---------- Fields ---------- */
  const writeFields = () => {
    clientInput.value = state.client;
    domainInput.value = state.domain;
    priceInput.value = state.price ? fmtNum(state.price) : '';
    setPriceWidth();
  };

  clientInput.addEventListener('input', () => {
    state.client = clientInput.value;
    save();
  });

  const cleanDomain = (raw) => raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/+$/, '')
    .replace(/\s+/g, '')
    .toLowerCase();

  domainInput.addEventListener('input', () => {
    state.domain = domainInput.value;
    save();
    render();
  });
  domainInput.addEventListener('blur', () => {
    const clean = cleanDomain(domainInput.value);
    if (clean !== domainInput.value) {
      domainInput.value = clean;
      state.domain = clean;
      save();
      render();
    }
  });

  priceInput.addEventListener('focus', () => {
    priceInput.value = state.price ? String(state.price) : '';
    setPriceWidth();
  });
  priceInput.addEventListener('input', () => {
    const digits = priceInput.value.replace(/[^\d]/g, '').slice(0, 12);
    priceInput.value = digits;
    state.price = Number(digits || 0);
    setPriceWidth();
    tick(lcd, state.price, true, 8, fmtNum);
    save();
  });
  priceInput.addEventListener('blur', () => {
    priceInput.value = state.price ? fmtNum(state.price) : '';
    setPriceWidth();
  });

  currencyBtn.addEventListener('click', () => {
    const order = Object.keys(CURRENCIES);
    state.currency = order[(order.indexOf(state.currency) + 1) % order.length];
    save();
    render();
    notify({
      key: 'currency',
      title: state.lang === 'ar' ? 'اتغيرت العملة' : 'Currency changed',
      text: state.lang === 'ar'
        ? `الفاتورة كلها بقت بـ ${CURRENCIES[state.currency].ar}.`
        : `The invoice now reads in ${CURRENCIES[state.currency].en}.`,
    });
  });

  /* ---------- Actions ---------- */
  $('[data-lang-toggle]').addEventListener('click', () => {
    applyLang(state.lang === 'ar' ? 'en' : 'ar');
    save();
  });

  $('[data-print]').addEventListener('click', () => {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    priceInput.value = state.price ? fmtNum(state.price) : '';
    setPriceWidth();
    render();
    window.print();
  });

  $('[data-copy-code]').addEventListener('click', async () => {
    const code = barcodeText.textContent;
    const ok = await copyText(code);
    notify({
      key: 'copy',
      kind: ok ? 'ok' : 'alert',
      title: ok ? (state.lang === 'ar' ? 'اتنسخ' : 'Copied') : (state.lang === 'ar' ? 'مااتنسخش' : 'Not copied'),
      text: ok
        ? (state.lang === 'ar' ? `رقم الفاتورة ${code} بقى على الكليبورد.` : `Invoice number ${code} is on your clipboard.`)
        : (state.lang === 'ar' ? 'المتصفح رفض الوصول للكليبورد. حدد الرقم تحت الباركود وانسخه بإيدك.' : 'The browser blocked the clipboard. Select the number under the barcode and copy it by hand.'),
    });
  });

  const newDialog = $('#void-dialog');
  $('[data-new-invoice]').addEventListener('click', async () => {
    const confirmed = await openSlip(newDialog);
    if (!confirmed) return;
    state.client = '';
    state.domain = '';
    state.price = 0;
    state.no += 1;
    save();
    writeFields();
    jolt();
    render();
    notify({
      key: 'new',
      title: state.lang === 'ar' ? 'فاتورة جديدة' : 'New invoice',
      text: state.lang === 'ar' ? `${invoiceNo()} جاهزة. اكتب العميل والدومين والمبلغ.` : `${invoiceNo()} is ready. Add the client, the domain and the amount.`,
    });
    clientInput.focus({ preventScroll: true });
  });

  /* ---------- Boot ---------- */
  dueFor.removeAttribute('data-i18n'); // rendered from the domain, in both languages
  writeFields();
  applyLang(state.lang);
  render();

  // While the sheet feeds out on load, the till display rings up from zero.
  if (!reduceMotion.matches) {
    const total = lcd.tallyValue || 0;
    lcd.tallyValue = 0;
    lcd.textContent = fmtNum(0);
    tick(lcd, total, true, 11, fmtNum);
  }
})();
