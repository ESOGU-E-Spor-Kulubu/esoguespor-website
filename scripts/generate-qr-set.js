/**
 * ESOGÜ E-Spor Kulübü — Logolu, Süresiz, Baskıya Hazır QR Seti Üreteci
 * ISO/IEC 18004 Byte Mode, Error Correction Level H (%30 hata düzeltme — logo için ideal)
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "baski", "qr-set");
const LOGO_PATH = path.join(ROOT, "logolar", "logotransparan.png");

const TARGETS = [
  { name: "qr-kayit", url: "https://esoguespor.org/kayit", label: "Ekip Başvuru Formu" },
  { name: "qr-linkler", url: "https://esoguespor.org/linkler", label: "Tüm Resmi Bağlantılar" },
  { name: "qr-whatsapp", url: "https://esoguespor.org/whatsapp", label: "WhatsApp Topluluğu" },
  { name: "qr-site", url: "https://esoguespor.org", label: "Resmi Web Sitesi" },
];

// Level H (Error Correction %30) için Versiyon 1..6 parametreleri:
// [totalCodewords, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data]
const VERSION_INFO_H = [
  null,
  [26, 17, 1, 9, 0, 0],     // v1 (max 7 byte)
  [44, 28, 1, 16, 0, 0],    // v2 (max 14 byte)
  [70, 22, 2, 13, 0, 0],    // v3 (max 24 byte)
  [100, 16, 4, 9, 0, 0],    // v4 (max 34 byte)
  [134, 22, 2, 11, 2, 12],  // v5 (max 44 byte)
  [172, 28, 4, 15, 0, 0],   // v6 (max 58 byte)
];

const ALIGNMENT_POS = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];

// Level H (binary 10) için BCH(15,5) format bitleri
function computeFormatBitsH(mask) {
  const data = (0b10 << 3) | mask;
  let rem = data << 10;
  const poly = 0x537;
  for (let bit = 14; bit >= 10; bit--) {
    if ((rem >> bit) & 1) rem ^= poly << (bit - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}
const FORMAT_BITS_H = Array.from({ length: 8 }, (_, m) => computeFormatBitsH(m));

// GF(256)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(function () {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(deg) {
  let poly = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const f = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], f);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const f = data[i] ^ rem[0];
    for (let j = 0; j < ecCount - 1; j++) rem[j] = rem[j + 1];
    rem[ecCount - 1] = 0;
    if (f !== 0) {
      for (let j = 0; j < ecCount; j++) rem[j] ^= gfMul(gen[j + 1], f);
    }
  }
  return rem;
}

function selectVersion(byteLen) {
  for (let v = 1; v < VERSION_INFO_H.length; v++) {
    const [, , g1b, g1d, g2b, g2d] = VERSION_INFO_H[v];
    const totalDataBytes = g1b * g1d + g2b * g2d;
    // 4-bit mode + 8-bit count + payload + 4-bit terminator
    if (byteLen + 2 <= totalDataBytes) return v;
  }
  throw new Error("URL çok uzun: " + byteLen);
}

function encodeData(bytes, version) {
  const [, , g1b, g1d, g2b, g2d] = VERSION_INFO_H[version];
  const totalDataCw = g1b * g1d + g2b * g2d;
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = totalDataCw * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const cw = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    cw.push(b);
  }
  let padIdx = 0;
  const pads = [0xec, 0x11];
  while (cw.length < totalDataCw) cw.push(pads[padIdx++ % 2]);
  return cw;
}

function interleave(dataCw, version) {
  const [, ecPerBlock, g1b, g1d, g2b, g2d] = VERSION_INFO_H[version];
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let i = 0; i < g1b; i++) {
    const blk = dataCw.slice(offset, offset + g1d);
    offset += g1d;
    dataBlocks.push(blk);
    ecBlocks.push(rsRemainder(blk, ecPerBlock));
  }
  for (let i = 0; i < g2b; i++) {
    const blk = dataCw.slice(offset, offset + g2d);
    offset += g2d;
    dataBlocks.push(blk);
    ecBlocks.push(rsRemainder(blk, ecPerBlock));
  }
  const out = [];
  const maxData = Math.max(g1d, g2d);
  for (let i = 0; i < maxData; i++) {
    for (const blk of dataBlocks) if (i < blk.length) out.push(blk[i]);
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const ec of ecBlocks) out.push(ec[i]);
  }
  return out;
}

function createMatrix(size) {
  return Array.from({ length: size }, () => new Uint8Array(size));
}

function placeFunctions(m, f, version) {
  const size = m.length;
  const set = (r, c, v) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      m[r][c] = v ? 1 : 0;
      f[r][c] = 1;
    }
  };
  const finder = (sr, sc) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark = inside && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        set(sr + dr, sc + dc, dark);
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  set(size - 8, 8, 1); // Dark module

  const pos = ALIGNMENT_POS[version];
  for (const r of pos) {
    for (const c of pos) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }
  // Reserve format info areas
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) { f[8][i] = 1; f[i][8] = 1; }
  }
  for (let i = 0; i < 8; i++) f[8][size - 1 - i] = 1;
  for (let i = 0; i < 7; i++) f[size - 1 - i][8] = 1;
}

function placeData(m, f, fullCw) {
  const size = m.length;
  const bits = [];
  for (const cw of fullCw) {
    for (let i = 7; i >= 0; i--) bits.push((cw >> i) & 1);
  }
  let idx = 0;
  let up = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = up ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!f[r][c]) {
          m[r][c] = idx < bits.length ? bits[idx++] : 0;
        }
      }
    }
    up = !up;
  }
}

function maskCond(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function applyMask(base, f, mask) {
  const size = base.length;
  const out = createMatrix(size);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      out[r][c] = f[r][c] ? base[r][c] : base[r][c] ^ (maskCond(mask, r, c) ? 1 : 0);
    }
  }
  return out;
}

function writeFormat(m, mask) {
  const size = m.length;
  const bits = FORMAT_BITS_H[mask];
  const bit = (i) => (bits >> i) & 1;
  const coords1 = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
  for (let i = 0; i < 15; i++) m[coords1[i][0]][coords1[i][1]] = bit(14 - i);
  for (let i = 0; i < 7; i++) m[size - 1 - i][8] = bit(i);
  for (let i = 0; i < 8; i++) m[8][size - 8 + i] = bit(7 + i);
}

function penalty(m) {
  const size = m.length;
  let score = 0;
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (m[r][c] === m[r][c - 1]) { run++; if (run === 5) score += 3; else if (run > 5) score += 1; }
      else run = 1;
    }
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (m[r][c] === m[r - 1][c]) { run++; if (run === 5) score += 3; else if (run > 5) score += 1; }
      else run = 1;
    }
  }
  let dark = 0;
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) dark += m[r][c];
  score += Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
  return score;
}

function generateQrMatrixH(text) {
  const bytes = Array.from(Buffer.from(text, "utf8"));
  const version = selectVersion(bytes.length);
  const size = version * 4 + 17;
  const fullCw = interleave(encodeData(bytes, version), version);
  const base = createMatrix(size);
  const f = createMatrix(size);
  placeFunctions(base, f, version);
  placeData(base, f, fullCw);

  let best = null;
  let bestP = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const cand = applyMask(base, f, mask);
    writeFormat(cand, mask);
    const p = penalty(cand);
    if (p < bestP) { bestP = p; best = cand; }
  }
  return best;
}

function buildBrandedSvg(matrix, logoBase64) {
  const size = matrix.length;
  const margin = 4;
  const total = size + margin * 2;
  const center = total / 2;
  // Level H (%30) toleransı içinde güvenli merkez boşluk (~%21 genişlik)
  const badgeRadius = size * 0.135;
  const logoBox = badgeRadius * 1.62;

  const parts = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!matrix[r][c]) continue;
      const mx = c + margin + 0.5;
      const my = r + margin + 0.5;
      if (Math.hypot(mx - center, my - center) < badgeRadius + 0.55) continue;
      parts.push(`M${c + margin},${r + margin}h1v1h-1z`);
    }
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="1200" height="1200" shape-rendering="crispEdges">`,
    `  <rect width="${total}" height="${total}" rx="2.2" fill="#ffffff"/>`,
    `  <path d="${parts.join("")}" fill="#090c19"/>`,
    `  <circle cx="${center}" cy="${center}" r="${badgeRadius.toFixed(2)}" fill="#ffffff" stroke="#19256E" stroke-width="0.28"/>`,
    `  <image href="data:image/png;base64,${logoBase64}" x="${(center - logoBox / 2).toFixed(2)}" y="${(center - logoBox / 2).toFixed(2)}" width="${logoBox.toFixed(2)}" height="${logoBox.toFixed(2)}" preserveAspectRatio="xMidYMid meet"/>`,
    `</svg>`,
  ].join("\n");
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const logoBase64 = fs.readFileSync(LOGO_PATH).toString("base64");
  const matricesJson = [];

  for (const t of TARGETS) {
    const matrix = generateQrMatrixH(t.url);
    const svg = buildBrandedSvg(matrix, logoBase64);
    fs.writeFileSync(path.join(OUT_DIR, `${t.name}.svg`), svg, "utf8");
    matricesJson.push({
      name: t.name,
      url: t.url,
      label: t.label,
      size: matrix.length,
      rows: matrix.map((r) => Array.from(r)),
    });
    console.log(`SVG created: qr-set/${t.name}.svg (${matrix.length}x${matrix.length}, ECC-H)`);
  }

  const tmpJson = path.join(OUT_DIR, "_matrices.tmp.json");
  fs.writeFileSync(tmpJson, JSON.stringify(matricesJson), "utf8");

  // Windows .NET System.Drawing ile 1200x1200 yüksek çözünürlüklü logolu PNG üret
  const psScript = `
Add-Type -AssemblyName System.Drawing
$items = Get-Content -Raw -Path '${tmpJson.replace(/'/g, "''")}' | ConvertFrom-Json
$logo = [System.Drawing.Image]::FromFile('${LOGO_PATH.replace(/'/g, "''")}')
$darkBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(9, 12, 25))
$whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$ringPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(25, 37, 110), 8)

foreach ($it in $items) {
  $px = 1200
  $margin = 4
  $n = [int]$it.size
  $total = $n + $margin * 2
  $cell = [double]$px / $total
  $center = $px / 2.0
  $badgeR = $n * 0.135 * $cell

  $bmp = New-Object System.Drawing.Bitmap($px, $px)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::White)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::None

  for ($r = 0; $r -lt $n; $r++) {
    $row = $it.rows[$r]
    for ($c = 0; $c -lt $n; $c++) {
      if ($row[$c] -ne 1) { continue }
      $cx = ($c + $margin + 0.5) * $cell
      $cy = ($r + $margin + 0.5) * $cell
      $dist = [Math]::Sqrt(($cx - $center)*($cx - $center) + ($cy - $center)*($cy - $center))
      if ($dist -lt ($badgeR + $cell * 0.55)) { continue }
      $x0 = [int][Math]::Floor(($c + $margin) * $cell)
      $y0 = [int][Math]::Floor(($r + $margin) * $cell)
      $x1 = [int][Math]::Ceiling(($c + $margin + 1) * $cell)
      $y1 = [int][Math]::Ceiling(($r + $margin + 1) * $cell)
      $g.FillRectangle($darkBrush, $x0, $y0, ($x1 - $x0), ($y1 - $y0))
    }
  }

  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.FillEllipse($whiteBrush, [float]($center - $badgeR), [float]($center - $badgeR), [float]($badgeR * 2), [float]($badgeR * 2))
  $g.DrawEllipse($ringPen, [float]($center - $badgeR), [float]($center - $badgeR), [float]($badgeR * 2), [float]($badgeR * 2))

  $logoSize = $badgeR * 1.58
  $ratio = [Math]::Min($logoSize / $logo.Width, $logoSize / $logo.Height)
  $lw = [float]($logo.Width * $ratio)
  $lh = [float]($logo.Height * $ratio)
  $g.DrawImage($logo, [float]($center - $lw / 2), [float]($center - $lh / 2), $lw, $lh)

  $outPng = Join-Path '${OUT_DIR.replace(/'/g, "''")}' ($it.name + '.png')
  $bmp.Save($outPng, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
  Write-Output ("PNG created: qr-set/" + $it.name + ".png")
}

$logo.Dispose()
$darkBrush.Dispose()
$whiteBrush.Dispose()
$ringPen.Dispose()
`;

  const out = execFileSync("powershell", ["-NoProfile", "-Command", psScript], { encoding: "utf8" });
  console.log(out.trim());
  fs.unlinkSync(tmpJson);
}

main();
