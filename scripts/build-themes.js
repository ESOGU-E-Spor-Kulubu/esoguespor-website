#!/usr/bin/env node
/**
 * site/themes.css üreticisi (dönem temaları).
 *
 * Sayfa stillerindeki lacivert, turuncu ve turkuaz tonlarını, parlaklıklarını koruyarak temanın tonlarına çevirir;
 * böylece yazıların okunurluğu temasız haldekiyle aynı kalır. Oyun ve sosyal medya renkleri değişmez.
 * Elle yazılan kurallar (kış, final haftası, kampüs, 10 Kasım ve ayrıntılar) scripts/themes-extra.css dosyasındadır
 * ve çıktının sonuna eklenir. site/themes.css dosyasını elle düzenlemeyin.
 *
 * Kullanım:
 *     node scripts/build-themes.js           site/themes.css dosyasını yazar
 *     node scripts/build-themes.js --check   güncel değilse hata verir (değiştirmez)
 *     node scripts/build-themes.js --stage   yazar ve git'e ekler (pre-commit)
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const SITE = path.join(ROOT, "site");
const OUT = path.join(SITE, "themes.css");
const KAYNAK = ["tokens.css", "style.css", "pages.css", "pass.css", "assistant.css", "linkler.css", "kvkk.css", "404.css"];

// n: koyu lacivertler [ton, doygunluk çarpanı] · a: açık tonlar · A: ana düğme [zemin, yazı, gölge/kenar] (AL: açık görünümde)
// V: vurgu (turuncu yerine) · T: ikincil (turkuaz yerine) · perde/perdea: duyuru görseli ve Pass perdesi, koyu/açık
const TEMA = {
  bayram: {
    secici: ".bayram", n: [355, 1], a: [356, 0.85], A: ["#dd0f1b", "#ffffff", "#7f060d"],
    V: [2, 0.95], T: [8, 0.55], perde: "#5a1d22", perdea: "#f3b9ba",
  },
  sakura: {
    secici: "[data-tema=sakura]", n: [333, 0.72], a: [338, 0.95], A: ["#f472b6", "#110917", "#831843"],
    AL: ["#be185d", "#ffffff", "#6b1137"], V: [330, 0.9], T: [335, 0.75], perde: "#4d2a3b", perdea: "#f4c3d6",
  },
  // mor gece; açık görünümde parşömen üstüne koyu mor
  halloween: {
    secici: "[data-tema=halloween]", n: [263, 1.25], a: [38, 0.68], A: ["#ff7a18", "#0c0716", "#9a3412"],
    AL: ["#c64a06", "#ffffff", "#7c2d12"], V: [24, 1], T: [263, 1.1], perde: "#3a1a72", perdea: "#cdb9e6",
  },
};

const RENKLI = /^(--b-|--zemin|--yazi|--soluk|--cizgi|--odak|--teal|--turuncu|background|color$|border|outline|fill|stroke|box-shadow|opacity$)/;
const OZEL = /^--(r-\w+|w|g|xr|s|l|p)$/;

const oku = (file) => fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const parlaklik = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);

function hslToRgb(h, l, s) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const k = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((k % 2) - 1));
  const m = l - c / 2;
  const u = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(k) % 6];
  return u.map((v) => v + m);
}
function rgbToHsl([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  if (!d) return [0, l, 0];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, l, s];
}

/** aynı bağıl parlaklıkta, verilen ton ve doygunlukta renk */
function ton(rgb, h, s) {
  const hedef = parlaklik(rgb);
  let a = 0, b = 1;
  for (let i = 0; i < 22; i++) {
    const m = (a + b) / 2;
    if (parlaklik(hslToRgb(h, m, s)) < hedef) a = m; else b = m;
  }
  return hslToRgb(h, a, s);
}
function cevir(r, g, b, t) {
  const rgb = [r / 255, g / 255, b / 255];
  const [h, l, s] = rgbToHsl(rgb);
  let c;
  if (Math.max(r, g, b) - Math.min(r, g, b) < 5 || s < 0.07) return null;
  if (h >= 200 && h <= 248) { const [H, k] = l < 0.5 ? t.n : t.a; c = ton(rgb, H, Math.min(s * k, 1)); }
  else if (h >= 14 && h <= 36 && s > 0.5) c = ton(rgb, t.V[0], s * t.V[1]);
  else if (h >= 168 && h <= 192 && s > 0.2) c = ton(rgb, t.T[0], Math.min(s * t.T[1] * 1.5, 1));
  else return null;
  return c.map((v) => Math.round(v * 255));
}

function deger(oz, d, t) {
  if (["--b-zemin", "background", "background-color", "border-color"].includes(oz)) d = d.replace(/#f4a261/gi, t.A[0]);
  d = d.replace(/#[0-9a-fA-F]{3,8}\b/g, (m) => {
    let x = m.slice(1);
    if (x.length === 3 || x.length === 4) x = [...x].map((c) => c + c).join("");
    if (m.toLowerCase() === t.A[0]) return m;
    const c = cevir(...[0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)), t);
    return c ? "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("") + x.slice(6) : m;
  });
  const uclu = (on, u) => { const c = cevir(...u.split(",").map(Number), t); return c ? on + c.join(",") : on + u; };
  d = d.replace(/(rgba?\()(\d+,\s*\d+,\s*\d+)/g, (_, on, u) => uclu(on, u));
  if (oz.startsWith("--")) d = d.replace(/^(\s*)(\d+,\d+,\d+)$/, (_, on, u) => uclu(on, u));
  return d;
}

