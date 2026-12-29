/**
 * ESOGÜ E-Spor Kulübü — Dijital Player Pass Doğrulama API'si (Vercel Serverless)
 *
 * Üç mod (POST JSON gövdesi):
 *   1. Kart sahibi, özel link ile:   { "token": "<TOKEN veya ps1.… oturum anahtarı>" }
 *   2. Kart sahibi, kod + PIN ile:   { "code": "ESOGU-042", "pin": "123456" }
 *   3. İşletme, QR ile doğrulama:    { "verify": "<VerifyToken>" }
 *      Bu mod yalnızca doğrulama bilgisi döner (ad, statü, dönem, aktiflik, maskeli öğrenci no);
 *      giriş anahtarı, üye kodu veya QR kimliği döndürmez.
 *
 * Okunan Google E-Tablo ("API" sayfası, Web'de yayınlanmış CSV) sütunları:
 *   - Üye Kodu, Ad Soyad (zorunlu)
 *   - Öğrenci No   (Apps Script maskeli yazar: ••••1042; düz gelirse API maskeler)
 *   - Statü        (Üye | Ekip Üyesi | Takım Oyuncusu | Yönetim Kurulu)
 *   - Dönem, Durum (AKTİF | PASİF)
 *   - TokenHash    (sha256(token), hex) — eski kurulumda düz "Token" sütunu da desteklenir
 *   - PinHash      ("h1:" + HMAC-SHA256(PASS_PIN_PEPPER, KOD + ":" + PIN), hex) — eski kurulumda düz "PIN" de desteklenir
 *   - VerifyToken  (QR'da kullanılan ayrı doğrulama kimliği)
 *
 * Ortam değişkenleri:
 *   - PASS_SHEET_CSV_URL        (zorunlu) "API" sayfasının adresi: Apps Script web uygulaması (/exec)
 *                               ya da eski kurulumda "Web'de yayınla" CSV adresi
 *   - PASS_SHEET_KEY            Tanımlıysa adres Apps Script web uygulaması sayılır ve bu anahtar istek
 *                               gövdesinde gönderilir. Böylece API sekmesi herkese açık yayınlanmaz.
 *   - PASS_PIN_PEPPER           (önerilir) PIN hash'i ve oturum anahtarları için gizli değer; Apps Script'teki ile aynı olmalı
 *   - PASS_ALLOW_PLAIN_PIN      "0" yapılırsa düz PIN sütunu artık kabul edilmez (geçiş bitince)
 *   - UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN (veya KV_REST_API_URL / KV_REST_API_TOKEN)
 *                               Tanımlıysa deneme sınırları kalıcı tutulur; yoksa sunucu belleğine düşer.
 */

const crypto = require("crypto");

const CACHE_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

// Deneme sınırları (yalnızca hatalı denemeler sayılır):
//   - IP başına 10 dakikada 20
//   - Aynı IP'den aynı üye koduna 24 saatte 10
//   - Tüm IP'lerden aynı üye koduna 24 saatte 100 (dağıtık denemeye karşı; yüksek tutulur ki
//     üye kodunu bilen biri birkaç yanlış PIN ile üyenin girişini kilitleyemesin)
const RATE_LIMIT_IP = { max: 20, windowS: 10 * 60 };
const RATE_LIMIT_CODE_IP = { max: 10, windowS: 24 * 60 * 60 };
const RATE_LIMIT_CODE = { max: 100, windowS: 24 * 60 * 60 };
const RATE_LIMIT_MAX_ENTRIES = 2000;
const MAX_BODY_BYTES = 8192;
const SHEET_CACHE_TTL_MS = 45_000;
const PIN_PATTERN = /^\d{4,6}$/;

