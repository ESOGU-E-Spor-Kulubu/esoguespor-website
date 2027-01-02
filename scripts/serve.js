#!/usr/bin/env node
/**
 * Yerel önizleme sunucusu: site/ klasörünü canlıdaki (vercel.json) kurallarla sunar.
 * Uzantısız adresler (/hakkimizda), yönlendirmeler, /pass/KOD, 404 sayfası ve güvenlik başlıkları (CSP) aynen çalışır.
 * /api/* yerelde yoktur; Player Pass için /pass sayfasındaki örnek kartları kullanın.
 *
 * Kullanım:  node scripts/serve.js [port]      (varsayılan 8765)  →  http://localhost:8765
 */
"use strict";

const fs = require("fs");
const path = require("path");
const http = require("http");

const ROOT = path.resolve(__dirname, "..");
const SITE = path.join(ROOT, "site");
const PORT = Number(process.argv[2]) || 8765;
const TUR = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".pdf": "application/pdf", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8",
};
const esles = (kaynak, yol) => new RegExp("^" + kaynak.replace(/:\w+/g, "[^/]+") + "$").test(yol);

http.createServer((req, res) => {
  const ayar = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
  const url = new URL(req.url, "http://localhost");
  let yol = decodeURIComponent(url.pathname);

  for (const h of ayar.headers) if (esles(h.source, yol)) for (const { key, value } of h.headers) res.setHeader(key, value);
  // yerelde https yok ve dosyalar sürekli değişir
  res.removeHeader("Strict-Transport-Security");
  res.setHeader("Cache-Control", "no-store");

  const git = (adres) => { res.writeHead(302, { Location: adres }); res.end(); };
  const yon = ayar.redirects.find((r) => esles(r.source, yol));
  if (yon) return git(yon.destination);
  if (/\.html$/.test(yol)) return git((yol.replace(/(\/index)?\.html$/, "") || "/") + url.search);
  const yaz = ayar.rewrites.find((r) => esles(r.source, yol));
  if (yaz) yol = yaz.destination;
  if (yol.startsWith("/api/") || yol.startsWith("/_vercel/")) {
    res.writeHead(yol.startsWith("/api/") ? 503 : 404, { "Content-Type": "application/json" });
    return res.end('{"error":"Bu adres yalnızca canlıda çalışır."}');
  }

  const taban = path.join(SITE, yol === "/" ? "index.html" : yol);
  const dosya = [taban, taban + ".html"].find((f) => f.startsWith(SITE + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile());
  const son = dosya || path.join(SITE, "404.html");
  res.writeHead(dosya ? 200 : 404, { "Content-Type": TUR[path.extname(son)] || "application/octet-stream" });
  fs.createReadStream(son).pipe(res);
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}`));
