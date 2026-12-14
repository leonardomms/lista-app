/* Service worker da versão web (PWA). O build (vite.config.js) troca __VERSAO__ e __ARQUIVOS__.
   Só cuida dos arquivos do próprio app: os dados continuam no cache e na fila de src/dados.js. */
const CACHE = "lista-__VERSAO__";
const ARQUIVOS = __ARQUIVOS__;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("lista-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  /* a página: rede primeiro (pega a versão nova), cache quando offline */
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("./", {cacheName: CACHE})));
    return;
  }
  /* o resto tem hash no nome: cache primeiro */
  e.respondWith(caches.match(req, {cacheName: CACHE, ignoreVary: true}).then(r => r || fetch(req)));
});
