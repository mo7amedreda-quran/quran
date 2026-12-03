/* player.js (v32): مشغّل جديد بأزرار تحكم واضحة: السابق، -١٠ث، تشغيل/إيقاف، +١٠ث، التالي، شريط تقدم بالوقت.
   بيستخدم نفس عنصر الصوت ونفس الأزرار القديمة (السرعة، التكرار، المؤقت، المشاركة، التحميل) من غير ما يغيّر وظيفتها. */
(function(){
  'use strict';
  const $ = (id) => document.getElementById(id);
  const au = $('audio'), pl = $('player');
  if (!au || !pl) return;
  const ctr = pl.querySelector('.pcontrols');
  const arN = (n) => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const fmt = (t) => { if (!isFinite(t) || t < 0) t = 0; t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return arN((h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0')); };

  const st = document.createElement('style');
  st.textContent =
    '#audio{display:none!important}' +
    '.pl-seek{display:flex;align-items:center;gap:8px;direction:ltr;margin:2px 0 6px}' +
    '.pl-seek span{font-size:11px;color:var(--muted);min-width:38px;text-align:center;font-variant-numeric:tabular-nums}' +
    '.pl-seek input{flex:1;height:22px;accent-color:var(--accent);margin:0;cursor:pointer}' +
    '.pl-tr{display:flex;align-items:center;justify-content:center;gap:10px;direction:ltr;margin:2px 0 6px}' +
    '.pl-b{width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--card);color:var(--ink);display:flex;align-items:center;justify-content:center;cursor:pointer;font-family:inherit;padding:0;position:relative}' +
    '.pl-b svg{width:20px;height:20px;fill:currentColor}' +
    '.pl-b small{position:absolute;font-size:8.5px;font-weight:700;bottom:7px}' +
    '.pl-b.big{width:54px;height:54px;background:var(--accent-btn,var(--accent));border-color:transparent;color:#fff}' +
    '.pl-b.big svg{width:26px;height:26px}' +
    '.pl-b:active{transform:scale(.94)}' +
    '.pl-b:disabled{opacity:.35}' +
    '.pl-more{display:none;gap:6px;flex-wrap:wrap;margin-top:6px;justify-content:center}.pl-more.show{display:flex}' +
    '.player .pcontrols{justify-content:center}' +
    '.player.compact .pl-seek{margin:0 0 2px}.player.compact .pl-b{width:34px;height:34px}.player.compact .pl-b.big{width:42px;height:42px}.player.compact .pl-tr{margin:0;gap:8px}.player.compact .pl-more{display:none!important}.player.compact .pl-b small{display:none}' +
    '@media(max-width:420px){.pl-tr{gap:7px}.pl-b{width:38px;height:38px}.pl-b.big{width:50px;height:50px}}';
  document.head.appendChild(st);

  const I = {
    prev: '<svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zM9.5 12L18 6v12z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M16 6h2v12h-2zM6 18V6l8.5 6z"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M12 5V2L7 6.5 12 11V8a5 5 0 1 1-5 5H5a7 7 0 1 0 7-8z"/></svg>',
    fwd: '<svg viewBox="0 0 24 24"><path d="M12 5V2l5 4.5L12 11V8a5 5 0 1 0 5 5h2a7 7 0 1 1-7-8z"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>'
  };
  const mk = (cls, html, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-b ' + cls; b.innerHTML = html; b.setAttribute('aria-label', label); return b; };

  const seekRow = document.createElement('div'); seekRow.className = 'pl-seek';
  const cur = document.createElement('span'), tot = document.createElement('span');
  const rng = document.createElement('input'); rng.type = 'range'; rng.min = 0; rng.max = 1000; rng.value = 0; rng.setAttribute('aria-label', 'موضع التشغيل');
  cur.textContent = fmt(0); tot.textContent = fmt(0);
  seekRow.append(cur, rng, tot);

  const tr = document.createElement('div'); tr.className = 'pl-tr';
  const bPrev = mk('', I.prev, 'السورة السابقة'), bBack = mk('', I.back + '<small>١٠</small>', 'رجوع ١٠ ثواني'), bPlay = mk('big', I.play, 'تشغيل'),
        bFwd = mk('', I.fwd + '<small>١٠</small>', 'تقديم ١٠ ثواني'), bNext = mk('', I.next, 'السورة التالية');
  tr.append(bPrev, bBack, bPlay, bFwd, bNext);

  const pstatus = pl.querySelector('.pstatus');
  pstatus.after(seekRow, tr);

  const moreBtn = document.createElement('button'); moreBtn.type = 'button'; moreBtn.className = 'pbtn'; moreBtn.textContent = 'المزيد ▾'; moreBtn.setAttribute('aria-expanded', 'false');
  const more = document.createElement('div'); more.className = 'pl-more';
  ['shareBtn', 'pImgBtn', 'pdlBtn'].forEach(id => { const b = $(id); if (b) more.appendChild(b); });
  ctr.appendChild(moreBtn);
  ctr.after(more);
  moreBtn.onclick = () => { const on = more.classList.toggle('show'); moreBtn.textContent = on ? 'أقل ▴' : 'المزيد ▾'; moreBtn.setAttribute('aria-expanded', on); };

  let dragging = false;
  const upd = () => {
    const d = au.duration, t = au.currentTime;
    cur.textContent = fmt(t); tot.textContent = isFinite(d) ? fmt(d) : fmt(0);
    if (!dragging) rng.value = isFinite(d) && d > 0 ? Math.round(t / d * 1000) : 0;
  };
  const icon = () => { const p = !au.paused && !au.ended; bPlay.innerHTML = p ? I.pause : I.play; bPlay.setAttribute('aria-label', p ? 'إيقاف مؤقت' : 'تشغيل'); };
  const nav = () => { const n = (typeof playingSurah !== 'undefined') ? playingSurah : null; bPrev.disabled = !(n && n > 1); bNext.disabled = !(n && n < 114); };
  ['timeupdate', 'durationchange', 'loadedmetadata', 'seeked'].forEach(e => au.addEventListener(e, upd));
  ['play', 'pause', 'ended', 'playing', 'emptied', 'loadstart'].forEach(e => au.addEventListener(e, () => { icon(); nav(); upd(); }));
  rng.addEventListener('input', () => { dragging = true; if (isFinite(au.duration)) cur.textContent = fmt(rng.value / 1000 * au.duration); });
  rng.addEventListener('change', () => { if (isFinite(au.duration)) au.currentTime = rng.value / 1000 * au.duration; dragging = false; upd(); });
  bPlay.onclick = () => { if (!au.src) return; if (au.paused) au.play().catch(() => {}); else au.pause(); };
  const skip = (d) => { if (isFinite(au.duration)) au.currentTime = Math.max(0, Math.min(au.duration, au.currentTime + d)); else au.currentTime = Math.max(0, au.currentTime + d); };
  bBack.onclick = () => skip(-10); bFwd.onclick = () => skip(10);
  const prevSurah = () => { if (au.currentTime > 3 || playingSurah <= 1) { au.currentTime = 0; return; } play(playingSurah - 1); };
  const nextSurah = () => { if (playingSurah !== null && playingSurah < 114) play(playingSurah + 1); };
  bPrev.onclick = prevSurah; bNext.onclick = nextSurah;

  const setMS = () => {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('previoustrack', prevSurah);
      navigator.mediaSession.setActionHandler('nexttrack', nextSurah);
      navigator.mediaSession.setActionHandler('seekbackward', () => skip(-10));
      navigator.mediaSession.setActionHandler('seekforward', () => skip(10));
      navigator.mediaSession.setActionHandler('seekto', (d) => { if (d && typeof d.seekTime === 'number') au.currentTime = d.seekTime; });
    } catch (e) {}
  };
  au.addEventListener('play', setMS); setMS();
  icon(); nav(); upd();
})();
