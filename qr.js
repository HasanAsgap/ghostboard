/**
 * GhostBoard — minimal QR Code encoder (pure logic, no DOM, no network).
 *
 * Byte mode, error-correction level L, versions 1–10. Written for one
 * job: sharing a single notice (or a small packet) as a QR code a
 * second phone can scan, with no server and no library.
 *
 * This is a from-scratch implementation of ISO/IEC 18004 for the
 * subset above. It is verified in tests/qr.test.js three independent
 * ways: the format-information table (all 8 masks, EC level L), the
 * version-information words (versions 7–10), and a Reed–Solomon
 * syndrome check recomputed with an independent GF(256) in the test
 * (every block's syndromes must be zero). A QR code that fails any of
 * those checks is not shipped.
 *
 * UMD-style so it works in the browser (loaded before app.js) and in
 * Node tests (require). No dependencies.
 */

'use strict';

/* ------------------------------------------------------------------ */
/* QR tables — EC level L only (versions 1–10)                         */
/* ------------------------------------------------------------------ */

/* Per version: total codewords, ECC codewords per block, and the data
 * codeword count of each block (in order). Sums checked in tests. */
var VERSIONS = [
  null,
  { total: 26,  ecc: 7,  blocks: [19] },
  { total: 44,  ecc: 10, blocks: [34] },
  { total: 70,  ecc: 15, blocks: [55] },
  { total: 100, ecc: 20, blocks: [80] },
  { total: 134, ecc: 26, blocks: [108] },
  { total: 172, ecc: 18, blocks: [68, 68] },
  { total: 196, ecc: 20, blocks: [78, 78] },
  { total: 242, ecc: 24, blocks: [97, 97] },
  { total: 292, ecc: 30, blocks: [116, 116] },
  { total: 346, ecc: 18, blocks: [68, 68, 69, 69] }
];

/* Alignment-pattern centers per version. */
var ALIGNMENT = [
  null,
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50]
];

var MAX_VERSION = 10;
var EC_LEVEL_BITS = 1; /* L = 01 */

/* ------------------------------------------------------------------ */
/* GF(256) — primitive polynomial 0x11D, generator 2                   */
/* ------------------------------------------------------------------ */

