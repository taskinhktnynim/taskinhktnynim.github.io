// Çevrimdışı kopya: bilgisayar kapalıyken GitHub Pages'te duran şifreli anlık görüntüyü çözer ve /api isteklerini ondan cevaplar.
// Yalnızca çevrimdışı kopyada yüklenir (uygulamanın kendisi bu dosyayı kullanmaz).
(() => {
  const ANAHTAR = "akt-anlik-anahtar";
  const asilFetch = window.fetch.bind(window);
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const b64e = a => btoa(String.fromCharCode(...new Uint8Array(a)));
  const sirala = u => { const x = new URL(u, location.origin), q = [...x.searchParams.entries()].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1);
    return x.pathname + (q.length ? "?" + new URLSearchParams(q) : ""); };
  let coz;
  const VERI = new Promise(r => coz = r);
  let meta = null;

  async function anahtarTuret(parola) {
    const temel = await crypto.subtle.importKey("raw", new TextEncoder().encode(parola), "PBKDF2", false, ["deriveBits"]);
    return crypto.subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt: b64(meta.tuz), iterations: meta.tur}, temel, 256);
  }
  async function cozumle(ham) {
    const key = await crypto.subtle.importKey("raw", ham, "AES-GCM", false, ["decrypt"]);
    const bin = new Uint8Array(await (await asilFetch("/veri.bin?" + encodeURIComponent(meta.zaman), {cache: "no-store"})).arrayBuffer());
    const acik = await crypto.subtle.decrypt({name: "AES-GCM", iv: bin.slice(0, 12)}, key, bin.slice(12));
    const akis = new Blob([acik]).stream().pipeThrough(new DecompressionStream("gzip"));
    return JSON.parse(await new Response(akis).text());
  }
  function serit() {
    const d = new Date(meta.zaman), gun = d.toLocaleDateString("tr-TR", {day: "numeric", month: "long"}), saat = d.toLocaleTimeString("tr-TR", {hour: "2-digit", minute: "2-digit"});
    const el = document.createElement("div");
    el.style.cssText = "position:sticky;top:0;z-index:50;background:#fff7e0;color:#6b4e00;font:500 12.5px system-ui;padding:6px 12px;text-align:center;border-bottom:1px solid #f0dca0";
    el.textContent = `Çevrimdışı kopya · son güncelleme ${gun} ${saat} · bilgisayar kapalı ya da Tailscale bağlı değil`;
    document.body.prepend(el);
  }
  // Bilgisayar açık ve telefon Tailscale'e bağlıysa canlı uygulamaya yönlendir (?kopya ile kopyada kalınır).
  async function canliyaGec(adres) {
    if (!adres || !/^https:/.test(adres) || new URLSearchParams(location.search).has("kopya")) return false;
    try {
      const d = new AbortController(), z = setTimeout(() => d.abort(), 2500);
      await asilFetch(adres + "/health", {mode: "no-cors", cache: "no-store", signal: d.signal});
      clearTimeout(z);
      location.replace(adres + location.pathname);
      return true;
    } catch (e) { return false; }
  }
  function parolaSor(hata) {
    return new Promise(r => {
      const k = document.createElement("div");
      k.style.cssText = "position:fixed;inset:0;z-index:100;background:rgba(10,12,16,.55);display:flex;align-items:center;justify-content:center;padding:16px";
      k.innerHTML = `<form style="background:#fff;color:#111;border-radius:16px;padding:22px;width:100%;max-width:340px;font:15px system-ui;box-shadow:0 10px 40px rgba(0,0,0,.25)">
        <b style="font-size:18px;display:block;margin-bottom:6px">Çevrimdışı kopya</b>
        <p style="margin:0 0 12px;color:#555;font-size:13.5px">Bilgisayar kapalıyken son durumu gösterir. Uygulama parolanı gir; bu telefonda hatırlanır.</p>
        <input type="password" autocomplete="current-password" required placeholder="Parola" style="width:100%;box-sizing:border-box;padding:11px;border:1px solid #ccc;border-radius:10px;font-size:16px">
        <p style="color:#c0392b;font-size:13px;margin:8px 0 0;min-height:1em">${hata || ""}</p>
        <button style="margin-top:8px;width:100%;padding:11px;border:0;border-radius:10px;background:#2563eb;color:#fff;font-weight:600;font-size:15px">Aç</button></form>`;
      k.querySelector("form").onsubmit = async e => {
        e.preventDefault(); const b = k.querySelector("button"); b.disabled = true; b.textContent = "Açılıyor…";
        const ham = await anahtarTuret(k.querySelector("input").value); k.remove(); r(ham);
      };
      document.body.appendChild(k); k.querySelector("input").focus();
    });
  }
  async function baslat() {
    meta = await (await asilFetch("/veri.json", {cache: "no-store"})).json();
    let hata = "";
    for (;;) {
      let ham = null;
      try { const s = localStorage.getItem(ANAHTAR); if (s) ham = b64(s).buffer; } catch (e) {}
      if (!ham) ham = await parolaSor(hata);
      try {
        const v = await cozumle(ham);
        try { localStorage.setItem(ANAHTAR, b64e(ham)); } catch (e) {}
        if (await canliyaGec(v.__canli)) return;
        serit(); coz(v); return;
      } catch (e) {
        try { localStorage.removeItem(ANAHTAR); } catch (e2) {}
        hata = "Parola yanlış ya da kopya güncellendi; tekrar dene.";
      }
    }
  }
  const json = (o, durum = 200) => new Response(JSON.stringify(o), {status: durum, headers: {"Content-Type": "application/json"}});
  window.fetch = async (girdi, ayar = {}) => {
    const u = typeof girdi === "string" ? girdi : girdi.url, yol = new URL(u, location.origin);
    if (yol.origin !== location.origin || !yol.pathname.startsWith("/api/")) return asilFetch(girdi, ayar);
    if ((ayar.method || "GET").toUpperCase() !== "GET")
      return json({detail: "Çevrimdışı kopya salt okunurdur; bu işlem için bilgisayar açıkken uygulamayı kullan."}, 503);
    const v = await VERI, k = sirala(u);
    if (k in v) return json(v[k]);
    const kok = yol.pathname;  // aynı yolun parametresiz hali varsa onu ver
    if (kok in v && ![...yol.searchParams.keys()].some(x => ["hafta", "ay", "p", "kategori", "ara"].includes(x))) return json(v[kok]);
    return json({detail: "Bu görünüm çevrimdışı kopyada yok; bilgisayar açıkken bakabilirsin."}, 404);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", baslat); else baslat();
})();
