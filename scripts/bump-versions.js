#!/usr/bin/env node
/*
 * ESOGÜ E-Spor — Otomatik sürüm (önbellek kırıcı) güncelleyici
 *
 * site/ içindeki HTML, JS ve CSS dosyalarında geçen "dosya.css?v=..." biçimindeki
 * her bağlantının ?v= değerini, o dosyanın İÇERİĞİNİN kısa SHA-256 özetiyle değiştirir.
 *   - Dosya değişmediyse değer de değişmez; değiştiyse ziyaretçiler yeni sürümü alır.
 *   - JS içinden yüklenen dosyalar da güncellenir (ör. theme-boot.js -> themes.css?v=...).
 *     Bu yüzden değişiklik zinciri bitene kadar birkaç tur döner.
 *
 * Kullanım:
 *   node scripts/bump-versions.js           -> dosyaları günceller
 *   node scripts/bump-versions.js --check   -> yalnızca kontrol eder; güncel değilse çıkış kodu 1
 *   node scripts/bump-versions.js --stage   -> günceller ve değişen dosyaları git'e ekler (pre-commit hook'u kullanır)
 *
 * Hook kurulumu (her yeni bilgisayarda bir kez):
 *   git config core.hooksPath .githooks
 *
 * Not: vercel.json CSS/JS dosyalarını 1 yıl "immutable" önbellekler. Bu yüzden her CSS/JS
 * bağlantısında ?v= bulunmalıdır; bu betik ?v= olmayan yerel CSS/JS bağlantısı görürse uyarır.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const SITE_ORIGIN = 'https://esoguespor.org/';
const TEXT_EXT = new Set(['.html', '.js', '.css']);
const MAX_PASSES = 6;

const args = new Set(process.argv.slice(2));
const CHECK_ONLY = args.has('--check');
const STAGE = args.has('--stage');

// "/style.css?v=40", "themes.css?v=24", "https://esoguespor.org/img/marka/og-image.jpg?v=2"
const REF_RE = /((?:https:\/\/esoguespor\.org)?\/?)((?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:css|js|jpg|jpeg|png|webp|svg|ico|json))\?v=([A-Za-z0-9]+)/g;
// ?v= olmadan bağlanan yerel CSS/JS (uzun önbellek nedeniyle tehlikeli)
const UNVERSIONED_RE = /(?:href|src)="(?!https?:|\/\/|\/_vercel\/)(\/?[A-Za-z0-9_./-]+\.(?:css|js))"/g;

function listTextFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listTextFiles(full));
    else if (TEXT_EXT.has(path.extname(entry.name))) out.push(full);
  }
  return out;
}

const hashCache = new Map();
function hashOf(file) {
  if (!hashCache.has(file)) {
    let data = fs.readFileSync(file);
    // Windows'ta git satır sonlarını CRLF'e çevirebilir; repodaki (LF) içerikle aynı özeti üretmek için normalleştir
    if (TEXT_EXT.has(path.extname(file)) || path.extname(file) === '.json' || path.extname(file) === '.svg') {
      data = Buffer.from(data.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
    }
    const digest = crypto.createHash('sha256').update(data).digest('hex');
    hashCache.set(file, digest.slice(0, 8));
  }
  return hashCache.get(file);
}

function resolveAsset(ref) {
  const rel = ref.replace(/^\/+/, '');
  const file = path.join(SITE, rel);
  return file.startsWith(SITE) && fs.existsSync(file) ? file : null;
}

const files = listTextFiles(SITE);
const changed = new Set();
const missing = new Set();

for (let pass = 1; pass <= MAX_PASSES; pass++) {
  let passChanged = false;
  hashCache.clear();
  for (const file of files) {
    const before = fs.readFileSync(file, 'utf8');
    const after = before.replace(REF_RE, (match, prefix, ref, oldV) => {
      const asset = resolveAsset(ref);
      if (!asset) {
        missing.add(`${path.relative(ROOT, file)} -> ${ref}`);
        return match;
      }
      const v = hashOf(asset);
      return v === oldV ? match : `${prefix}${ref}?v=${v}`;
    });
    if (after !== before) {
      passChanged = true;
      changed.add(file);
      if (!CHECK_ONLY) fs.writeFileSync(file, after, 'utf8');
    }
  }
  if (!passChanged || CHECK_ONLY) break;
  if (pass === MAX_PASSES) {
    console.error('bump-versions: sürümler sabitlenemedi (döngüsel bağımlılık olabilir).');
    process.exit(1);
  }
}

for (const file of files.filter(f => f.endsWith('.html'))) {
  const html = fs.readFileSync(file, 'utf8');
  for (const m of html.matchAll(UNVERSIONED_RE)) {
    console.warn(`bump-versions: UYARI ${path.relative(ROOT, file)} -> ${m[1]} bağlantısında ?v= yok (1 yıl önbelleklenir).`);
  }
}
for (const m of missing) console.warn(`bump-versions: UYARI dosya bulunamadı: ${m}`);

const rels = [...changed].map(f => path.relative(ROOT, f).split(path.sep).join('/'));
if (CHECK_ONLY) {
  if (rels.length) {
    console.error('bump-versions: güncel olmayan sürümler:\n  ' + rels.join('\n  '));
    process.exit(1);
  }
  console.log('bump-versions: tüm sürümler güncel.');
  process.exit(0);
}

if (rels.length) {
  console.log('bump-versions: güncellendi:\n  ' + rels.join('\n  '));
  if (STAGE) execFileSync('git', ['add', '--', ...rels], { cwd: ROOT, stdio: 'inherit' });
} else {
  console.log('bump-versions: değişiklik yok.');
}