const failedAttempts = new Map();
let cachedRows = null;
let fetchedAt = 0;
let inFlightPromise = null;

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  for (const [k, v] of Object.entries(CACHE_HEADERS)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(payload));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function timingSafeStringEqual(a, b) {
  const strA = String(a || "");
  const strB = String(b || "");
  if (!strA || !strB) return false;
  const hashA = crypto.createHash("sha256").update(strA, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(strB, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function sha256Hex(value) {
  return crypto.createHash("sha256").update(String(value), "utf8").digest("hex");
}

function getPepper() {
  return String(process.env.PASS_PIN_PEPPER || "").trim();
}

function normalizeCodeForHash(code) {
  return String(code || "").trim().toUpperCase();
}

// Apps Script'teki hashPin_ ile birebir aynı olmalı
function computePinHash(code, pin, pepper) {
  return (
    "h1:" +
    crypto
      .createHmac("sha256", pepper)
      .update(normalizeCodeForHash(code) + ":" + String(pin), "utf8")
      .digest("hex")
  );
}

// Kod + PIN ile girişten sonra cihaza kaydedilen oturum anahtarı (token'ın kendisi tabloda tutulmadığı için)
function makeSessionToken(code, tokenHash, pepper) {
  const normCode = normalizeCodeForHash(code);
  const codePart = Buffer.from(normCode, "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", pepper)
    .update("session:" + normCode + ":" + tokenHash, "utf8")
    .digest("base64url");
  return "ps1." + codePart + "." + sig;
}

function parseSessionToken(value) {
  const m = /^ps1\.([A-Za-z0-9_-]{1,40})\.([A-Za-z0-9_-]{43})$/.exec(String(value || ""));
  if (!m) return null;
  try {
    const code = Buffer.from(m[1], "base64url").toString("utf8");
    return code ? { code } : null;
  } catch {
    return null;
  }
}

function maskStudentNo(value) {
  const s = String(value || "").trim();
  if (!s || s.includes("•") || s.length <= 4) return s;
  return "•".repeat(Math.min(6, s.length - 4)) + s.slice(-4);
}

function getClientIp(req) {
  const headers = req && req.headers ? req.headers : {};
  const vercelForwarded = headers["x-vercel-forwarded-for"];
  if (typeof vercelForwarded === "string" && vercelForwarded.trim()) {
    return vercelForwarded.split(",")[0].trim().slice(0, 64);
  }
  const realIp = headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim().slice(0, 64);
  }
  const forwarded = headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim().slice(0, 64);
  }
  const remote = req && req.socket && req.socket.remoteAddress;
  return typeof remote === "string" && remote ? remote.slice(0, 64) : "unknown";
}

/* ----------------------------------------------------------------------------
 * Deneme sınırı deposu: Upstash Redis (REST, bağımlılıksız) varsa kalıcı, yoksa bellek içi
 * Anahtarlarda IP ve üye kodu düz tutulmaz, kısaltılmış SHA-256 özeti kullanılır.
 * -------------------------------------------------------------------------- */

function rateLimitKey(kind, value) {
  return "pp:rl:" + kind + ":" + sha256Hex(value).slice(0, 32);
}

function getUpstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

async function upstashPipeline(commands) {
  const cfg = getUpstashConfig();
  if (!cfg) return null;
  try {
    const response = await fetch(cfg.url + "/pipeline", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + cfg.token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!Array.isArray(data) || data.some((item) => !item || item.error)) return null;
    return data.map((item) => item.result);
  } catch {
    return null;
  }
}

function pruneMemoryLimits(now) {
  if (failedAttempts.size <= RATE_LIMIT_MAX_ENTRIES) return;
  for (const [key, entry] of failedAttempts) {
    if (entry.resetAt <= now) failedAttempts.delete(key);
  }
  if (failedAttempts.size > RATE_LIMIT_MAX_ENTRIES) {
    const overflow = failedAttempts.size - RATE_LIMIT_MAX_ENTRIES;
    let removed = 0;
    for (const key of failedAttempts.keys()) {
      failedAttempts.delete(key);
      if (++removed >= overflow) break;
    }
  }
}

function memoryGet(key, now) {
  const entry = failedAttempts.get(key);
  if (!entry) return null;
  if (entry.resetAt <= now) {
    failedAttempts.delete(key);
    return null;
  }
  return entry;
}

// limits: [{ key, max, windowS }]
// Denemeyi kontrolden ÖNCE sayar; böylece aynı anda gelen istekler sınırı aşamaz.
// Dönüş: sınır aşıldıysa bekleme süresi (sn), aşılmadıysa 0. Başarılı veya sonuçsuz
// denemeler releaseAttempt ile geri alınır, yani sayaçta yalnızca hatalı denemeler kalır.
async function reserveAttempt(limits) {
  const remote = await upstashPipeline(
    limits.flatMap((l) => [
      ["INCR", l.key],
      ["EXPIRE", l.key, l.windowS, "NX"],
      ["TTL", l.key],
    ])
  );
  const now = Date.now();
  if (!remote) pruneMemoryLimits(now);
  let retryAfter = 0;
  limits.forEach((l, i) => {
    let count;
    let ttl;
    if (remote) {
      count = Number(remote[3 * i]) || 0;
      ttl = Number(remote[3 * i + 2]) || 0;
    } else {
      let entry = memoryGet(l.key, now);
      if (!entry) {
        entry = { count: 0, resetAt: now + l.windowS * 1000 };
        failedAttempts.set(l.key, entry);
      }
      count = ++entry.count;
      ttl = Math.ceil((entry.resetAt - now) / 1000);
    }
    if (count > l.max) retryAfter = Math.max(retryAfter, ttl > 0 ? ttl : l.windowS);
  });
  // Engellenen istek hiçbir sayacı artırmaz (tek IP, üye kodunun genel sınırını dolduramasın)
  if (retryAfter > 0) await releaseAttempt(limits);
  return retryAfter;
}

async function releaseAttempt(limits, clearKey) {
  const commands = limits.map((l) => (l.key === clearKey ? ["DEL", l.key] : ["DECR", l.key]));
  if (await upstashPipeline(commands)) return;
  const now = Date.now();
  for (const l of limits) {
    const entry = memoryGet(l.key, now);
    if (!entry) continue;
    if (l.key === clearKey || entry.count <= 1) failedAttempts.delete(l.key);
    else entry.count -= 1;
  }
}

async function readJsonBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "object" && !Buffer.isBuffer(req.body) && !Array.isArray(req.body)) {
      return { ok: true, body: req.body };
    }
    const raw = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : String(req.body);
    if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
      return { ok: false, statusCode: 413 };
    }
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return { ok: true, body: parsed };
      }
      return { ok: false, statusCode: 400 };
    } catch {
      return { ok: false, statusCode: 400 };
    }
  }

  return new Promise((resolve) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    req.on("data", (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        finish({ ok: false, statusCode: 413 });
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (settled) return;
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        finish({ ok: false, statusCode: 400 });
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          finish({ ok: true, body: parsed });
        } else {
          finish({ ok: false, statusCode: 400 });
        }
      } catch {
        finish({ ok: false, statusCode: 400 });
      }
    });
    req.on("error", () => finish({ ok: false, statusCode: 400 }));
  });
}

