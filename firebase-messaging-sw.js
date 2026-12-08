// Juned Tuition Classes: one service worker for (1) notifications from Firebase and (2) opening the app when the network is slow.
// Replace any older firebase-messaging-sw.js with this file.
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyDdhk5e7mfo-31La-OUkOEk86C-9gE3roQ",
  authDomain: "juned-tuition-classes.firebaseapp.com",
  projectId: "juned-tuition-classes",
  storageBucket: "juned-tuition-classes.firebasestorage.app",
  messagingSenderId: "434265085817",
  appId: "1:434265085817:web:540afdd1bf70358c0581a8"
});
const messaging = firebase.messaging();
messaging.onBackgroundMessage(async p => {
  const n = p.notification || {}, d = p.data || {}, title = n.title || d.title || "Juned Tuition Classes", body = n.body || d.body || "";
  // keep it in the notification list (same place the app reads from)
  try {
    const c = await caches.open("jtc-inbox"), key = new URL("./__inbox.json", self.registration.scope).href, r = await c.match(key), list = r ? await r.json() : [];
    if (!list.some(x => x.title === title && x.body === body && Math.abs(x.t - Date.now()) < 60000)) list.unshift({t: Date.now(), title, body});
    await c.put(key, new Response(JSON.stringify(list.slice(0, 30)), {headers: {"content-type": "application/json"}}));
  } catch (e) {}
  // tell any open window so the bell updates at once
  const cl = await clients.matchAll({type: "window", includeUncontrolled: true}); cl.forEach(w => w.postMessage({type: "jtc-push"}));
  // when the message has a "notification" part, Firebase already shows it, so only show it ourselves for data-only messages
  if (!p.notification) await self.registration.showNotification(title, {body, icon: "icon-192.png", badge: "icon-192.png"});
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({type: "window", includeUncontrolled: true}).then(l => l.length ? l[0].focus() : clients.openWindow("./")));
});

// Offline shell: network first, saved copy only when the network fails. Data calls (Firebase, AI) are never touched.
const CACHE = "jtc-shell-v1", SHELL = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.endsWith("firebase-messaging-sw.js")) return;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r).then(m => m || caches.match("./"))));
});
