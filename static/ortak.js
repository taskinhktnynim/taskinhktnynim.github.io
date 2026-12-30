// Tüm ekranlarda ortak: menü, tema, veri durumu, biçimleme, dışa aktarılabilir tablo, SVG grafikler.
const AKT = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
  const TUR = {haftalik_liste: "haftalık liste", model_portfoy: "model portföy", gunluk_sinyal: "günlük sinyal",
    kisa_vadeli_islem: "kısa vadeli", orta_donem: "orta dönem", aylik_liste: "aylık liste"};
  // Yüzde puan (fark) ve yüzde (getiri). Değerler oran olarak gelir (0,012 = %1,2).
  const num = (x, d = 2) => x == null ? "—" : (x < 0 ? "−" : "") + Math.abs(x).toFixed(d).replace(".", ",");
  const pts = (x, d = 2) => x == null ? "—" : (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(d).replace(".", ",");
  const pct = (x, d = 1) => x == null ? "—" : (x < 0 ? "−" : x > 0 ? "+" : "") + "%" + Math.abs(x * 100).toFixed(d).replace(".", ",");
  const fiyat = x => x == null ? "—" : x.toLocaleString("tr-TR", {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const tarih = s => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return `${d}.${m}.${y}`; };
  const kisa = s => { if (!s) return ""; const [, m, d] = String(s).slice(0, 10).split("-"); return `${d}.${m}`; };
  // Endekse göre farkın hangi süre için ölçüldüğü (liste türüne göre).
  const donem = t => ({gunluk_sinyal: "günlük", kisa_vadeli_islem: "işlem süresince"}[t] || "haftalık");
  const cls = x => x == null ? "" : x > 0 ? "pos" : x < 0 ? "neg" : "";
  const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || r.statusText); return r.json(); };

  function theme(t) { try { if (t) localStorage.setItem("tema", t); } catch (e) {} if (t) document.documentElement.dataset.theme = t; }
  try { theme(localStorage.getItem("tema")); } catch (e) {}

  const MENU = [["/", "Ana sayfa"], ["/haberler", "Haberler"], ["/pay-islemleri", "Pay işlemleri"], ["/bu-hafta", "Öneriler"], ["/bugun", "Günlük sinyaller"], ["/portfoy", "Sanal portföy"],
    ["/sinyaller", "Sinyal karnesi"], ["/karne", "Karne"], ["/isi-haritasi", "Isı haritası"], ["/hisse", "Hisse"], ["/raporlar", "Raporlar"], ["/inceleme", "İnceleme"]];
  // Telefonda alt menü: 5 sekme. Diğer sayfalar ilgili sekmenin altında sayılır.
  const IK = {
    ev: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    haber: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/>',
    liste: '<path d="M4 18 9 12l4 3 7-9"/><path d="M15 6h5v5"/>',
    karne: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    hedef: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
    cuzdan: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/><path d="M6 6l9-3 2 3"/>',
    daha: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'};
  const SEKME = [["/", "Ana sayfa", "ev", ["/"]], ["/haberler", "Haberler", "haber", ["/haberler", "/pay-islemleri"]],
    ["/bu-hafta", "Öneriler", "liste", ["/bu-hafta", "/bugun"]], ["/portfoy", "Portföy", "cuzdan", ["/portfoy"]],
    ["/sinyaller", "Sinyaller", "hedef", ["/sinyaller"]],
    ["/daha", "Daha", "daha", ["/daha", "/karne", "/kurum", "/isi-haritasi", "/hisse", "/raporlar", "/inceleme"]]];
  const ikon = (k, c = "") => `<svg class="ik ${c}" viewBox="0 0 24 24" aria-hidden="true">${IK[k]}</svg>`;

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});

  function temaDegistir() {
    const cur = document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    theme(cur === "dark" ? "light" : "dark");
  }

  function shell(active) {
    const nav = $("nav");
    if (nav) {
      nav.innerHTML = `<a class="marka" href="/">${ikon("liste", "logo")}<span>Kurum Takip</span></a>` +
        MENU.map(([h, t]) => `<a href="${h}"${h === active ? ' class="on" aria-current="page"' : ""}>${t}${h === "/inceleme" ? ' <span class="badge kuyruk" hidden></span>' : ""}</a>`).join("") +
        `<button id="tema" type="button" class="ghost" aria-label="Temayı değiştir">◐</button>`;
      $("tema").onclick = temaDegistir;
    }
    if (!document.querySelector(".tabbar")) {
      const tb = document.createElement("nav");
      tb.className = "tabbar"; tb.setAttribute("aria-label", "Ana menü");
      tb.innerHTML = SEKME.map(([h, t, i, alt]) => `<a href="${h}"${alt.includes(active) ? ' class="on" aria-current="page"' : ""}>${ikon(i)}<span>${t}</span>${h === "/daha" ? '<span class="badge kuyruk nokta" hidden></span>' : ""}</a>`).join("");
      document.body.appendChild(tb);
    }
    const f = document.querySelector("footer");
    get("/api/veri-durumu").then(v => {
      if (v.giris_korumali && nav && !$("cikis")) nav.insertAdjacentHTML("beforeend", '<a id="cikis" href="/cikis">Çıkış</a>');
      document.body.dataset.giris = v.giris_korumali ? "1" : "";
      if (v.onay_bekleyen_liste) document.querySelectorAll(".kuyruk").forEach(b => { b.textContent = b.classList.contains("nokta") ? "" : v.onay_bekleyen_liste; b.hidden = false; });
      if (f) f.innerHTML = `Fiyat: ${tarih(v.son_fiyat_gunu)} ${v.son_fiyat_kesin ? "kapanış" : "seans içi"} · Yatırım tavsiyesi değildir.`;
    }).catch(() => { if (f) f.textContent = "Çekirdeğe ulaşılamadı. Yatırım tavsiyesi değildir."; });
  }

  // Göreli zaman: "12 dk önce", "dün 18:40"
  function once(s) {
    if (!s) return "";
    const d = new Date(String(s).slice(0, 19)), fark = (Date.now() - d) / 60000;
    const saat = String(s).slice(11, 16);
    if (fark < 1) return "şimdi"; if (fark < 60) return `${Math.round(fark)} dk önce`;
    const bugun = new Date(); bugun.setHours(0, 0, 0, 0);
    if (d >= bugun) return `bugün ${saat}`;
    if (d >= new Date(bugun - 864e5)) return `dün ${saat}`;
    return `${kisa(s)} ${saat}`;
  }
  const KAT_RENK = {geri_alim: "k-geri", sirket: "k-sirket", tr: "k-tr", abd: "k-abd", kuresel: "k-kuresel", diger: ""};
  const katPill = (k, ad) => `<span class="kat ${KAT_RENK[k] || ""}">${esc(ad)}</span>`;
  const ok = y => y > 0 ? "▲" : y < 0 ? "▼" : "•";
  const yonCls = y => y > 0 ? "yukari" : y < 0 ? "asagi" : "muted";
  const GUVEN = {dusuk: "düşük güven", orta: "orta güven", yuksek: "yüksek güven"};
  const etkiCip = e => `<a class="etki ${yonCls(e.yon)}" href="/hisse/${e.hisse}" title="${esc(e.gerekce)} (${GUVEN[e.guven] || ""})">${ok(e.yon)} ${e.hisse}</a>`;
  function etkiBlok(etkiler, {gerekce = true} = {}) {
    if (!etkiler || !etkiler.length) return "";
    return `<div class="etkiler">${etkiler.map(etkiCip).join("")}</div>` +
      (gerekce ? `<ul class="gerekce">${etkiler.map(e => `<li><b class="${yonCls(e.yon)}">${e.hisse}</b> ${esc(e.gerekce)}${e.guven === "dusuk" ? ' <span class="muted">(zayıf)</span>' : ""}</li>`).join("")}</ul>` : "");
  }
  function haberSatir(h, {ozet = true} = {}) {
    return `<article class="haber${h.onemli ? " onemli" : ""}">
      <div class="ust">${katPill(h.kategori, h.kategori_adi)}${h.onemli ? '<span class="kat k-onemli">Önemli</span>' : ""}<span class="muted">${esc(h.kaynak)} · ${once(h.zaman)}${h.dil === "en" ? " · İng." : ""}</span></div>
      <a class="hb" href="${esc(h.url)}" target="_blank" rel="noopener">${esc(h.baslik)}</a>
      ${h.anlam ? `<p class="anlam">${esc(h.anlam)}</p>` : ozet && h.ozet ? `<p class="hozet">${esc(h.ozet)}</p>` : ""}
      ${etkiBlok(h.etkiler, {gerekce: ozet})}
      ${h.hisseler.length ? `<div class="kodlar">${h.hisseler.map(k => `<a class="kod" href="/hisse/${k}">${k}</a>`).join("")}</div>` : ""}
    </article>`;
  }

  // Tablo: cols = [{k, t (başlık), f (biçim -> html), x (dışa aktarma değeri), sol (sola yasla)}]
  function tablo(el, {ad, cols, rows, bos = "Veri yok.", kart = true}) {
    if (typeof el === "string") el = $(el);
    const head = cols.map(c => `<th${c.sol ? ' class="l"' : ""} scope="col">${c.t}</th>`).join("");
    const body = rows.length ? rows.map(r => "<tr>" + cols.map(c => {
      const v = c.f ? c.f(r[c.k], r) : esc(r[c.k] ?? "—");
      return `<td data-l="${esc(c.t)}"${c.sol ? ' class="l"' : ""}><span class="v">${v}</span></td>`;
    }).join("") + "</tr>").join("") : `<tr><td colspan="${cols.length}" class="l muted">${bos}</td></tr>`;
    el.innerHTML = `<div class="wrap"><table class="${kart ? "kart" : ""}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` +
      (rows.length ? `<div class="export"><button type="button" data-b="csv" class="ghost">CSV</button><button type="button" data-b="xlsx" class="ghost">XLSX</button></div>` : "");
    el.querySelectorAll(".export button").forEach(b => b.onclick = () => disaAktar(ad, cols, rows, b.dataset.b));
  }

  async function disaAktar(ad, cols, rows, bicim) {
    const ec = cols.filter(c => c.x !== false);
    const val = (c, r) => { const v = c.x ? c.x(r[c.k], r) : r[c.k]; return Array.isArray(v) ? v.join(", ") : (v ?? null); };
    const res = await fetch("/api/disa-aktar", {method: "POST", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({ad, bicim, sutunlar: ec.map(c => c.t), satirlar: rows.map(r => ec.map(c => val(c, r)))})});
    const blob = await res.blob(), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `${ad}.${bicim}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const p100 = v => v == null ? null : Math.round(v * 10000) / 100;  // dışa aktarmada yüzde/puan sayısı

  // --- Grafikler (tek eksen, ince işaretler, üzerine gelince değer) ---
  const tip = (() => { let t; return { show(e, html) { if (!t) { t = document.createElement("div"); t.className = "tip"; document.body.appendChild(t); }
    t.innerHTML = html; t.hidden = false; const x = Math.min(e.clientX + 12, innerWidth - t.offsetWidth - 8); t.style.left = x + "px"; t.style.top = (e.clientY + 14) + "px"; },
    hide() { if (t) t.hidden = true; } }; })();
  function bindTips(svg) {
    svg.querySelectorAll("[data-tip]").forEach(n => {
      n.addEventListener("mousemove", e => tip.show(e, n.dataset.tip));
      n.addEventListener("mouseleave", tip.hide);
      n.addEventListener("click", e => tip.show(e, n.dataset.tip));
    });
  }
  function scale(lo, hi, a, b) { return v => hi === lo ? (a + b) / 2 : a + (v - lo) / (hi - lo) * (b - a); }

  // Haftalık fark çubukları: data = [{etiket, deger, tip}]
  function cubuk(el, data, {h = 200} = {}) {
    if (typeof el === "string") el = $(el);
    const W = Math.max(el.clientWidth || 600, 280), pad = {l: 44, r: 8, t: 10, b: 24};
    const vals = data.map(d => d.deger).filter(v => v != null);
    const m = Math.max(0.01, ...vals.map(Math.abs));
    const y = scale(-m, m, h - pad.b, pad.t), bw = (W - pad.l - pad.r) / Math.max(data.length, 1);
    const ticks = [-m, -m / 2, 0, m / 2, m];
    let s = ticks.map(t => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(t)}" y2="${y(t)}" class="${t === 0 ? "axis" : "grid"}"/><text x="${pad.l - 6}" y="${y(t) + 4}" class="tick" text-anchor="end">${pts(t, 1)}</text>`).join("");
    data.forEach((d, i) => {
      const x = pad.l + i * bw + 1, w = Math.max(bw - 2, 1);
      if (d.deger == null) { s += `<text x="${x + w / 2}" y="${y(0) - 4}" class="tick" text-anchor="middle">·</text>`; }
      else { const y0 = y(0), y1 = y(d.deger); s += `<rect x="${x}" y="${Math.min(y0, y1)}" width="${w}" height="${Math.max(Math.abs(y1 - y0), 1)}" rx="2" class="${d.deger >= 0 ? "f-up" : "f-down"}" data-tip="${esc(d.tip)}"/>`; }
      if (i % Math.max(1, Math.ceil(data.length / Math.floor((W - pad.l) / 42))) === 0) s += `<text x="${x + w / 2}" y="${h - 6}" class="tick" text-anchor="middle">${esc(d.etiket)}</text>`;
    });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${h}" width="100%" height="${h}" role="img">${s}</svg>`;
    bindTips(el.querySelector("svg"));
  }

  // Çizgi + işaretler: noktalar = [{x (tarih), y}], isaretler = [{x, y, yukari, tip, soluk}]
  function cizgi(el, noktalar, {h = 240, isaretler = [], yfmt = v => num(v), sifir = false, tipf} = {}) {
    if (typeof el === "string") el = $(el);
    const W = Math.max(el.clientWidth || 600, 280), pad = {l: 56, r: 10, t: 12, b: 24};
    if (!noktalar.length) { el.innerHTML = '<p class="muted">Grafik için veri yok.</p>'; return; }
    const xs = noktalar.map(p => +new Date(p.x)), ys = noktalar.map(p => p.y).concat(isaretler.map(p => p.y)).filter(v => v != null);
    let lo = Math.min(...ys), hi = Math.max(...ys); if (sifir) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    const padv = (hi - lo) * 0.08 || Math.abs(hi) * 0.05 || 1; lo -= padv; hi += padv;
    const x = scale(Math.min(...xs), Math.max(...xs), pad.l, W - pad.r), y = scale(lo, hi, h - pad.b, pad.t);
    let s = "";
    for (let i = 0; i <= 4; i++) { const v = lo + (hi - lo) * i / 4; s += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${pad.l - 6}" y="${y(v) + 4}" class="tick" text-anchor="end">${yfmt(v)}</text>`; }
    if (sifir) s += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(0)}" y2="${y(0)}" class="axis"/>`;
    const n = noktalar.length, step = Math.ceil(n / Math.max(2, Math.floor((W - pad.l) / 70)));
    noktalar.forEach((p, i) => { if (i % step === 0 || i === n - 1) s += `<text x="${x(+new Date(p.x))}" y="${h - 6}" class="tick" text-anchor="middle">${kisa(p.x)}</text>`; });
    s += `<path d="${noktalar.filter(p => p.y != null).map((p, i) => (i ? "L" : "M") + x(+new Date(p.x)).toFixed(1) + "," + y(p.y).toFixed(1)).join("")}" class="line"/>`;
    isaretler.forEach(m => {
      const cx = x(+new Date(m.x)), cy = y(m.y), r = 6;
      const pts_ = m.yukari ? `${cx},${cy - r - 2} ${cx - r},${cy + r - 2} ${cx + r},${cy + r - 2}` : `${cx},${cy + r + 2} ${cx - r},${cy - r + 2} ${cx + r},${cy - r + 2}`;
      s += `<polygon points="${pts_}" class="mark ${m.yukari ? "f-up" : "f-down"}${m.soluk ? " soluk" : ""}" data-tip="${esc(m.tip)}"/>`;
    });
    // Üzerine gelince en yakın nokta
    s += `<line class="cross" y1="${pad.t}" y2="${h - pad.b}" x1="-10" x2="-10"/><rect class="hit" x="${pad.l}" y="0" width="${W - pad.l - pad.r}" height="${h - pad.b}" fill="transparent"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${h}" width="100%" height="${h}" role="img">${s}</svg>`;
    const svg = el.querySelector("svg"), cross = svg.querySelector(".cross"), hit = svg.querySelector(".hit");
    hit.addEventListener("mousemove", e => {
      const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width;
      let best = 0; noktalar.forEach((p, i) => { if (Math.abs(x(+new Date(p.x)) - px) < Math.abs(x(+new Date(noktalar[best].x)) - px)) best = i; });
      const p = noktalar[best]; cross.setAttribute("x1", x(+new Date(p.x))); cross.setAttribute("x2", x(+new Date(p.x)));
      tip.show(e, tipf ? tipf(p) : `${tarih(p.x)}: <b>${yfmt(p.y)}</b>`);
    });
    hit.addEventListener("mouseleave", () => { tip.hide(); cross.setAttribute("x1", -10); cross.setAttribute("x2", -10); });
    svg.appendChild(hit); svg.querySelectorAll(".mark").forEach(m => svg.appendChild(m));
    bindTips(svg);
  }

  // Isı haritası rengi: mavi (endeksi geçti) <-> gri <-> kırmızı (geride kaldı), ±5 puanda doyar.
  function isiRenk(v) {
    if (v == null) return "transparent";
    const t = Math.min(Math.abs(v) / 0.05, 1), dark = (document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";
    const mid = dark ? [56, 56, 56] : [239, 239, 239], pole = v >= 0 ? (dark ? [51, 140, 237] : [37, 125, 224]) : (dark ? [235, 98, 99] : [236, 70, 71]);
    const c = mid.map((m, i) => Math.round(m + (pole[i] - m) * t));
    return `rgb(${c.join(",")})`;
  }
  const isiYazi = v => v != null && Math.abs(v) / 0.05 > 0.55 ? "#fff" : "var(--fg)";

  const qs = () => new URLSearchParams(location.search);
  function setQs(o) { const q = qs(); Object.entries(o).forEach(([k, v]) => v == null || v === "" ? q.delete(k) : q.set(k, v)); history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "")); }

  return {$, esc, TUR, donem, num, pts, pct, fiyat, tarih, kisa, cls, get, shell, tablo, once, katPill, haberSatir, etkiBlok, etkiCip, ok, yonCls, temaDegistir, ikon, p100, cubuk, cizgi, isiRenk, isiYazi, qs, setQs, tip};
})();