/** s metnini, parantez içindekilere dokunmadan c karakterinden böler */
function ayir(s, c) {
  const out = [];
  let k = "", d = 0;
  for (const x of s) {
    if (x === "(" || x === "[") d++; else if (x === ")" || x === "]") d--;
    if (x === c && d === 0) { out.push(k); k = ""; } else k += x;
  }
  return [...out, k];
}
function secici(sel, on) {
  return ayir(sel, ",").map((p) => {
    p = p.trim();
    const K = "html" + on;
    if (p.startsWith(":root")) return K + p.slice(5);
    if (/^html(?![\w-])/.test(p)) return K + p.slice(4);
    if (/^\.(light-mode|webgl-yok)/.test(p)) return K + p;
    return K + " " + p;
  }).join(",");
}
/** [başlık, gövde] çiftleri */
function bloklar(s) {
  const out = [];
  let i = 0;
  for (;;) {
    const a = s.indexOf("{", i);
    if (a < 0) return out;
    let d = 1, j = a + 1;
    while (d) { if (s[j] === "{") d++; else if (s[j] === "}") d--; else if (j >= s.length) throw new Error("kapanmayan { işareti"); j++; }
    out.push([s.slice(i, a).split(";").pop().trim(), s.slice(a + 1, j - 1)]);
    i = j;
  }
}
function isle(s, on, t) {
  let out = "";
  for (const [h, g] of bloklar(s)) {
    if (h.startsWith("@font-face") || h.startsWith("@keyframes")) continue;
    if (h.startsWith("@")) { const k = isle(g, on, t); if (k) out += `${h}{${k}}`; continue; }
    let yeni = [], ana = false;
    for (const b of ayir(g, ";")) {
      const n = b.indexOf(":");
      if (n < 0) continue;
      const oz = b.slice(0, n).trim(), d = b.slice(n + 1);
      if (OZEL.test(oz) && !/^\s*\d+,\d+,\d+$/.test(d)) continue;
      const e = deger(oz, d, t);
      // rengi değişmeyen ama renk belirleyen bildirimler de yazılır; yoksa öncelik sırası bozulur
      if (e !== d || RENKLI.test(oz)) yeni.push(oz + ":" + e.trim());
      if (oz.startsWith("background") && d.toLowerCase().includes("#f4a261") && !d.includes("var(")) ana = true;
    }
    if (ana) yeni = [...yeni.filter((y) => !y.startsWith("color:")), "color:" + t.A[1]];
    if (yeni.length) out += `${secici(h, on)}{${yeni.join(";")}}`;
  }
  return out;
}

function uret() {
  const css = KAYNAK.map((f) => oku(path.join(SITE, f)).replace(/\/\*[\s\S]*?\*\//g, "") + "\n").join("");
  const cik = ["/* Dönem temaları. Bu dosya üretilir: node scripts/build-themes.js (elle yazılan bölüm scripts/themes-extra.css) */"];
  const dugme = ".btn-3d:not(.ikinci,.koyu,.cizgi,.kart)";
  const renk = ([z, y, g]) => `{--b-zemin:${z};--b-yazi:${y};--b-kenar:${g};--b-golge:${g}}`;
  for (const [ad, t] of Object.entries(TEMA)) {
    const K = "html" + t.secici;
    cik.push(`/* ${ad} */\n` + isle(css, t.secici, t)
      + `${K} ${dugme}${renk(t.A)}` + (t.AL ? `${K}.light-mode ${dugme}${renk(t.AL)}` : "")
      + `${K} :is(.d-ekip,.d-final){background-color:${t.perde};background-blend-mode:luminosity}`
      + `${K}.light-mode :is(.d-ekip,.d-final){background-color:${t.perdea};background-blend-mode:luminosity}`
      + `${K} .pass .giris::before{background-color:${t.perde};background-blend-mode:normal,luminosity}`
      + `${K}.light-mode .pass .giris::before{background-color:${t.perdea}}`);
  }
  cik.push(oku(path.join(ROOT, "scripts", "themes-extra.css")));
  return cik.join("\n");
}

const args = new Set(process.argv.slice(2));
const yeni = uret();
const eski = fs.existsSync(OUT) ? oku(OUT) : "";
if (yeni === eski) console.log("build-themes: themes.css güncel.");
else if (args.has("--check")) {
  console.error("build-themes: themes.css güncel değil. Düzeltmek için: node scripts/build-themes.js");
  process.exit(1);
} else {
  fs.writeFileSync(OUT, yeni.replace(/\n/g, "\r\n"), "utf8");
  console.log("build-themes: site/themes.css yazıldı.");
  if (args.has("--stage")) execFileSync("git", ["add", "--", "site/themes.css"], { cwd: ROOT, stdio: "inherit" });
}
