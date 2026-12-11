// Service worker: يحفظ التطبيق والخطوط للعمل أوفلاين.
// الصوت والنصوص يتولى التطبيق نفسه تخزينها، فلا نتدخل فيها.
const V = 'quran-shell-v1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('quran-shell-') && k !== V).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);

  // صفحة التطبيق: الشبكة أولاً، وعند انقطاع النت من الكاش
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r).then((res) => {
        const copy = res.clone();
        caches.open(V).then((c) => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // ملفات الموقع نفسه + الخطوط: كاش أولاً
  if (u.origin === location.origin || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.match(r).then((hit) => hit || fetch(r).then((res) => {
        if (res && (res.status === 200 || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(V).then((c) => c.put(r, copy));
        }
        return res;
      }))
    );
  }
  // أي شيء آخر (الصوت وواجهات القرآن) يمر عادي
});
