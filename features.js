/* features.js (v26): الحفظ والمراجعة + مكتبة الأذكار الموسعة + النسخ الاحتياطي + قارئ مفضل.
   كل البيانات محلية (localStorage). بدون أي سيرفر. */
(function(){
  'use strict';
  const $ = (id) => document.getElementById(id);
  const arN = (n) => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => ymd(new Date());
  const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
  const say = (m, e) => { if (window.toast) window.toast(m, e); };
  const readJSON = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { say('مفيش مساحة تخزين كفاية على الجهاز', true); } };

  /* ---------- عروض إضافية في التنقل ---------- */
  window.EXTRA_VIEWS = (window.EXTRA_VIEWS || []).concat(['hifz']);
  window.EXTRA_TITLES = Object.assign(window.EXTRA_TITLES || {}, { hifz: 'الحفظ والمراجعة' });

  /* =====================================================
     1) الحفظ والمراجعة
     ===================================================== */
  const HK = 'hifz_v1';
  const BOX_DAYS = [1, 3, 7, 14, 30, 60];
  const load = () => { const d = readJSON(HK, null); return d && Array.isArray(d.items) ? d : { items: [], log: [] }; };
  const store = (d) => writeJSON(HK, d);
  const surahName = (s) => 'سورة ' + SURAHS[s - 1].ar;
  const rangeLabel = (it) => surahName(it.s) + ' — ' + (it.from === it.to ? 'آية ' + arN(it.from) : 'الآيات ' + arN(it.from) + '–' + arN(it.to));
  const count = (it) => it.to - it.from + 1;
  const logAdd = (d, k, n) => { const t = today(); let e = d.log.find(x => x.d === t && x.k === k); if (!e) { e = { d: t, k, n: 0 }; d.log.push(e); } e.n += n; if (d.log.length > 800) d.log = d.log.slice(-800); };

  function memorizedSet(d){
    const set = new Set();
    d.items.forEach(it => { const g = QDATA.surahs[it.s - 1].g; for (let a = it.from; a <= it.to; a++) set.add(g + a - 1); });
    return set;
  }

  const main = document.createElement('main');
  main.className = 'wrap view'; main.id = 'hifzView'; main.style.display = 'none';
  main.innerHTML =
    '<div class="adz-top"><button class="chip" id="hifzBack" type="button">رجوع</button></div>' +
    '<section class="card"><div class="card-head"><h2>تقدّم الحفظ</h2></div><div id="hifzSummary"></div></section>' +
    '<section class="card"><div class="card-head"><h2>سجّل محفوظ جديد</h2></div>' +
    '<div class="nav2" style="grid-template-columns:1.4fr 1fr 1fr">' +
    '<select class="search" id="hzSur" aria-label="السورة"></select>' +
    '<input class="search" id="hzFrom" type="number" min="1" placeholder="من آية" aria-label="من آية">' +
    '<input class="search" id="hzTo" type="number" min="1" placeholder="إلى آية" aria-label="إلى آية"></div>' +
    '<div class="qtools"><button class="chip" id="hzAdd" type="button">سجّل كمحفوظ جديد</button></div></section>' +
    '<section class="card"><div class="card-head"><h2>مراجعة النهارده</h2></div><div id="hzDue"></div></section>' +
    '<section class="card"><div class="card-head"><h2>كل المحفوظ</h2></div><div id="hzAll"></div></section>' +
    '<section class="card"><div class="card-head"><h2>إحصائيات</h2></div><div id="hzStats"></div></section>';
  document.body.insertBefore(main, $('moreView') ? $('moreView').nextSibling : null);

  const hzSur = $('hzSur');
  hzSur.innerHTML = SURAHS.map((s, i) => '<option value="' + (i + 1) + '">' + arN(i + 1) + '. سورة ' + s.ar + '</option>').join('');

  function dueList(d){ const t = today(); return d.items.filter(it => (it.due || t) <= t); }

  function renderHifz(){
    const d = load(), set = memorizedSet(d), total = 6236;
    const pct = (100 * set.size / total);
    $('hifzSummary').innerHTML =
      '<div class="tb-total" style="font-size:15px">' + arN(set.size) + ' آية من ' + arN(total) + ' (' + arN(pct.toFixed(1)) + '٪)</div>' +
      '<div class="adz-bar" style="margin:10px 0"><i style="width:' + pct + '%"></i></div>' +
      '<div class="muted" style="font-size:12.5px">مراجعة النهارده: ' + arN(dueList(d).length) + ' • محتاجة مراجعة: ' + arN(d.items.filter(i => i.flag).length) + '</div>';

    const due = dueList(d);
    $('hzDue').innerHTML = due.length ? due.map(it =>
      '<div class="hz-item" data-id="' + it.id + '"><div class="qn" style="font-weight:700">' + esc(rangeLabel(it)) + (it.flag ? ' ⚑' : '') + '</div>' +
      '<div class="qtools">' +
      '<button class="chip" data-a="listen" type="button">استماع ×٣</button>' +
      '<button class="chip" data-a="open" type="button">افتح بالمصحف</button>' +
      '<button class="chip" data-a="good" type="button">راجعتها ✓</button>' +
      '<button class="chip" data-a="hard" type="button">محتاجة مراجعة</button></div></div>').join('')
      : '<div class="empty" style="display:block">' + (d.items.length ? 'مفيش مراجعة مستحقة النهارده. 🎉' : 'سجّل أول محفوظ علشان يتجدول للمراجعة.') + '</div>';

    $('hzAll').innerHTML = d.items.length ? d.items.slice().sort((a, b) => a.s - b.s || a.from - b.from).map(it =>
      '<div class="qrow" data-id="' + it.id + '"><span class="qn">' + esc(rangeLabel(it)) + '<small style="display:block;color:var(--muted);font-weight:500">المراجعة الجاية: ' + esc(it.due || today()) + ' • مستوى ' + arN((it.box || 0) + 1) + '</small></span>' +
      '<button class="mini" data-a="flag" type="button" aria-label="علّم للمراجعة">' + (it.flag ? '⚑' : '⚐') + '</button>' +
      '<button class="mini" data-a="del" type="button" aria-label="حذف">✕</button></div>').join('')
      : '<div class="empty" style="display:block">لسه مفيش محفوظ مسجّل.</div>';

    // إحصائيات
    const days = []; for (let i = 6; i >= 0; i--) days.push(addDays(today(), -i));
    const sum = (k, from) => d.log.filter(x => x.k === k && x.d >= from).reduce((a, b) => a + b.n, 0);
    const mx = Math.max(1, ...days.map(x => d.log.filter(l => l.d === x).reduce((a, b) => a + b.n, 0)));
    $('hzStats').innerHTML =
      '<div style="display:flex; gap:6px; align-items:flex-end; height:80px; margin-bottom:6px">' + days.map(x => {
        const nw = d.log.filter(l => l.d === x && l.k === 'new').reduce((a, b) => a + b.n, 0);
        const rv = d.log.filter(l => l.d === x && l.k === 'rev').reduce((a, b) => a + b.n, 0);
        return '<div style="flex:1; text-align:center; font-size:10px; color:var(--muted)"><div style="height:62px; display:flex; flex-direction:column-reverse; gap:1px">' +
          '<i style="display:block; background:var(--accent); height:' + (62 * nw / mx) + 'px; border-radius:3px" title="جديد"></i>' +
          '<i style="display:block; background:var(--line); height:' + (62 * rv / mx) + 'px; border-radius:3px" title="مراجعة"></i></div>' + arN(x.slice(8)) + '</div>';
      }).join('') + '</div>' +
      '<div class="muted" style="font-size:12.5px; line-height:2">الذهبي = حفظ جديد • الرمادي = مراجعة<br>آخر ٧ أيام: ' + arN(sum('new', addDays(today(), -6))) + ' آية جديدة، ' + arN(sum('rev', addDays(today(), -6))) + ' آية مراجعة<br>آخر ٣٠ يوم: ' + arN(sum('new', addDays(today(), -29))) + ' آية جديدة، ' + arN(sum('rev', addDays(today(), -29))) + ' آية مراجعة</div>';

    main.querySelectorAll('#hzDue .hz-item').forEach(el => el.querySelectorAll('button').forEach(b => b.onclick = () => dueAction(+el.dataset.id, b.dataset.a)));
    main.querySelectorAll('#hzAll .qrow').forEach(el => el.querySelectorAll('button').forEach(b => b.onclick = () => allAction(+el.dataset.id, b.dataset.a)));
  }

  function dueAction(id, a){
    const d = load(), it = d.items.find(x => x.id === id); if (!it) return;
    if (a === 'listen') {
      if (typeof audio !== 'undefined') audio.pause();
      rangeFrom = it.from; rangeTo = it.to;
      playAyah(it.s, it.from, 'range', 3);
      say('بيتشغل ' + rangeLabel(it) + ' ×٣. اضغط تاني على أي تاب مصحف لإيقافه.');
      return;
    }
    if (a === 'open') { switchTab('read'); openAyah(it.s, it.from); return; }
    if (a === 'good') { it.box = Math.min((it.box || 0) + 1, BOX_DAYS.length - 1); it.due = addDays(today(), BOX_DAYS[it.box]); it.flag = false; it.last = today(); logAdd(d, 'rev', count(it)); say('تمام. المراجعة الجاية بعد ' + arN(BOX_DAYS[it.box]) + ' يوم'); }
    if (a === 'hard') { it.box = 0; it.due = addDays(today(), 1); it.flag = true; it.last = today(); logAdd(d, 'rev', count(it)); say('اتعلّمت للمراجعة بكرة'); }
    store(d); renderHifz();
  }
  function allAction(id, a){
    const d = load(), it = d.items.find(x => x.id === id); if (!it) return;
    if (a === 'flag') { it.flag = !it.flag; if (it.flag) it.due = today(); }
    if (a === 'del') { if (!confirm('حذف ' + rangeLabel(it) + ' من المحفوظ؟')) return; d.items = d.items.filter(x => x.id !== id); }
    store(d); renderHifz();
  }
  $('hzAdd').onclick = () => {
    const s = +hzSur.value, max = QDATA.surahs[s - 1].a.length;
    let from = parseInt($('hzFrom').value, 10) || 1, to = parseInt($('hzTo').value, 10) || from;
    if (from > to) { const t = from; from = to; to = t; }
    if (from < 1 || to > max) { say(surahName(s) + ' فيها ' + arN(max) + ' آية بس', true); return; }
    const d = load();
    if (d.items.some(x => x.s === s && x.from === from && x.to === to)) { say('المقطع ده مسجّل بالفعل', true); return; }
    d.items.push({ id: Date.now(), s, from, to, added: today(), box: 0, due: addDays(today(), 1), flag: false, last: null });
    logAdd(d, 'new', to - from + 1);
    store(d); renderHifz(); say('اتسجّل. أول مراجعة بكرة');
  };
  $('hifzBack').onclick = () => switchTab('more');
  window.initHifz = renderHifz;
  const _sw = window.switchTab;
  // (التبديل نفسه معمول في switchTab: يستدعي initHifz لو موجودة)

  /* =====================================================
     2) مكتبة الأذكار الموسعة (بدون تغيير أي نص مأثور)
     ===================================================== */
  const A = window.AZKAR;
  if (A && Array.isArray(A.more) && Array.isArray(A.main)) {
    const byId = {}; A.more.forEach(c => { byId[c.id] = c; });
    const merge = (id, title, sub, color, ids) => {
      const items = [];
      ids.forEach(mid => { const c = byId[mid]; if (!c) return; c.items.forEach(it => items.push({ t: it.t, c: it.c, r: c.title + (it.r ? ' — ' + it.r : '') })); });
      return { id, title, sub, icon: 'beads', color, items };
    };
    const rng = (a, b) => { const o = []; for (let i = a; i <= b; i++) o.push('m' + i); return o; };
    const mosque = merge('mosque', 'المسجد والصلاة', 'من الخروج للمسجد لحد التشهد', '#8fd3a8', rng(10, 22));
    mosque.icon = 'mosque';
    const food = merge('food', 'الطعام والصيام', 'قبل الأكل وبعده والإفطار', '#f2a97a', ['m63', 'm64', 'm65', 'm62', 'm67']);
    const travel = merge('travel', 'السفر', 'الركوب والمسافر والرجوع', '#7fd0e0', rng(89, 99));

    // أدعية قرآنية: النص من نص المصحف نفسه، والمصدر سورة:آية
    const QD = [[2,127],[2,128],[2,201],[2,250],[2,286],[3,8],[3,16],[3,147],[3,193],[3,194],[7,23],[10,85],[10,86],[14,40],[14,41],[17,24],[17,80],[18,10],[20,25],[20,26],[20,27],[20,28],[21,83],[21,87],[23,97],[23,98],[23,118],[25,74],[28,24],[46,15],[59,10],[60,5],[66,8],[71,28]];
    const quranDuas = { id: 'quranDuas', title: 'أدعية قرآنية', sub: 'آيات الدعاء بنصها', icon: 'beads', color: '#c9a7ff', items: QD.map(([s, a]) => ({ t: QDATA.surahs[s - 1].a[a - 1], c: 1, r: 'القرآن الكريم — سورة ' + SURAHS[s - 1].ar + '، آية ' + arN(a) })) };

    // المفضلة
    const FK = 'adz_favs';
    const favCat = { id: 'favz', title: 'المفضلة', sub: 'أذكارك المحفوظة', icon: 'beads', color: '#f08fb0', items: [] };
    const allCats = () => A.main.concat(A.more);
    const rebuildFavs = () => {
      const keys = readJSON(FK, []); favCat.items = [];
      keys.forEach(k => { const [cid, i] = k.split(':'); const c = allCats().find(x => x.id === cid); const it = c && c.items[+i]; if (it) favCat.items.push({ t: it.t, c: it.c, r: c.title + (it.r ? ' — ' + it.r : '') }); });
    };
    // إدراج بعد "بعد الصلاة" مع إبقاء الرقية في الآخر
    const idx = A.main.findIndex(c => c.id === 'ruqyah');
    A.main.splice(idx < 0 ? A.main.length : idx, 0, mosque, food, travel, quranDuas);
    A.main.push(favCat);
    const h = document.querySelector('#adzHome .section-label'); if (h) h.textContent = 'أدعية نبوية وأذكار متنوعة (حصن المسلم)';

    const origInit = window.initAdhkar;
    window.initAdhkar = function(){ rebuildFavs(); if (origInit) origInit(); };

    // أزرار المفضلة والمشاركة على كل ذكر
    const list = $('adzList');
    if (list) {
      const decorate = () => {
        const favs = readJSON(FK, []);
        list.querySelectorAll('.zekr').forEach(card => {
          if (card.querySelector('.zk-tools')) return;
          const tap = card.querySelector('.zekr-tap'); if (!tap) return;
          const k = tap.dataset.k, text = card.querySelector('.zekr-text').textContent, ref = (card.querySelector('.zekr-ref') || {}).textContent || '';
          const isFavCat = k.indexOf('favz:') === 0;
          const bar = document.createElement('div'); bar.className = 'zk-tools'; bar.style.cssText = 'display:flex; gap:8px; margin-top:8px';
          const fav = document.createElement('button'); fav.type = 'button'; fav.className = 'mini';
          const setFav = () => { fav.textContent = favs.includes(k) ? '★ في المفضلة' : '☆ مفضلة'; fav.setAttribute('aria-label', 'مفضلة'); };
          setFav();
          fav.onclick = () => {
            if (isFavCat) { say('الحذف من المفضلة بيتم من التصنيف الأصلي'); return; }
            const cur = readJSON(FK, []); const i = cur.indexOf(k);
            if (i >= 0) cur.splice(i, 1); else cur.push(k);
            writeJSON(FK, cur); rebuildFavs(); favs.length = 0; cur.forEach(x => favs.push(x)); setFav(); say(i >= 0 ? 'اتشال من المفضلة' : 'اتضاف للمفضلة');
          };
          const sh = document.createElement('button'); sh.type = 'button'; sh.className = 'mini'; sh.textContent = 'مشاركة'; sh.setAttribute('aria-label', 'مشاركة الذكر');
          sh.onclick = async () => {
            const msg = text + (ref ? '\n— ' + ref : '');
            try { if (navigator.share) { await navigator.share({ text: msg }); return; } } catch (e) { return; }
            try { await navigator.clipboard.writeText(msg); say('اتنسخ الذكر'); } catch (e) { say('تعذر النسخ', true); }
          };
          bar.appendChild(fav); bar.appendChild(sh);
          card.appendChild(bar);
        });
      };
      new MutationObserver(decorate).observe(list, { childList: true });
    }
  }

  /* =====================================================
     3) المزيد: الحفظ + نسخة احتياطية
     ===================================================== */
  const more = $('moreView');
  if (more) {
    const sec = document.createElement('section'); sec.className = 'card';
    sec.innerHTML = '<div class="card-head"><h2>أدواتي</h2></div><div class="more-list">' +
      '<button class="more-item" id="moreHifz" type="button"><span>الحفظ والمراجعة<small>سجّل محفوظك وجدول المراجعة والإحصائيات</small></span><span aria-hidden="true">🧠</span></button>' +
      '<button class="more-item" id="moreFavRec" type="button"><span>قارئي المفضل<small id="favRecSub"></small></span><span aria-hidden="true">★</span></button></div>';
    more.insertBefore(sec, more.children[1] || null);
    const bk = document.createElement('section'); bk.className = 'card';
    bk.innerHTML = '<div class="card-head"><h2>نسخة احتياطية</h2></div><div class="more-list">' +
      '<button class="more-item" id="bkExport" type="button"><span>تصدير بياناتي<small>ملف JSON فيه المفضلة والعلامات والحفظ والتقدم</small></span><span aria-hidden="true">⬆</span></button>' +
      '<button class="more-item" id="bkImport" type="button"><span>استعادة من ملف<small>بيستبدل البيانات الحالية بالنسخة اللي تختارها</small></span><span aria-hidden="true">⬇</span></button>' +
      '<input type="file" id="bkFile" accept="application/json,.json" style="display:none"></div>';
    more.appendChild(bk);

    $('moreHifz').onclick = () => switchTab('hifz');
    const favRecSub = () => { const i = state.favRec; $('favRecSub').textContent = (typeof i === 'number' && RECITERS[i]) ? 'المفضل: ' + RECITERS[i].name + ' — اضغط لتعيين القارئ الحالي (' + RECITERS[state.r].name + ') أو تشغيل المفضل' : 'اضغط لتعيين القارئ الحالي (' + RECITERS[state.r].name + ') كمفضل'; };
    $('moreFavRec').onclick = () => {
      if (typeof state.favRec === 'number' && RECITERS[state.favRec] && state.favRec !== state.r) { state.r = state.favRec; save(); renderReciters(); renderSurahs(); say('اتحوّل للقارئ المفضل'); }
      else { state.favRec = state.r; save(); say('اتعيّن مفضل: ' + RECITERS[state.r].name); }
      favRecSub();
    };
    const oi = window.initMore; window.initMore = function(){ if (oi) oi(); favRecSub(); };

    const OK = /^(quran_|azkar_prog_|tasbeeh_|hifz_|adz_|wird_|khatma_|zakat_|hadith_|prefs_)/;
    $('bkExport').onclick = () => {
      const data = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (OK.test(k)) data[k] = localStorage.getItem(k); }
      const blob = new Blob([JSON.stringify({ app: 'quran-site', v: 1, exported: new Date().toISOString(), data }, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'quran-backup-' + today() + '.json';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      say('اتصدّرت بياناتك (' + arN(Object.keys(data).length) + ' عنصر)');
    };
    $('bkImport').onclick = () => $('bkFile').click();
    $('bkFile').onchange = async () => {
      const f = $('bkFile').files[0]; $('bkFile').value = ''; if (!f) return;
      try {
        const j = JSON.parse(await f.text());
        if (!j || j.app !== 'quran-site' || typeof j.data !== 'object') throw new Error('bad');
        const keys = Object.keys(j.data).filter(k => OK.test(k) && typeof j.data[k] === 'string');
        if (!keys.length) throw new Error('empty');
        for (const k of keys) JSON.parse(j.data[k]);
        if (!confirm('هيتم استبدال بياناتك الحالية بـ ' + keys.length + ' عنصر من الملف. تكمل؟')) return;
        const old = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (OK.test(k)) old.push(k); }
        old.forEach(k => localStorage.removeItem(k));
        keys.forEach(k => localStorage.setItem(k, j.data[k]));
        say('اتستعادت البيانات. جارٍ إعادة التحميل…');
        setTimeout(() => location.reload(), 900);
      } catch (e) { say('الملف مش نسخة احتياطية صالحة من الموقع', true); }
    };
  }

  /* =====================================================
     4) صوت واحد في الوقت
     ===================================================== */
  if (window.playAyah) {
    const pa = window.playAyah;
    window.playAyah = function(){ try { audio.pause(); } catch (e) {} return pa.apply(this, arguments); };
  }
  if (typeof audio !== 'undefined') audio.addEventListener('play', () => { try { if (ayahPlaying) stopAyahAudio(); } catch (e) {} });
})();

