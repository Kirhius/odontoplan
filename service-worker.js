/* OdontoPlan - Service Worker
   Estrategia: o "casco" do app (index, manifest, icones) fica em cache para
   funcionar offline apos o primeiro carregamento. Navegacao: rede primeiro, cache
   como reserva. Demais arquivos: cache primeiro com atualizacao em segundo plano.
   Ao publicar uma nova versao, aumente CACHE_VERSION. */
const CACHE_VERSION = 'odontoplan-v4';
const ARQUIVOS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './bricolage-grotesque.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_VERSION).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE_VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => { const copia = res.clone(); caches.open(CACHE_VERSION).then((c) => c.put('./index.html', copia)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((emCache) => {
      const rede = fetch(req).then((res) => {
        if (res && res.status === 200) { const copia = res.clone(); caches.open(CACHE_VERSION).then((c) => c.put(req, copia)); }
        return res;
      }).catch(() => emCache);
      return emCache || rede;
    })
  );
});
