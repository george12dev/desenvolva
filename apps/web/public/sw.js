/* Service worker do DESENVOLVA: guarda a casca do app para abrir sem internet e mostra os lembretes.
   Também guarda os áudios da voz guiada já ouvidos (ou baixados ao abrir uma prática).
   Os dados vêm da API; a última cópia fica no localStorage e as ações feitas offline vão para uma fila. */
const CACHE = "desenvolva-v2";
const SHELL = ["/", "/treinar/", "/biblioteca/", "/evolucao/", "/perfil/", "/entrar/", "/manifest.webmanifest", "/icons/icon.svg", "/icons/icon-192.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("/"))));
    return;
  }
  // Áudios da voz guiada: o nome muda quando o texto muda, então o que está guardado vale para sempre.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/voz/")) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })));
  }
});

/* Lembretes (Web Push) */
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "DESENVOLVA", {
    body: d.body || "Seu próximo passo está te esperando, quando quiser.",
    icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", tag: d.tag || "lembrete", data: { url: d.url || "/" }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    const open = list.find(c => new URL(c.url).origin === location.origin);
    return open ? open.focus().then(c => c.navigate(url)) : self.clients.openWindow(url);
  }));
});