var GF_EXP = new Array(512);
var GF_LOG = new Array(256);
(function initGf() {
  var x = 1;
  for (var i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11D;
  }
  for (var j = 255; j < 512; j++) GF_EXP[j] = GF_EXP[j - 255];
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

/** Generator polynomial of given degree (coefficients, highest first). */
function rsGenerator(degree) {
  var poly = [1];
  for (var i = 0; i < degree; i++) {
    var next = new Array(poly.length + 1).fill(0);
    for (var j = 0; j < poly.length; j++) {
      /* Multiply by (x - a^i): x*P keeps each coefficient's index,
       * a^i*P drops it one degree (index + 1). In GF(2), minus is plus. */
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

/** Reed–Solomon ECC codewords for a data block (degree = ecc length). */
function rsEcc(data, degree) {
  var gen = rsGenerator(degree);
  var res = new Array(degree).fill(0);
  for (var i = 0; i < data.length; i++) {
    var factor = data[i] ^ res[0];
    res.shift();
    res.push(0);
    for (var j = 0; j < degree; j++) {
      res[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return res;
}

/* ------------------------------------------------------------------ */
/* Format + version information (BCH)                                  */
/* ------------------------------------------------------------------ */

function formatInfo(mask) {
  var data = (EC_LEVEL_BITS << 3) | mask;
  var rem = data;
  for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

function versionInfo(version) {
  var rem = version;
  for (var i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1F25);
  return (version << 12) | rem;
}

/* ------------------------------------------------------------------ */
/* Data encoding (byte mode)                                           */
/* ------------------------------------------------------------------ */

/** UTF-8 bytes of a string (works in browser and Node, no TextEncoder). */
function utf8Bytes(str) {
  var bytes = [];
  for (var i = 0; i < str.length; i++) {
    var c = str.charCodeAt(i);
    if (c < 0x80) {
      bytes.push(c);
    } else if (c < 0x800) {
      bytes.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F));
    } else if (c >= 0xD800 && c < 0xDC00 && i + 1 < str.length) {
      var c2 = str.charCodeAt(i + 1);
      if (c2 >= 0xDC00 && c2 < 0xE000) {
        var cp = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00);
        bytes.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F),
                   0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
        i++;
      } else {
        bytes.push(0xEF, 0xBF, 0xBD); /* lone surrogate -> U+FFFD */
      }
    } else {
      bytes.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F));
    }
  }
  return bytes;
}

/** Byte-mode data capacity of a version (level L). */
function capacityBytes(version) {
  var v = VERSIONS[version];
  var dataCw = 0;
  for (var i = 0; i < v.blocks.length; i++) dataCw += v.blocks[i];
  var countBits = version < 10 ? 8 : 16;
  return Math.floor((dataCw * 8 - 4 - countBits) / 8);
}

/** Smallest version that fits the text, or 0 if none (too long). */
function pickVersion(byteLength) {
  for (var v = 1; v <= MAX_VERSION; v++) {
    if (byteLength <= capacityBytes(v)) return v;
  }
  return 0;
}

/** Data codewords for the text at the given version (no ECC). */
function encodeDataCodewords(bytes, version) {
  var v = VERSIONS[version];
  var dataCw = 0;
  for (var i = 0; i < v.blocks.length; i++) dataCw += v.blocks[i];
  var countBits = version < 10 ? 8 : 16;
  var bits = [];
  function pushBits(val, len) {
    for (var b = len - 1; b >= 0; b--) bits.push((val >> b) & 1);
  }
  pushBits(4, 4); /* byte mode */
  pushBits(bytes.length, countBits);
  for (var i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
  /* Terminator: up to 4 zero bits, then pad to a byte boundary. */
  var capBits = dataCw * 8;
  var term = Math.min(4, capBits - bits.length);
  for (var t = 0; t < term; t++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  var out = [];
  for (var j = 0; j < bits.length; j += 8) {
    var byte = 0;
    for (var k = 0; k < 8; k++) byte = (byte << 1) | bits[j + k];
    out.push(byte);
  }
  /* Pad bytes 0xEC, 0x11 alternating. */
  var pad = [0xEC, 0x11];
  var p = 0;
  while (out.length < dataCw) out.push(pad[p++ % 2]);
  return out;
}

/** Split data codewords into blocks, compute ECC, interleave. */
function interleaveCodewords(dataCw, version) {
  var v = VERSIONS[version];
  var blocks = [];
  var eccBlocks = [];
  var off = 0;
  for (var i = 0; i < v.blocks.length; i++) {
    var len = v.blocks[i];
    var block = dataCw.slice(off, off + len);
    off += len;
    blocks.push(block);
    eccBlocks.push(rsEcc(block, v.ecc));
  }
  var out = [];
  var maxData = 0;
  for (var j = 0; j < blocks.length; j++) maxData = Math.max(maxData, blocks[j].length);
  for (var r = 0; r < maxData; r++) {
    for (var b = 0; b < blocks.length; b++) {
      if (r < blocks[b].length) out.push(blocks[b][r]);
    }
  }
  for (var e = 0; e < v.ecc; e++) {
    for (var m = 0; m < eccBlocks.length; m++) out.push(eccBlocks[m][e]);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Matrix construction                                                 */
/* ------------------------------------------------------------------ */

function makeMatrix(size) {
  var modules = [];
  var func = [];
  for (var y = 0; y < size; y++) {
    modules.push(new Array(size).fill(null));
    func.push(new Array(size).fill(false));
  }
  return { modules: modules, func: func };
}

function setFunc(m, x, y, val) {
  m.modules[y][x] = val;
  m.func[y][x] = true;
}

function drawFinder(m, cx, cy) {
  for (var dy = -4; dy <= 4; dy++) {
    for (var dx = -4; dx <= 4; dx++) {
      var x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= m.modules.length || y >= m.modules.length) continue;
      var dist = Math.max(Math.abs(dx), Math.abs(dy));
      var val = dist !== 2 && dist !== 4 ? true : false;
      setFunc(m, x, y, val);
    }
  }
}

function drawAlignment(m, cx, cy) {
  for (var dy = -2; dy <= 2; dy++) {
    for (var dx = -2; dx <= 2; dx++) {
      var val = Math.max(Math.abs(dx), Math.abs(dy)) !== 1;
      setFunc(m, cx + dx, cy + dy, val);
    }
  }
}

function buildBaseMatrix(version) {
  var size = 21 + (version - 1) * 4;
  var m = makeMatrix(size);
  /* Finder patterns + separators. */
  drawFinder(m, 3, 3);
  drawFinder(m, size - 4, 3);
  drawFinder(m, 3, size - 4);
  /* Timing patterns. */
  for (var i = 8; i < size - 8; i++) {
    var v = i % 2 === 0;
    setFunc(m, i, 6, v);
    setFunc(m, 6, i, v);
  }
  /* Alignment patterns. */
  var centers = ALIGNMENT[version];
  for (var a = 0; a < centers.length; a++) {
    for (var b = 0; b < centers.length; b++) {
      var x = centers[a], y = centers[b];
      /* Skip the three finder corners. */
      if (m.func[y][x]) continue;
      drawAlignment(m, x, y);
    }
  }
  /* Reserve format-info areas (values written later). */
  for (var k = 0; k < 6; k++) {
    setFunc(m, 8, k, false); /* bits 0-5, first copy, vertical */
    setFunc(m, k, 8, false); /* bits 9-14, first copy, horizontal */
  }
  setFunc(m, 8, 7, false); /* bit 6 */
  setFunc(m, 8, 8, false); /* bit 7 */
  setFunc(m, 7, 8, false); /* bit 8 */
  for (var k2 = 0; k2 < 8; k2++) {
    setFunc(m, size - 1 - k2, 8, false); /* bits 0-7, second copy */
  }
  for (var k3 = 0; k3 < 7; k3++) {
    setFunc(m, 8, size - 1 - k3, false); /* bits 8-14, second copy */
  }
  /* Dark module (always dark). Set last: (8, size-8) is NOT a format
   * cell, and nothing above may clear it. */
  setFunc(m, 8, 4 * version + 9, true);
  /* Reserve version-info areas (versions 7+). */
  if (version >= 7) {
    for (var vi = 0; vi < 18; vi++) {
      var ax = size - 11 + (vi % 3);
      var ay = Math.floor(vi / 3);
      setFunc(m, ax, ay, false);
      setFunc(m, ay, ax, false);
    }
  }
  return m;
}

function placeData(m, codewords) {
  var size = m.modules.length;
  var bitIndex = 0;
  function nextBit() {
    if (bitIndex >= codewords.length * 8) return 0;
    var byte = codewords[bitIndex >> 3];
    return (byte >> (7 - (bitIndex++ & 7))) & 1;
  }
  for (var right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; /* skip the vertical timing column */
    for (var vert = 0; vert < size; vert++) {
      for (var j = 0; j < 2; j++) {
        var x = right - j;
        var upward = ((right + 1) & 2) === 0;
        var y = upward ? size - 1 - vert : vert;
        if (m.modules[y][x] === null) {
          m.modules[y][x] = nextBit() === 1;
        }
      }
    }
  }
}

var MASK_FUNCTIONS = [
  function (r, c) { return (r + c) % 2 === 0; },
  function (r, c) { return r % 2 === 0; },
  function (r, c) { return c % 3 === 0; },
  function (r, c) { return (r + c) % 3 === 0; },
  function (r, c) { return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; },
  function (r, c) { return (r * c) % 2 + (r * c) % 3 === 0; },
  function (r, c) { return ((r * c) % 2 + (r * c) % 3) % 2 === 0; },
  function (r, c) { return ((r + c) % 2 + (r * c) % 3) % 2 === 0; }
];

function applyMask(m, mask) {
  var size = m.modules.length;
  var fn = MASK_FUNCTIONS[mask];
  for (var y = 0; y < size; y++) {
    for (var x = 0; x < size; x++) {
      if (!m.func[y][x] && fn(y, x)) m.modules[y][x] = !m.modules[y][x];
    }
  }
}

/** Penalty score of a finished matrix (lower is better). */
function penaltyScore(modules) {
  var size = modules.length;
  var score = 0;
  var N1 = 3, N2 = 3, N3 = 40, N4 = 10;
  /* Rule 1: runs of 5+ same color in rows and columns. */
  function scoreRuns(line) {
    var s = 0, run = 1, prev = line[0];
    for (var i = 1; i < line.length; i++) {
      if (line[i] === prev) { run++; }
      else { if (run >= 5) s += N1 + (run - 5); run = 1; prev = line[i]; }
    }
    if (run >= 5) s += N1 + (run - 5);
    return s;
  }
  for (var y = 0; y < size; y++) score += scoreRuns(modules[y]);
  for (var x = 0; x < size; x++) {
    var col = [];
    for (var r = 0; r < size; r++) col.push(modules[r][x]);
    score += scoreRuns(col);
  }
  /* Rule 2: 2x2 blocks of one color. */
  for (var y2 = 0; y2 < size - 1; y2++) {
    for (var x2 = 0; x2 < size - 1; x2++) {
      var v = modules[y2][x2];
      if (v === modules[y2][x2 + 1] && v === modules[y2 + 1][x2] && v === modules[y2 + 1][x2 + 1]) {
        score += N2;
      }
    }
  }
  /* Rule 3: finder-like patterns 10111010000 / 00001011101. */
  function scorePattern(line) {
    var s = 0;
    for (var i = 0; i <= line.length - 11; i++) {
      var a = 0, b = 0;
      for (var k = 0; k < 11; k++) {
        a = (a << 1) | (line[i + k] ? 1 : 0);
        b = (b << 1) | (line[i + 10 - k] ? 1 : 0);
      }
      if (a === 0x5D0 || b === 0x5D0) s += N3; /* 10111010000 */
    }
    return s;
  }
  for (var y3 = 0; y3 < size; y3++) score += scorePattern(modules[y3]);
  for (var x3 = 0; x3 < size; x3++) {
    var col3 = [];
    for (var r3 = 0; r3 < size; r3++) col3.push(modules[r3][x3]);
    score += scorePattern(col3);
  }
  /* Rule 4: dark-module proportion. */
  var dark = 0;
  for (var y4 = 0; y4 < size; y4++) {
    for (var x4 = 0; x4 < size; x4++) if (modules[y4][x4]) dark++;
  }
  var total = size * size;
  var k = Math.floor(Math.abs(dark * 20 - total * 10) / total);
  score += k * N4;
  return score;
}

function writeFormatInfo(m, mask) {
  var size = m.modules.length;
  var bits = formatInfo(mask);
  function bit(i) { return ((bits >> i) & 1) === 1; }
  for (var i = 0; i <= 5; i++) setFunc(m, 8, i, bit(i));
  setFunc(m, 8, 7, bit(6));
  setFunc(m, 8, 8, bit(7));
  setFunc(m, 7, 8, bit(8));
  for (var j = 9; j < 15; j++) setFunc(m, 14 - j, 8, bit(j));
  for (var k = 0; k < 8; k++) setFunc(m, size - 1 - k, 8, bit(k));
  for (var l = 8; l < 15; l++) setFunc(m, 8, size - 15 + l, bit(l));
}

function writeVersionInfo(m, version) {
  if (version < 7) return;
  var size = m.modules.length;
  var bits = versionInfo(version);
  for (var i = 0; i < 18; i++) {
    var val = ((bits >> i) & 1) === 1;
    var ax = size - 11 + (i % 3);
    var ay = Math.floor(i / 3);
    setFunc(m, ax, ay, val);
    setFunc(m, ay, ax, val);
  }
}

/**
 * Encode text into a QR matrix.
 * Returns { version, size, mask, modules } or { error } when the text
 * is too long for version 10 level L (271 bytes).
 */
function encodeQR(text) {
  var bytes = utf8Bytes(text);
  var version = pickVersion(bytes.length);
  if (!version) return { error: 'Text too long for a QR code (max 271 bytes).' };
  var dataCw = encodeDataCodewords(bytes, version);
  var codewords = interleaveCodewords(dataCw, version);
  var best = null;
  for (var mask = 0; mask < 8; mask++) {
    var m = buildBaseMatrix(version);
    placeData(m, codewords);
    applyMask(m, mask);
    writeFormatInfo(m, mask);
    writeVersionInfo(m, version);
    var score = penaltyScore(m.modules);
    if (!best || score < best.score) {
      best = { score: score, mask: mask, modules: m.modules };
    }
  }
  return {
    version: version,
    size: best.modules.length,
    mask: best.mask,
    modules: best.modules
  };
}

/** SVG string for a QR matrix (quiet zone included). */
function qrToSvg(modules, scale) {
  scale = scale || 4;
  var size = modules.length;
  var quiet = 4;
  var dim = (size + quiet * 2) * scale;
  var parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="' + dim +
    '" height="' + dim + '" viewBox="0 0 ' + dim + ' ' + dim + '">',
    '<rect width="100%" height="100%" fill="#ffffff"/>'];
  for (var y = 0; y < size; y++) {
    for (var x = 0; x < size; x++) {
      if (modules[y][x]) {
        parts.push('<rect x="' + ((x + quiet) * scale) + '" y="' + ((y + quiet) * scale) +
          '" width="' + scale + '" height="' + scale + '" fill="#000000"/>');
      }
    }
  }
  parts.push('</svg>');
  return parts.join('');
}

/** Draw a QR matrix on a <canvas> (browser only). */
function drawQR(canvas, modules, scale) {
  scale = scale || 6;
  var size = modules.length;
  var quiet = 4;
  var dim = (size + quiet * 2) * scale;
  canvas.width = dim;
  canvas.height = dim;
  var ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, dim, dim);
  ctx.fillStyle = '#000000';
  for (var y = 0; y < size; y++) {
    for (var x = 0; x < size; x++) {
      if (modules[y][x]) {
        ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale);
      }
    }
  }
}

var GhostBoardQR = {
  MAX_VERSION: MAX_VERSION,
  encodeQR: encodeQR,
  qrToSvg: qrToSvg,
  drawQR: drawQR,
  capacityBytes: capacityBytes,
  /* Exposed for tests: the internals must prove themselves. */
  _debug: {
    VERSIONS: VERSIONS,
    ALIGNMENT: ALIGNMENT,
    formatInfo: formatInfo,
    versionInfo: versionInfo,
    utf8Bytes: utf8Bytes,
    encodeDataCodewords: encodeDataCodewords,
    interleaveCodewords: interleaveCodewords,
    rsEcc: rsEcc,
    rsGenerator: rsGenerator,
    gfMul: gfMul,
    GF_EXP: GF_EXP,
    GF_LOG: GF_LOG
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = GhostBoardQR;
}
if (typeof window !== 'undefined') {
  window.GhostBoardQR = GhostBoardQR;
}
