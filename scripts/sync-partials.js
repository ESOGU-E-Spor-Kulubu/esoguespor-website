#!/usr/bin/env node
/**
 * Ortak blokları (ikon seti, üst menü, iletişim çekmecesi, alt bilgi) tek kaynaktan sayfalara yazar
 * (index, hakkimizda, sponsorlar, etkinlikler).
 *
 * Kaynak: partials/*.html (site/ dışında durur, yayınlanmaz).
 * Sayfalarda blok şu işaretlerin arasındadır:
 *     <!-- @partial:header -->  ...  <!-- @end:header -->
 * İşaretlerin arası her çalıştırmada yeniden yazılır; elle düzenlemeyin, partials/ içindeki dosyayı düzenleyin.
 *
 * Şablon sözdizimi:
 *     {{DEĞİŞKEN}}                       sayfaya göre değişen değer (aşağıdaki PAGES tablosu)
 *     <!--@if:index--> ... <!--@endif-->  yalnızca o sayfada
 *     <!--@if:!index--> ... <!--@endif--> o sayfa dışında
 *
 * Kullanım:
 *     node scripts/sync-partials.js           sayfaları günceller
 *     node scripts/sync-partials.js --check   farklılık varsa hata verir (değiştirmez)
 *     node scripts/sync-partials.js --stage   günceller ve değişen sayfaları git'e ekler (pre-commit)
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const PARTIALS_DIR = path.join(ROOT, "partials");
const SITE_DIR = path.join(ROOT, "site");
const BLOCKS = ["sprite", "header", "drawer", "footer"];

const PAGES = {
  index: {
    TOP: "#top",
    HOME: "",
    NAV_HAKKIMIZDA: 'href="/hakkimizda"',
    NAV_ISLETMELER: 'href="/sponsorlar"',
    NAV_ETKINLIKLER: 'href="/etkinlikler"',
  },
  hakkimizda: {
    TOP: "/",
    HOME: "/",
    // Kendi bölümüne bağlanır ki menüdeki aktif bölüm kapsülü bu sayfada da çalışsın
    NAV_HAKKIMIZDA: 'href="#hakkimizda" class="active"',
    NAV_ISLETMELER: 'href="/sponsorlar"',
    NAV_ETKINLIKLER: 'href="/etkinlikler"',
  },
  sponsorlar: {
    TOP: "/",
    HOME: "/",
    NAV_HAKKIMIZDA: 'href="/hakkimizda"',
    NAV_ISLETMELER: 'href="/sponsorlar" class="active"',
    NAV_ETKINLIKLER: 'href="/etkinlikler"',
  },
  etkinlikler: {
    TOP: "/",
    HOME: "/",
    NAV_HAKKIMIZDA: 'href="/hakkimizda"',
    NAV_ISLETMELER: 'href="/sponsorlar"',
    // Kendi bölümüne bağlanır ki menüdeki aktif bölüm kapsülü bu sayfada da çalışsın
    NAV_ETKINLIKLER: 'href="#etkinlikler" class="active"',
  },
};

function readPartial(name) {
  const raw = fs.readFileSync(path.join(PARTIALS_DIR, name + ".html"), "utf8").replace(/\r\n/g, "\n");
  // İlk satır açıklama yorumudur; sayfaya yazılmaz
  return raw.replace(/^<!--[^\n]*-->\n/, "").replace(/\n+$/, "");
}

function render(template, page, vars) {
  let out = template.replace(/<!--@if:(!?)([a-z]+)-->\n?([\s\S]*?)<!--@endif-->\n?/g, (_, neg, name, body) => {
    const match = name === page;
    return (neg ? !match : match) ? body : "";
  });
  out = out.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    if (!(key in vars)) throw new Error(`${page}: {{${key}}} için değer yok`);
    return vars[key];
  });
  if (/<!--@|\{\{/.test(out)) throw new Error(`${page}: çözülmemiş şablon işareti kaldı`);
  return out;
}

function syncPage(page, vars, partials) {
  const file = path.join(SITE_DIR, page + ".html");
  const original = fs.readFileSync(file, "utf8");
  const eol = original.includes("\r\n") ? "\r\n" : "\n";
  let text = original.replace(/\r\n/g, "\n");

  for (const name of BLOCKS) {
    const start = `<!-- @partial:${name} -->`;
    const end = `<!-- @end:${name} -->`;
    const i = text.indexOf(start);
    const j = text.indexOf(end);
    if (i === -1 || j === -1 || j < i || text.indexOf(start, i + 1) !== -1) {
      throw new Error(`${page}.html: ${name} işaretleri eksik ya da birden fazla`);
    }
    const body = render(partials[name], page, vars);
    text = text.slice(0, i + start.length) + "\n" + body + "\n  " + text.slice(j);
  }

  const next = eol === "\n" ? text : text.replace(/\n/g, eol);
  return { file, changed: next !== original, next };
}

function main() {
  const args = new Set(process.argv.slice(2));
  const check = args.has("--check");
  const stage = args.has("--stage");
  const partials = Object.fromEntries(BLOCKS.map((name) => [name, readPartial(name)]));

  const changed = [];
  for (const [page, vars] of Object.entries(PAGES)) {
    const result = syncPage(page, vars, partials);
    if (!result.changed) continue;
    changed.push(path.relative(ROOT, result.file));
    if (!check) fs.writeFileSync(result.file, result.next, "utf8");
  }

  if (check) {
    if (changed.length) {
      console.error("sync-partials: şu sayfalar partials/ ile aynı değil: " + changed.join(", "));
      console.error("Düzeltmek için: node scripts/sync-partials.js");
      process.exit(1);
    }
    console.log("sync-partials: tüm sayfalar güncel.");
    return;
  }

  if (!changed.length) {
    console.log("sync-partials: değişiklik yok.");
    return;
  }
  console.log("sync-partials: güncellendi: " + changed.join(", "));
  if (stage) execFileSync("git", ["add", "--", ...changed], { cwd: ROOT, stdio: "inherit" });
}

try {
  main();
} catch (err) {
  console.error("sync-partials: " + err.message);
  process.exit(1);
}
