// Service worker: تخزين واجهة الموقع للعمل بدون نت + تحميل السور كتنزيل متصفح فوري.
const CACHE = 'quran-ui-v32';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './quran-data.js', './asbab.json', './azkar.js', './features.js', './phase5.js', './player.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(ASSETS.map((a) => c.add(new Request(a, { cache: 'reload' }))))));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  const sameOrigin = u.origin === location.origin;

  // مسار التحميل: نجيب السورة من سيرفر الصوت ونرجعها كتنزيل باسم واضح
  if (sameOrigin && /\/dl$/.test(u.pathname)) {
    e.respondWith((async () => {
      const src = u.searchParams.get('u');
      const name = u.searchParams.get('n') || 'quran.mp3';
      try {
        const resp = await fetch(src);
        if (!resp.ok || !resp.body) return Response.redirect(src, 302);
        const headers = new Headers();
        headers.set('Content-Type', 'audio/mpeg');
        const len = resp.headers.get('content-length');
        if (len) headers.set('Content-Length', len);
        headers.set('Content-Disposition', "attachment; filename*=UTF-8''" + encodeURIComponent(name));
        return new Response(resp.body, { status: 200, headers });
      } catch (err) {
        return Response.redirect(src, 302);
      }
    })());
    return;
  }

  const fonts = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !fonts) return; // الصوت وغيره: من الشبكة مباشرة

  // صفحات الموقع نفسها: الشبكة أولًا عشان التحديثات تظهر فورًا، والكاش احتياطي بدون نت
  if (e.request.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname) || /\.(js|json)$/.test(u.pathname)) {
    e.respondWith(
      fetch(e.request).then((resp) => {
        const copy = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return resp;
      }).catch(() => caches.match(e.request).then((c) => c || caches.match('./')))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then((cached) =>
      cached ||
      fetch(e.request).then((resp) => {
        const copy = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return resp;
      })
    )
  );
});
