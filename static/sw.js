// Ağ öncelikli: veriler her zaman sunucudan gelir; bağlantı yoksa kısa bir uyarı gösterilir.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<body style="font-family:system-ui;padding:24px"><h2>Sunucuya ulaşılamıyor</h2>' +
    '<p>Bilgisayar kapalı olabilir ya da telefonda Tailscale bağlı değil. Bağlantı gelince sayfayı yenileyin.</p></body>',
    {headers: {"Content-Type": "text/html; charset=utf-8"}})));
});
