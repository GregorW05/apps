const CACHE = "tagwerk-20261226-umzug2";
const START = ["./", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "cover-512.png", "favicon.svg", "raetsel.js", "umzug.html", "umzug.js", "zeitung/heute.json"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(START))); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Seit 16.12.2026: Daten unter zeitung/ werden ohne ?t= gespeichert (die App hängt ?t= an, damit der GitHub-Zwischenspeicher nichts Altes
// liefert), ganze Mails (zeitung/post/) gar nicht. Kommt eine Daten-Antwort aus dem Speicher (kein Netz), trägt sie den Kopf X-Aus-Cache,
// die App zeigt dann "Stand HH:MM, keine Verbindung". Die Startseite als Ersatz nur noch für Seitenaufrufe, nie für fehlende Dateien.
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const daten = u.pathname.includes("/zeitung/"), merken = !u.pathname.includes("/zeitung/post/"), schluessel = daten ? u.origin + u.pathname : e.request;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok && merken) { const k = r.clone(); caches.open(CACHE).then(c => c.put(schluessel, k)); } return r; })
    .catch(() => caches.match(schluessel, { ignoreSearch: true }).then(r => {
      if (r && daten) return r.blob().then(b => { const h = new Headers(r.headers); h.set("X-Aus-Cache", "1"); return new Response(b, { status: r.status, statusText: r.statusText, headers: h }); });
      if (r) return r;
      return e.request.mode === "navigate" ? caches.match("./") : Response.error();
    })));
});
// Tipp auf die Auto-Mitteilung (Sperrbildschirm) öffnet die App auf Heute
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const ziel = new URL((e.notification.data && e.notification.data.url) || "./#heute", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => l.length ? l[0].focus() : self.clients.openWindow(ziel)));
});
