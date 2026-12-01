/* phase5.js (v29): التقويم الهجري + الختمة والورد + حاسبة الزكاة + مسبحة متقدمة.
   كل البيانات محلية (localStorage). بدون سيرفر. */
(function(){
  'use strict';
  const $ = (id) => document.getElementById(id);
  const arN = (n) => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ltr = (x) => '\u202A' + arN(x) + '\u202C';
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => ymd(new Date());
  const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
  const diffDays = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
  const say = (m, e) => { if (window.toast) window.toast(m, e); };
  const readJSON = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { say('مفيش مساحة تخزين كفاية على الجهاز', true); } };

  window.EXTRA_VIEWS = (window.EXTRA_VIEWS || []).concat(['islam']);
  window.EXTRA_TITLES = Object.assign(window.EXTRA_TITLES || {}, { islam: 'أدوات إسلامية' });

  const main = document.createElement('main');
  main.className = 'wrap view'; main.id = 'islamView'; main.style.display = 'none';
  main.innerHTML =
    '<div class="adz-top"><button class="chip" id="islBack" type="button">رجوع</button></div>' +
    '<div class="qtools" id="islTabs" role="tablist" style="margin-top:6px">' +
    '<button class="chip" data-t="cal" type="button" role="tab">التقويم الهجري</button>' +
    '<button class="chip" data-t="khatma" type="button" role="tab">الختمة والورد</button>' +
    '<button class="chip" data-t="zakat" type="button" role="tab">الزكاة</button>' +
    '<button class="chip" data-t="tasbeeh" type="button" role="tab">مسبحة</button></div>' +
    '<div id="islBody"></div>';
  document.body.insertBefore(main, $('moreView') ? $('moreView').nextSibling : null);

  let tab = 'cal';
  function render(){
    document.querySelectorAll('#islTabs .chip').forEach(b => { const on = b.dataset.t === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.style.borderColor = on ? 'var(--accent)' : ''; b.style.color = on ? 'var(--accent-ink, var(--accent))' : ''; });
    ({ cal: renderCal, khatma: renderKhatma, zakat: renderZakat, tasbeeh: renderTasbeeh })[tab]();
  }
  window.initIslam = render;
  $('islBack').onclick = () => switchTab('more');
  $('islTabs').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; tab = b.dataset.t; render(); });

  /* ================= 1) التقويم الهجري ================= */
  // الحساب: تقويم أم القرى عبر Intl في المتصفح (حسابي، ممكن يختلف يوم عن الرؤية المحلية) + تعديل يدوي ±١
  const PK = 'prefs_hijri_adj';
  const HM = ['محرّم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  const WD = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  let hijriOK = true;
  function hijri(d, adj){
    const x = new Date(d.getTime() + (adj || 0) * 86400000);
    try {
      const p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(x);
      const g = (t) => parseInt(p.find(q => q.type === t).value, 10);
      const r = { d: g('day'), m: g('month'), y: g('year') };
      if (!r.d || !r.m || !r.y) throw 0;
      return r;
    } catch (e) { hijriOK = false; return null; }
  }
  let calRef = null; // أول يوم في الشهر المعروض (تاريخ ميلادي)
  function renderCal(){
    const adj = readJSON(PK, 0), now = new Date(), h = hijri(now, adj);
    const body = $('islBody');
    if (!h) { body.innerHTML = '<section class="card"><p>المتصفح ده مش بيدعم التقويم الهجري. جرّب متصفح أحدث.</p></section>'; return; }
    if (!calRef) calRef = new Date(now.getTime() - (h.d - 1) * 86400000);
    const ch = hijri(calRef, adj);
    // أول يوم في الشهر المعروض: نرجع لحد ما يوم الشهر = 1
    let first = new Date(calRef.getTime());
    for (let i = 0; i < 31 && hijri(first, adj).d !== 1; i++) first = new Date(first.getTime() - 86400000);
    const fh = hijri(first, adj);
    const cells = []; let cur = new Date(first.getTime());
    while (true) { const c = hijri(cur, adj); if (c.m !== fh.m || c.y !== fh.y) break; cells.push({ g: new Date(cur.getTime()), h: c }); cur = new Date(cur.getTime() + 86400000); if (cells.length > 31) break; }
    const lead = first.getDay();
    let grid = WD.map(w => '<div class="isl-w">' + w.slice(0, 3) + '</div>').join('');
    for (let i = 0; i < lead; i++) grid += '<div></div>';
    cells.forEach(c => { const isT = ymd(c.g) === ymd(now); grid += '<div class="isl-d' + (isT ? ' today' : '') + '"><b>' + arN(c.h.d) + '</b><small>' + arN(c.g.getDate()) + '</small></div>'; });
    const gm = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }).format(now);
    body.innerHTML =
      '<style>.isl-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;direction:rtl;text-align:center}.isl-w{font-size:10px;color:var(--muted);padding:4px 0}.isl-d{border:1px solid var(--line);border-radius:10px;padding:6px 0;display:flex;flex-direction:column;gap:2px}.isl-d b{font-size:14px}.isl-d small{font-size:9px;color:var(--muted)}.isl-d.today{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 16%,transparent)}.isl-row{display:flex;gap:8px;align-items:center;justify-content:space-between;margin:10px 0}.isl-note{font-size:12px;color:var(--muted);line-height:1.8;margin-top:10px}</style>' +
      '<section class="card"><div class="card-head"><h2>النهارده</h2></div>' +
      '<div style="font-size:22px;font-weight:700">' + arN(h.d) + ' ' + HM[h.m - 1] + ' ' + arN(h.y) + ' هـ</div>' +
      '<div class="isl-note" style="margin-top:4px">' + esc(gm) + ' م</div></section>' +
      '<section class="card"><div class="isl-row"><button class="chip" id="calNext" type="button" aria-label="الشهر اللي بعده">›</button><b>' + HM[fh.m - 1] + ' ' + arN(fh.y) + ' هـ</b><button class="chip" id="calPrev" type="button" aria-label="الشهر اللي قبله">‹</button></div>' +
      '<div class="isl-grid">' + grid + '</div>' +
      '<div class="isl-note">الرقم الكبير هجري والصغير ميلادي.</div></section>' +
      '<section class="card"><div class="card-head"><h2>ضبط التاريخ</h2></div>' +
      '<div class="isl-row"><span>تعديل الهجري</span><span><button class="chip" id="adjM" type="button" aria-label="يوم أقل">−١</button> <b id="adjV">' + (adj > 0 ? '+' : '') + arN(adj) + '</b> <button class="chip" id="adjP" type="button" aria-label="يوم أكتر">+١</button></span></div>' +
      '<div class="isl-note">الحساب بتقويم أم القرى عن طريق متصفحك، وده حسابي، فممكن يختلف يوم عن رؤية الهلال في بلدك. استخدم التعديل لو دار الإفتاء أعلنت غير كده. التاريخ مش بيتحدد من إنترنت ولا مصدر خارجي.</div></section>';
    $('calPrev').onclick = () => { calRef = new Date(first.getTime() - 86400000); renderCal(); };
    $('calNext').onclick = () => { calRef = new Date(cur.getTime() + 3600000); renderCal(); };
    $('adjM').onclick = () => { const a = Math.max(-2, readJSON(PK, 0) - 1); writeJSON(PK, a); calRef = null; renderCal(); };
    $('adjP').onclick = () => { const a = Math.min(2, readJSON(PK, 0) + 1); writeJSON(PK, a); calRef = null; renderCal(); };
  }

  /* ================= 2) الختمة والورد ================= */
  const KK = 'khatma_v1';
  const loadK = () => { const d = readJSON(KK, null); return d && typeof d === 'object' ? d : { cur: null, done: [], log: [] }; };
  const saveK = (d) => writeJSON(KK, d);
  const PAGES = 604;
  function targetFor(k, t){
    // نوزّع الصفحات بالتساوي على الأيام: اليوم i من 0
    const i = Math.min(k.days - 1, Math.max(0, diffDays(k.start, t)));
    const from = Math.floor(i * PAGES / k.days) + 1, to = Math.floor((i + 1) * PAGES / k.days);
    return { i, from, to };
  }
  function streak(k){
    const days = new Set(k.log.map(x => x.d)); let n = 0, t = today();
    if (!days.has(t)) t = addDays(t, -1);
    while (days.has(t)) { n++; t = addDays(t, -1); }
    return n;
  }
  function renderKhatma(){
    const d = loadK(), k = d.cur, body = $('islBody'), t = today();
    let html = '<style>.kh-bar{height:8px;border-radius:6px;background:var(--line);overflow:hidden;margin:8px 0}.kh-bar i{display:block;height:100%;background:var(--accent)}.kh-f{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.kh-f label{font-size:12px;color:var(--muted);display:flex;flex-direction:column;gap:4px}.kh-l{font-size:12px;color:var(--muted);line-height:2}</style>';
    if (!k) {
      html += '<section class="card"><div class="card-head"><h2>ابدأ ختمة جديدة</h2></div>' +
        '<div class="kh-f"><label>المدة بالأيام<input class="search" id="khDays" type="number" min="1" max="365" value="30"></label>' +
        '<label>تبدأ من<input class="search" id="khStart" type="date" value="' + t + '"></label>' +
        '<label>وقت التذكير<input class="search" id="khRem" type="time" value="20:00"></label></div>' +
        '<div class="qtools"><button class="chip" id="khGo" type="button">ابدأ الختمة</button></div>' +
        '<div class="kh-l" id="khPrev"></div>' +
        '<div class="kh-l">المصحف ٦٠٤ صفحة. الصفحات اليومية = ٦٠٤ ÷ عدد الأيام.</div></section>';
    } else {
      const read = k.read || 0, pct = Math.round(read * 100 / PAGES), tg = targetFor(k, t);
      const end = addDays(k.start, k.days - 1), behind = Math.max(0, tg.from - 1 - read), late = t > end && read < PAGES;
      const todayDone = k.log.filter(x => x.d === t).reduce((a, x) => a + x.n, 0);
      const remDays = Math.max(1, diffDays(t, end) + 1), need = Math.ceil((PAGES - read) / remDays);
      html += '<section class="card"><div class="card-head"><h2>ختمتك</h2><button class="mini" id="khNew" type="button">ختمة جديدة</button></div>' +
        '<div style="font-size:22px;font-weight:700">' + arN(pct) + '٪ <small style="font-size:12px;color:var(--muted)">(' + arN(read) + ' من ' + arN(PAGES) + ' صفحة)</small></div>' +
        '<div class="kh-bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="kh-l">البداية: ' + arN(k.start) + ' • النهاية المتوقعة: ' + arN(end) + '<br>الورد اليومي: ' + arN(Math.ceil(PAGES / k.days)) + ' صفحة تقريبًا • المطلوب من النهارده عشان تخلص في ميعادك: ' + arN(need) + ' صفحة' +
        (late ? '<br><b>عدّى ميعاد الختمة. كمّل بمعدلك أو ابدأ ختمة جديدة.</b>' : (behind > 0 ? '<br>متأخر ' + arN(behind) + ' صفحة عن الخطة.' : '<br>ماشي على الخطة.')) +
        '<br>التتابع: ' + arN(streak(k)) + ' يوم' + (k.rem ? ' • التذكير ' + ltr(k.rem) : '') + '</div></section>' +
        '<section class="card"><div class="card-head"><h2>ورد النهارده</h2></div>' +
        '<div style="font-size:16px;font-weight:700">صفحة ' + arN(tg.from) + ' إلى ' + arN(tg.to) + '</div>' +
        '<div class="kh-l">قرأت النهارده: ' + arN(todayDone) + ' صفحة</div>' +
        '<div class="qtools"><button class="chip" id="khOpen" type="button">افتح صفحة ' + arN(Math.min(PAGES, Math.max(1, read + 1))) + '</button>' +
        '<button class="chip" id="khPlus" type="button">خلّصت ورد النهارده</button>' +
        '<button class="chip" id="khOne" type="button">+١ صفحة</button>' +
        '<button class="chip" id="khUndo" type="button">تراجع آخر تسجيل</button></div></section>';
    }
    const lg = d.log.slice(-8).reverse();
    html += '<section class="card"><div class="card-head"><h2>سجل الإنجاز</h2></div><div class="kh-l">' +
      (d.done.length ? 'ختمات مكتملة: ' + arN(d.done.length) + ' (' + d.done.map(x => ltr(x.end)).join('، ') + ')<br>' : '') +
      (lg.length ? lg.map(x => ltr(x.d) + ': ' + arN(x.n) + ' صفحة').join('<br>') : 'لسه مفيش تسجيل.') + '</div></section>';
    body.innerHTML = html;
    const go = $('khGo');
    if (go) {
      const last = d.done[d.done.length - 1]; if (last) $('khPrev').textContent = 'آخر ختمة خلصت: ' + ltr(last.end);
      go.onclick = () => {
        const days = parseInt($('khDays').value, 10), start = $('khStart').value || today();
        if (!(days >= 1 && days <= 365)) { say('المدة لازم تبقى بين ١ و٣٦٥ يوم', true); return; }
        d.cur = { start, days, read: 0, rem: $('khRem').value || '', log: [] }; saveK(d); say('بدأت الختمة'); renderKhatma();
      };
      return;
    }
    $('khNew').onclick = () => { if (!confirm('هتقفل الختمة الحالية وتبدأ جديدة؟ سجل الإنجاز بيفضل محفوظ.')) return; d.cur = null; saveK(d); renderKhatma(); };
    const add = (n) => {
      const kk = d.cur; n = Math.max(0, Math.min(n, PAGES - kk.read)); if (!n) { say('الختمة خلصت'); return; }
      kk.read += n; const e = d.log.find(x => x.d === today()); if (e) e.n += n; else d.log.push({ d: today(), n });
      kk.log.push({ d: today(), n });
      if (kk.read >= PAGES) { d.done.push({ start: kk.start, end: today() }); d.cur = null; say('ما شاء الله، ختمت القرآن. تقبّل الله منك'); }
      saveK(d); renderKhatma();
    };
    $('khPlus').onclick = () => { const tg = targetFor(d.cur, today()); const already = d.cur.log.filter(x => x.d === today()).reduce((a, x) => a + x.n, 0); add(Math.max(1, (tg.to - tg.from + 1) - already)); };
    $('khOne').onclick = () => add(1);
    $('khUndo').onclick = () => {
      const kk = d.cur, l = kk.log.pop(); if (!l) { say('مفيش تسجيل تتراجع عنه'); return; }
      kk.read = Math.max(0, kk.read - l.n); const e = d.log.find(x => x.d === l.d); if (e) { e.n -= l.n; if (e.n <= 0) d.log.splice(d.log.indexOf(e), 1); }
      saveK(d); renderKhatma();
    };
    $('khOpen').onclick = () => { const p = Math.min(PAGES, Math.max(1, d.cur.read + 1)); switchTab('read'); if (window.renderPage) renderPage(p); };
  }
  // تذكير الورد: بيظهر طالما الموقع مفتوح (بدون إشعارات خلفية ولا سيرفر)
  setInterval(() => {
    try {
      const k = loadK().cur; if (!k || !k.rem) return;
      const n = new Date(), hm = pad(n.getHours()) + ':' + pad(n.getMinutes());
      if (hm !== k.rem || localStorage.getItem('khatma_rem_shown') === today()) return;
      localStorage.setItem('khatma_rem_shown', today());
      const done = k.log.some(x => x.d === today()); if (!done) say('وقت وردك اليومي من القرآن');
    } catch (e) {}
  }, 30000);

  /* ================= 3) حاسبة الزكاة ================= */
  const ZK = 'zakat_v1';
  function renderZakat(){
    const z = readJSON(ZK, {}), v = (k) => z[k] == null ? '' : z[k];
    $('islBody').innerHTML =
      '<style>.zk-f{display:grid;grid-template-columns:1fr 1fr;gap:8px}.zk-f label{font-size:12px;color:var(--muted);display:flex;flex-direction:column;gap:4px}.zk-res{font-size:13px;line-height:2}.zk-res b{color:var(--accent-ink,var(--accent))}</style>' +
      '<section class="card"><div class="card-head"><h2>حاسبة الزكاة</h2></div>' +
      '<div class="zk-f">' +
      '<label>أسعار اليوم: جرام الذهب عيار ٢٤<input class="search" id="zGP" type="number" min="0" inputmode="decimal" value="' + v('gp') + '"></label>' +
      '<label>أسعار اليوم: جرام الفضة<input class="search" id="zSP" type="number" min="0" inputmode="decimal" value="' + v('sp') + '"></label>' +
      '<label>نقد وأرصدة بنكية<input class="search" id="zCash" type="number" min="0" inputmode="decimal" value="' + v('cash') + '"></label>' +
      '<label>ذهب (جرام عيار ٢٤ مكافئ)<input class="search" id="zGold" type="number" min="0" inputmode="decimal" value="' + v('gold') + '"></label>' +
      '<label>فضة (جرام)<input class="search" id="zSil" type="number" min="0" inputmode="decimal" value="' + v('sil') + '"></label>' +
      '<label>عروض تجارة (قيمتها)<input class="search" id="zTrade" type="number" min="0" inputmode="decimal" value="' + v('trade') + '"></label>' +
      '<label>ديون مستحقة عليك حالًا<input class="search" id="zDebt" type="number" min="0" inputmode="decimal" value="' + v('debt') + '"></label>' +
      '<label>النصاب بيتحسب على<select class="search" id="zBasis"><option value="gold">الذهب (٨٥ جرام)</option><option value="silver">الفضة (٥٩٥ جرام)</option></select></label></div>' +
      '<div class="qtools"><button class="chip" id="zCalc" type="button">احسب</button><button class="chip" id="zClear" type="button">مسح</button></div></section>' +
      '<section class="card"><div class="card-head"><h2>النتيجة</h2></div><div class="zk-res" id="zRes">أدخل البيانات واضغط احسب.</div></section>' +
      '<section class="card"><div class="zk-res" style="font-size:12px;color:var(--muted)">تنبيه: ده حساب تقريبي للمساعدة. أسعار الذهب والفضة بتدخلها إنت (الموقع مش بيجيبها من مصدر)، عشان مفيش رقم هنا غير اللي تتأكد منه. النصاب المعتمد عند الجمهور: ٨٥ جرام ذهب عيار ٢٤ أو ٥٩٥ جرام فضة، والزكاة ٢٫٥٪ بعد مرور سنة هجرية (حول) على المال. للتفاصيل (دين، أصول، معاملات خاصة) راجع دار الإفتاء أو عالم موثوق.</div></section>';
    $('zBasis').value = z.basis || 'gold';
    const num = (id) => { const x = parseFloat($(id).value); return isFinite(x) && x > 0 ? x : 0; };
    const save = () => writeJSON(ZK, { gp: $('zGP').value, sp: $('zSP').value, cash: $('zCash').value, gold: $('zGold').value, sil: $('zSil').value, trade: $('zTrade').value, debt: $('zDebt').value, basis: $('zBasis').value });
    const fmt = (n) => arN(Math.round(n * 100) / 100);
    $('zCalc').onclick = () => {
      save();
      const gp = num('zGP'), sp = num('zSP'), basis = $('zBasis').value;
      const price = basis === 'gold' ? gp : sp, grams = basis === 'gold' ? 85 : 595;
      if (!price) { say('أدخل سعر جرام ' + (basis === 'gold' ? 'الذهب' : 'الفضة') + ' الأول', true); return; }
      const total = num('zCash') + num('zGold') * gp + num('zSil') * sp + num('zTrade') - num('zDebt');
      const nisab = grams * price;
      if ((num('zGold') && !gp) || (num('zSil') && !sp)) { say('أدخل سعر الجرام للمعدن اللي معاك', true); return; }
      $('zRes').innerHTML = 'إجمالي المال الخاضع: <b>' + fmt(total) + '</b><br>النصاب (' + arN(grams) + ' جرام): <b>' + fmt(nisab) + '</b><br>' +
        (total >= nisab ? 'بلغ النصاب. الزكاة ٢٫٥٪ = <b>' + fmt(total * 0.025) + '</b><br><small>بشرط مرور حول هجري كامل على المال.</small>' : 'لم يبلغ النصاب، فلا زكاة عليك الآن.');
    };
    $('zClear').onclick = () => { localStorage.removeItem(ZK); renderZakat(); };
  }

  /* ================= 4) مسبحة متقدمة ================= */
  const TK = 'tasbeeh_adv_v1';
  const PRESET = ['سُبْحَانَ اللَّهِ', 'الْحَمْدُ لِلَّهِ', 'اللَّهُ أَكْبَرُ', 'لَا إِلَهَ إِلَّا اللَّهُ', 'أَسْتَغْفِرُ اللَّهَ', 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ'];
  const loadT = () => { const d = readJSON(TK, null); return d && d.items ? d : { items: PRESET.map(t => ({ t, n: 0, goal: 100, total: 0 })), cur: 0, log: {} }; };
  function renderTasbeeh(){
    const d = loadT(), it = d.items[d.cur] || d.items[0], t = today(), tod = d.log[t] || 0;
    $('islBody').innerHTML =
      '<style>.tb2-c{width:170px;height:170px;border-radius:50%;margin:12px auto;border:1px solid var(--line);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--accent) 14%,transparent),transparent 70%);user-select:none;-webkit-user-select:none;touch-action:manipulation}.tb2-c b{font-size:44px;color:var(--accent-ink,var(--accent))}.tb2-c small{color:var(--muted)}</style>' +
      '<section class="card"><div class="card-head"><h2>مسبحة متقدمة</h2><button class="mini" id="tb2Reset" type="button">تصفير العدّاد</button></div>' +
      '<div class="qtools" id="tb2Pick" style="justify-content:center"></div>' +
      '<div style="text-align:center;font-size:20px;line-height:2" id="tb2Text"></div>' +
      '<div class="tb2-c" id="tb2Circle" role="button" tabindex="0" aria-label="اضغط للتسبيح"><b id="tb2N" aria-live="polite"></b><small id="tb2G"></small></div>' +
      '<div class="qtools" style="justify-content:center"><button class="chip" id="tb2Undo" type="button">−١</button><button class="chip" id="tb2Goal" type="button">تغيير الهدف</button><button class="chip" id="tb2Vib" type="button"></button></div>' +
      '<div class="isl-note" style="font-size:12px;color:var(--muted);margin-top:10px;text-align:center" id="tb2Stat"></div></section>' +
      '<section class="card"><div class="card-head"><h2>ذكر مخصص</h2></div><div class="nav2" style="grid-template-columns:2fr 1fr"><input class="search" id="tb2New" placeholder="اكتب الذكر" aria-label="الذكر"><input class="search" id="tb2NewG" type="number" min="1" value="100" aria-label="الهدف"></div><div class="qtools"><button class="chip" id="tb2Add" type="button">أضف</button></div></section>';
    const vib = readJSON('prefs_tb2_vib', true);
    const upd = () => {
      $('tb2Pick').innerHTML = d.items.map((x, i) => '<button class="chip' + (i === d.cur ? ' on' : '') + '" data-i="' + i + '" type="button"' + (i === d.cur ? ' style="border-color:var(--accent)"' : '') + '>' + esc(x.t.length > 16 ? x.t.slice(0, 16) + '…' : x.t) + '</button>').join('');
      $('tb2Text').textContent = it.t; $('tb2N').textContent = arN(it.n); $('tb2G').textContent = 'من ' + arN(it.goal);
      $('tb2Vib').textContent = vib ? 'الاهتزاز: شغّال' : 'الاهتزاز: مقفول';
      $('tb2Stat').textContent = 'الإجمالي لهذا الذكر: ' + arN(it.total) + ' • تسبيح النهارده: ' + arN(d.log[t] || 0);
    };
    const save = () => writeJSON(TK, d);
    const tap = () => { it.n++; it.total++; d.log[t] = (d.log[t] || 0) + 1; if (it.n === it.goal) { try { if (vib && navigator.vibrate) navigator.vibrate([60, 40, 60]); } catch (e) {} say('وصلت الهدف: ' + arN(it.goal)); } else { try { if (vib && navigator.vibrate) navigator.vibrate(12); } catch (e) {} } save(); upd(); };
    $('tb2Circle').onclick = tap;
    $('tb2Circle').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } };
    $('tb2Undo').onclick = () => { if (it.n > 0) { it.n--; it.total = Math.max(0, it.total - 1); d.log[t] = Math.max(0, (d.log[t] || 0) - 1); save(); upd(); } };
    $('tb2Reset').onclick = () => { it.n = 0; save(); upd(); };
    $('tb2Goal').onclick = () => { const g = parseInt(prompt('الهدف الجديد', it.goal), 10); if (g >= 1 && g <= 100000) { it.goal = g; save(); upd(); } };
    $('tb2Vib').onclick = () => { writeJSON('prefs_tb2_vib', !vib); renderTasbeeh(); };
    $('tb2Pick').onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; d.cur = +b.dataset.i; save(); renderTasbeeh(); };
    $('tb2Add').onclick = () => { const txt = $('tb2New').value.trim(); if (!txt) return; d.items.push({ t: txt, n: 0, goal: Math.max(1, parseInt($('tb2NewG').value, 10) || 100), total: 0 }); d.cur = d.items.length - 1; save(); renderTasbeeh(); };
    upd();
  }

  /* ================= دخول من المزيد ================= */
  const more = $('moreView');
  if (more) {
    const sec = document.createElement('section'); sec.className = 'card';
    sec.innerHTML = '<div class="card-head"><h2>أدوات إسلامية</h2></div><div class="more-list">' +
      '<button class="more-item" data-isl="cal" type="button"><span>التقويم الهجري<small>تاريخ اليوم وتقويم الشهر</small></span><span aria-hidden="true">🗓</span></button>' +
      '<button class="more-item" data-isl="khatma" type="button"><span>الختمة والورد اليومي<small>خطة، تقدم، تتابع، سجل إنجاز</small></span><span aria-hidden="true">📖</span></button>' +
      '<button class="more-item" data-isl="zakat" type="button"><span>حاسبة الزكاة<small>بأسعارك إنت وبنصاب واضح</small></span><span aria-hidden="true">🧮</span></button>' +
      '<button class="more-item" data-isl="tasbeeh" type="button"><span>مسبحة متقدمة<small>أذكار وأهداف وإحصائية يومية</small></span><span aria-hidden="true">📿</span></button></div>';
    more.insertBefore(sec, more.children[2] || null);
    sec.addEventListener('click', (e) => { const b = e.target.closest('[data-isl]'); if (!b) return; tab = b.dataset.isl; calRef = null; switchTab('islam'); });
  }
})();