function normalizeKey(value) {
  return String(value || "")
    .replace(/^\uFEFF/, "")
    .trim()
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]/g, "");
}

function detectDelimiter(text) {
  const firstLine = text.split(/\r?\n/, 1)[0] || "";
  const commas = (firstLine.match(/,/g) || []).length;
  const semis = (firstLine.match(/;/g) || []).length;
  return semis > commas ? ";" : ",";
}

function parseCsv(text) {
  const delimiter = detectDelimiter(text);
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.length > 0));
}

function isPlaceholderValue(rawVal) {
  const norm = normalizeKey(rawVal);
  if (!norm) return true;
  return (
    norm === "opsiyonel" ||
    norm === "yok" ||
    norm === "bos" ||
    norm === "none" ||
    norm === "null" ||
    norm === "na" ||
    norm === "optional"
  );
}

function findColumnIndex(headers, candidates) {
  for (const candidate of candidates) {
    const idx = headers.indexOf(candidate);
    if (idx !== -1) return idx;
  }
  return -1;
}

function resolveTier(statuRaw) {
  const norm = normalizeKey(statuRaw);
  if (
    norm.includes("yonetim") ||
    norm.includes("baskan") ||
    norm.includes("board") ||
    norm.includes("kurul")
  ) {
    return { tier: "board", label: statuRaw || "Yönetim Kurulu" };
  }
  if (norm.includes("ekip") || norm.includes("crew") || norm.includes("team")) {
    return { tier: "team", label: statuRaw || "Ekip Üyesi" };
  }
  if (
    norm.includes("takim") ||
    norm.includes("oyuncu") ||
    norm.includes("roster") ||
    norm.includes("atakimi") ||
    norm.includes("player")
  ) {
    return { tier: "player", label: statuRaw || "Takım Oyuncusu" };
  }
  return { tier: "member", label: statuRaw || "Üye" };
}