/* ===== قراء إضافيين + المشغّل الجديد (v32): السيرفرات من mp3quran.net (اتأكدت إن السورة ١ و١١٤ بترد ٢٠٠ لكل قارئ) ===== */
(function(){
  try {
    const extra = [{"name": "محمد الطبلاوي", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/muhammad-tablawi/r1/"}, {"name": "محمد الطبلاوي", "style": "مجوّد", "server": "https://cdn.mp3quran.net/audio/muhammad-tablawi/r2/"}, {"name": "مصطفى إسماعيل", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/mustafa-ismail/r1/"}, {"name": "مصطفى إسماعيل", "style": "مجوّد", "server": "https://cdn.mp3quran.net/audio/mustafa-ismail/r2/"}, {"name": "محمود علي البنا", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/mahmoud-banna/r1/"}, {"name": "محمود علي البنا", "style": "مجوّد", "server": "https://cdn.mp3quran.net/audio/mahmoud-banna/r2/"}, {"name": "محمد جبريل", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/muhammad-jibreel/r1/"}, {"name": "محمد أيوب", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/muhammad-ayyub/r1/"}, {"name": "صلاح البدير", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/salah-budair/r1/"}, {"name": "علي جابر", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/ali-jaber/r1/"}, {"name": "عبدالله بصفر", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/abdullah-basfar/r1/"}, {"name": "خالد الجليل", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/khalid-jalil/r1/"}, {"name": "خالد القحطاني", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/khalid-qahtani/r1/"}, {"name": "وديع اليمني", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/wadee-yamani/r1/"}, {"name": "إبراهيم الأخضر", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/ibrahim-akhdar/r1/"}, {"name": "عبدالمحسن القاسم", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/abdulmohsen-qasim/r1/"}, {"name": "نبيل الرفاعي", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/nabil-rifai/r1/"}, {"name": "ياسر سلامة", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/yasser-salama/r1/"}, {"name": "محمد اللحيدان", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/"}, {"name": "عبدالرحمن العوسي", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/abdulrahman-oosi/r1/"}, {"name": "توفيق الصايغ", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/tawfeeq-sayegh/r1/"}, {"name": "منصور السالمي", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/mansour-salimi/r1/"}, {"name": "أحمد النفيس", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/"}, {"name": "عبدالرحمن الشحات", "style": "مرتل", "server": "https://cdn.mp3quran.net/audio/abdulrahman-shahat/r1/"}];
    if (typeof RECITERS !== 'undefined' && !RECITERS.some(r => r.server === extra[0].server)) {
      extra.forEach(r => RECITERS.push(r));
      if (typeof renderReciters === 'function') renderReciters();
    }
  } catch (e) {}
  const s = document.createElement('script'); s.src = 'player.js'; document.body.appendChild(s);
})();