function isStatusActive(statusRaw) {
  const norm = normalizeKey(statusRaw);
  if (!norm) return false;
  return (
    norm === "aktif" ||
    norm === "active" ||
    norm === "evet" ||
    norm === "gecerli" ||
    norm === "1" ||
    norm === "true" ||
    norm === "onayli"
  );
}

function appendCacheBuster(rawUrl) {
  try {
    const u = new URL(rawUrl);
    u.searchParams.set("_t", String(Date.now()));
    return u.toString();
  } catch {
    return rawUrl;
  }
}

function isHtmlDocument(text) {
  const head = String(text || "")
    .replace(/^\uFEFF/, "")
    .trimStart()
    .slice(0, 256)
    .toLowerCase();
  return (
    head.startsWith("<!doctype html") ||
    head.startsWith("<html") ||
    head.startsWith("<head") ||
    head.startsWith("<body") ||
    head.startsWith("<script")
  );
}

async function getSheetRows(sheetUrl) {
  const now = Date.now();
  if (cachedRows && now - fetchedAt < SHEET_CACHE_TTL_MS) {
    return cachedRows;
  }
  if (inFlightPromise) {
    return inFlightPromise;
  }

  const sheetKey = String(process.env.PASS_SHEET_KEY || "").trim();
  const promise = (async () => {
    const headers = {
      "User-Agent": "ESOGU-Espor-PlayerPass/1.3",
      Accept: "text/csv,text/plain,*/*",
    };
    // Anahtarlı kurulum: Apps Script doPost anahtarı gövdeden okur, ardından içeriği
    // script.googleusercontent.com adresine yönlendirir (fetch bunu GET ile izler).
    const response = sheetKey
      ? await fetch(sheetUrl, {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ key: sheetKey }).toString(),
          redirect: "follow",
          signal: AbortSignal.timeout(10000),
        })
      : await fetch(appendCacheBuster(sheetUrl), {
          headers,
          redirect: "follow",
          signal: AbortSignal.timeout(7000),
        });

    if (!response.ok) {
      throw new Error(`Sheet HTTP ${response.status}`);
    }

    const contentType = String(response.headers.get("content-type") || "").toLowerCase();
    const csvText = await response.text();
    if (contentType.includes("text/html") || isHtmlDocument(csvText)) {
      throw new Error("Upstream returned HTML instead of CSV");
    }
    if (csvText.trim() === "DENIED") {
      throw new Error("Sheet web app rejected PASS_SHEET_KEY");
    }

    const rows = parseCsv(csvText);
    cachedRows = rows;
    fetchedAt = Date.now();
    return rows;
  })();

  inFlightPromise = promise;
  try {
    return await promise;
  } finally {
    if (inFlightPromise === promise) {
      inFlightPromise = null;
    }
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    sendJson(res, 405, { ok: false, error: "METHOD_NOT_ALLOWED" });
    return;
  }

  const sheetUrl = process.env.PASS_SHEET_CSV_URL;
  if (!sheetUrl) {
    sendJson(res, 503, {
      ok: false,
      error: "NOT_CONFIGURED",
      message: "Player Pass doğrulama servisi şu an yapılandırılmadı.",
    });
    return;
  }

  const parsedBody = await readJsonBody(req);
  if (!parsedBody.ok) {
    sendJson(res, parsedBody.statusCode, {
      ok: false,
      error: "INVALID_CODE",
      message: "Geçerli bir üye kodu veya doğrulama linki girin.",
    });
    return;
  }

  const body = parsedBody.body;
  const pickString = (...keys) => {
    for (const k of keys) {
      if (typeof body[k] === "string") return body[k].trim();
    }
    return "";
  };
  const rawVerify = pickString("verify", "v");
  const rawTokenOrId = rawVerify ? "" : pickString("token", "id", "t");
  const rawCode = pickString("code");
  const rawPin = pickString("pin");

  const isVerifyLogin = Boolean(rawVerify);
  const isPinLogin = !isVerifyLogin && Boolean(rawCode && rawPin);
  const isTokenLogin = !isVerifyLogin && !isPinLogin && Boolean(rawTokenOrId);

  if (
    (!isVerifyLogin && !isPinLogin && !isTokenLogin) ||
    rawVerify.length > 128 ||
    rawTokenOrId.length > 128 ||
    rawCode.length > 64 ||
    (isPinLogin && !PIN_PATTERN.test(rawPin))
  ) {
    sendJson(res, 400, {
      ok: false,
      error: "INVALID_CODE",
      message: "Geçerli bir üye kodu + 6 haneli PIN veya doğrulama linki girin.",
    });
    return;
  }

  const clientIp = getClientIp(req);
  const activeLimits = [{ key: rateLimitKey("ip", clientIp), ...RATE_LIMIT_IP }];
  let codeIpKey = "";
  if (isPinLogin) {
    const codeKey = normalizeKey(rawCode);
    codeIpKey = rateLimitKey("codeip", codeKey + "|" + clientIp);
    activeLimits.push(
      { key: codeIpKey, ...RATE_LIMIT_CODE_IP },
      { key: rateLimitKey("code", codeKey), ...RATE_LIMIT_CODE }
    );
  }

  const retryAfter = await reserveAttempt(activeLimits);
  if (retryAfter > 0) {
    res.setHeader("Retry-After", String(retryAfter));
    sendJson(res, 429, {
      ok: false,
      error: "RATE_LIMITED",
      retryAfter,
      message: "Çok fazla hatalı deneme yapıldı. Lütfen bir süre bekleyip tekrar deneyin.",
    });
    return;
  }

  let rows;
  try {
    rows = await getSheetRows(sheetUrl);
  } catch {
    await releaseAttempt(activeLimits);
    sendJson(res, 502, {
      ok: false,
      error: "UPSTREAM_ERROR",
      message: "Üye doğrulama servisine şu an ulaşılamıyor. Lütfen tekrar deneyin.",
    });
    return;
  }

  if (rows.length < 2) {
    await releaseAttempt(activeLimits);
    sendJson(res, 404, {
      ok: false,
      error: "NOT_FOUND",
      message: "Kayıtlı üye bulunamadı.",
    });
    return;
  }

  const headers = rows[0].map(normalizeKey);
  const colCode = findColumnIndex(headers, ["uyekodu", "uyeno", "uyenumarasi", "kod", "code", "id", "passid"]);
  const colTokenHash = findColumnIndex(headers, ["tokenhash", "tokenozeti"]);
  const colToken = findColumnIndex(headers, ["token", "gizlikod", "dogrulamakodu", "secret"]);
  const colPinHash = findColumnIndex(headers, ["pinhash", "pinozeti"]);
  const colPin = findColumnIndex(headers, ["pin", "pinkodu", "pincode", "sifre", "parola", "passcode"]);
  const colVerify = findColumnIndex(headers, ["verifytoken", "verifyid", "dogrulamakimligi", "qrkimligi"]);
  const colName = findColumnIndex(headers, ["adsoyad", "adisoyadi", "isim", "ad", "name", "fullname"]);
  const colStudentNo = findColumnIndex(headers, [
    "ogrencino", "ogrencinumarasi", "ogrencinumaraniz", "ogrno", "okulno", "okulnumarasi",
    "studentno", "studentid", "studentnumber", "numara", "no",
  ]);
  const colStatusRole = findColumnIndex(headers, ["statu", "rol", "kademe", "role", "tier", "unvan"]);
  const colTerm = findColumnIndex(headers, ["donem", "gecerlilik", "gecerlilikdonemi", "term", "sezon", "yil"]);
  const colActive = findColumnIndex(headers, ["durum", "anlikdurum", "status", "aktif", "active"]);

  if (colCode === -1 || colName === -1) {
    await releaseAttempt(activeLimits);
    sendJson(res, 500, {
      ok: false,
      error: "INVALID_SHEET_SCHEMA",
      message: "Üye doğrulama servisinde geçici bir yapılandırma sorunu oluştu. Lütfen daha sonra tekrar deneyin.",
    });
    return;
  }

  const pepper = getPepper();
  const allowPlainPin = String(process.env.PASS_ALLOW_PLAIN_PIN || "").trim() !== "0";
  const cell = (r, col) => {
    if (col === -1) return "";
    const v = (r[col] || "").trim();
    return isPlaceholderValue(v) ? "" : v;
  };
  const readRow = (r) => {
    const plainToken = cell(r, colToken);
    const storedHash = cell(r, colTokenHash).toLowerCase();
    return {
      code: (r[colCode] || "").trim(),
      plainToken,
      tokenHash: storedHash || (plainToken ? sha256Hex(plainToken) : ""),
      pin: cell(r, colPinHash) || cell(r, colPin),
      verifyToken: cell(r, colVerify),
    };
  };

  const sessionInfo = isTokenLogin ? parseSessionToken(rawTokenOrId) : null;
  const queryCodeKey = isPinLogin
    ? normalizeKey(rawCode)
    : sessionInfo
      ? normalizeKey(sessionInfo.code)
      : "";
  const tokenInputHash = isTokenLogin && !sessionInfo ? sha256Hex(rawTokenOrId) : "";
  const verifyInputHash = isVerifyLogin && colVerify === -1 ? sha256Hex(rawVerify) : "";

  let match = null;
  let matchInfo = null;
  let pinMisconfigured = false;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const info = readRow(r);
    if (!info.code) continue;
    // Fail-closed: kimlik bilgisi olmayan satır hiçbir modda eşleşmez
    if (!info.tokenHash && !info.pin && !info.verifyToken) continue;

    if (isVerifyLogin) {
      const ok =
        colVerify !== -1
          ? Boolean(info.verifyToken) && timingSafeStringEqual(info.verifyToken, rawVerify)
          : Boolean(info.tokenHash) && timingSafeStringEqual(info.tokenHash, verifyInputHash);
      if (ok) {
        match = r;
        matchInfo = info;
        break;
      }
      continue;
    }

    if (isPinLogin || sessionInfo) {
      if (normalizeKey(info.code) !== queryCodeKey) continue;
      if (isPinLogin) {
        if (info.pin.startsWith("h1:")) {
          if (!pepper) {
            pinMisconfigured = true;
          } else if (timingSafeStringEqual(info.pin.toLowerCase(), computePinHash(info.code, rawPin, pepper))) {
            match = r;
            matchInfo = info;
          }
        } else if (info.pin && allowPlainPin && timingSafeStringEqual(info.pin, rawPin)) {
          match = r;
          matchInfo = info;
        }
      } else if (pepper && info.tokenHash) {
        const expected = makeSessionToken(info.code, info.tokenHash, pepper);
        if (timingSafeStringEqual(expected, rawTokenOrId)) {
          match = r;
          matchInfo = info;
        }
      }
      break;
    }

    if (info.tokenHash && timingSafeStringEqual(info.tokenHash, tokenInputHash)) {
      match = r;
      matchInfo = info;
      break;
    }
  }

  if (pinMisconfigured && !match) {
    await releaseAttempt(activeLimits);
    sendJson(res, 503, {
      ok: false,
      error: "NOT_CONFIGURED",
      message: "Player Pass doğrulama servisi şu an yapılandırılıyor. Lütfen daha sonra tekrar deneyin.",
    });
    return;
  }

  if (!match) {
    // Hatalı deneme: reserveAttempt'in saydığı deneme sayaçta kalır
    if (isPinLogin) {
      // PIN denemelerinde hafif yavaşlatma (kaba kuvvet koruması)
      await sleep(350);
      sendJson(res, 401, {
        ok: false,
        error: "INVALID_CREDENTIALS",
        message: "Üye kodu veya PIN hatalı. Lütfen kontrol edip tekrar deneyin.",
      });
      return;
    }

    sendJson(res, 404, {
      ok: false,
      error: "NOT_FOUND",
      message: isVerifyLogin
        ? "Bu QR kod geçerli bir Player Pass'e ait değil ya da güncel değil. Üyeden kartını yenileyip QR'ı tekrar göstermesini isteyin."
        : "Bu bağlantıya ait bir Player Pass kaydı bulunamadı. Üye Kodu ve PIN ile giriş yapmayı deneyin.",
    });
    return;
  }

  await releaseAttempt(activeLimits, codeIpKey);

  const statuText = colStatusRole !== -1 ? (match[colStatusRole] || "").trim() : "";
  const { tier, label } = resolveTier(statuText);
  const active = colActive !== -1 ? isStatusActive(match[colActive]) : false;
  const rawStudentNo = colStudentNo !== -1 ? (match[colStudentNo] || "").trim() : "";
  const studentNo = isPlaceholderValue(rawStudentNo) ? "" : maskStudentNo(rawStudentNo);
  const term = colTerm !== -1 && match[colTerm] ? match[colTerm].trim() : "2026–2027";
  const publicMember = {
    name: (match[colName] || "").trim(),
    studentNo,
    role: label,
    tier,
    term,
    active,
    statusText: active ? "AKTİF" : "PASİF",
  };

  // İşletme doğrulaması: yalnızca doğrulama bilgisi, hiçbir anahtar veya üye kodu yok
  if (isVerifyLogin) {
    sendJson(res, 200, {
      ok: true,
      mode: "verify",
      verifiedAt: new Date().toISOString(),
      member: publicMember,
    });
    return;
  }

  let passToken = "";
  if (isTokenLogin) {
    passToken = rawTokenOrId;
  } else if (matchInfo.plainToken) {
    passToken = matchInfo.plainToken;
  } else if (pepper && matchInfo.tokenHash) {
    passToken = makeSessionToken(matchInfo.code, matchInfo.tokenHash, pepper);
  }
  // QR kimliği: ayrı VerifyToken; eski kurulumda (sütun yoksa) geriye dönük olarak düz token
  const verifyToken = matchInfo.verifyToken || (colVerify === -1 ? matchInfo.plainToken : "");

  sendJson(res, 200, {
    ok: true,
    mode: "owner",
    verifiedAt: new Date().toISOString(),
    passToken,
    verifyToken,
    member: { code: matchInfo.code, ...publicMember },
  });
};
