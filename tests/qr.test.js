#!/usr/bin/env node
/**
 * GhostBoard — QR encoder tests. No framework, plain assert.
 * Run: node tests/qr.test.js   (from the repo root)
 *
 * The encoder is verified three independent ways, because a QR code
 * nobody can scan is worse than no QR code at all:
 *  1. The format-information words (all 8 masks, EC level L) and the
 *     version-information words (versions 7–10) must equal the values
 *     in ISO/IEC 18004.
 *  2. The Reed–Solomon syndromes of every block must be zero —
 *     recomputed here with an INDEPENDENT GF(256) implementation
 *     (shift-and-xor multiplication, no log/exp tables), so a bug
 *     shared with qr.js cannot hide.
 *  3. The matrix structure: finder patterns, timing, dark module,
 *     no unset cells, and the format bits read back from the matrix
 *     equal the computed format word.
 */
'use strict';

var assert = require('node:assert/strict');
var QR = require('../qr.js');
var D = QR._debug;

var passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('ok - ' + name);
}

/* --- independent GF(256): shift-and-xor, primitive poly 0x11D --- */
function gfMul(a, b) {
  var p = 0;
  for (var i = 0; i < 8; i++) {
    if (b & 1) p ^= a;
    var hi = a & 0x80;
    a = (a << 1) & 0xFF;
    if (hi) a ^= 0x1D;
    b >>= 1;
  }
  return p;
}

function gfPow(a, n) {
  var r = 1;
  for (var i = 0; i < n; i++) r = gfMul(r, a);
  return r;
}

/** True iff every syndrome of the block (data + ECC) is zero. */
function syndromesZero(codewords, eccLen) {
  for (var i = 0; i < eccLen; i++) {
    var alpha = gfPow(2, i);
    var s = 0;
    for (var j = 0; j < codewords.length; j++) {
      s = gfMul(s, alpha) ^ codewords[j];
    }
    if (s !== 0) return false;
  }
  return true;
}

/* Split interleaved codewords back into blocks (data + ECC each). */
function splitBlocks(interleaved, version) {
  var v = D.VERSIONS[version];
  var data = [];
  var ecc = [];
  var off = 0;
  var totalData = 0;
  for (var i = 0; i < v.blocks.length; i++) totalData += v.blocks[i];
  /* De-interleave data codewords. */
  var dataBlocks = v.blocks.map(function () { return []; });
  var maxData = Math.max.apply(null, v.blocks);
  var pos = 0;
  for (var r = 0; r < maxData; r++) {
    for (var b = 0; b < v.blocks.length; b++) {
      if (r < v.blocks[b]) dataBlocks[b].push(interleaved[pos++]);
    }
  }
  var eccBlocks = v.blocks.map(function () { return []; });
  for (var e = 0; e < v.ecc; e++) {
    for (var m = 0; m < v.blocks.length; m++) eccBlocks[m].push(interleaved[pos++]);
  }
  assert.equal(pos, interleaved.length, 'interleave length accounts for all codewords');
  for (var k = 0; k < v.blocks.length; k++) {
    data.push(dataBlocks[k]);
    ecc.push(eccBlocks[k]);
  }
  return { data: data, ecc: ecc };
}

/* --- 1. format + version information words --- */
check('format info matches ISO/IEC 18004 for EC level L, all 8 masks', function () {
  var expected = [0x77C4, 0x72F3, 0x7DAA, 0x789D, 0x662F, 0x6318, 0x6C41, 0x6976];
  for (var mask = 0; mask < 8; mask++) {
    assert.equal(D.formatInfo(mask), expected[mask], 'mask ' + mask);
  }
});

check('version info matches the standard for versions 7–10', function () {
  assert.equal(D.versionInfo(7), 0x07C94);
  assert.equal(D.versionInfo(8), 0x085BC);
  assert.equal(D.versionInfo(9), 0x09A99);
  assert.equal(D.versionInfo(10), 0x0A4D3);
});

check('version tables add up: data + ECC == total codewords', function () {
  for (var v = 1; v <= 10; v++) {
    var t = D.VERSIONS[v];
    var data = 0;
    for (var i = 0; i < t.blocks.length; i++) data += t.blocks[i];
    assert.equal(data + t.ecc * t.blocks.length, t.total, 'version ' + v);
  }
});

check('byte-mode capacities (level L) are 17, 32, 53, 78, 106, 134, 154, 192, 230, 271', function () {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(QR.capacityBytes),
    [17, 32, 53, 78, 106, 134, 154, 192, 230, 271]);
});

/* --- 2. version selection + size --- */
check('encodeQR picks the smallest fitting version; too long is an error', function () {
  assert.equal(QR.encodeQR('HELLO').version, 1);
  assert.equal(QR.encodeQR('HELLO').size, 21);
  assert.equal(QR.encodeQR('123456789012345678').version, 2); /* 18 bytes */
  assert.equal(QR.encodeQR('123456789012345678').size, 25);
  var max = new Array(272).join('x'); /* 271 bytes */
  assert.equal(QR.encodeQR(max).version, 10);
  assert.equal(QR.encodeQR(max).size, 57);
  assert.ok(QR.encodeQR(max + 'x').error, '272 bytes must not fit');
});

check('UTF-8 counts bytes, not characters, for capacity', function () {
  assert.equal(D.utf8Bytes('é').length, 2);
  assert.equal(D.utf8Bytes('🐟').length, 4);
  /* 9 × 'é' = 18 bytes -> version 2, not version 1. */
  assert.equal(QR.encodeQR('ééééééééé').version, 2);
});

/* --- 3. matrix structure --- */
function finderOk(modules, cx, cy) {
  for (var dy = -3; dy <= 3; dy++) {
    for (var dx = -3; dx <= 3; dx++) {
      var dist = Math.max(Math.abs(dx), Math.abs(dy));
      var expected = dist !== 2;
      if (modules[cy + dy][cx + dx] !== expected) return false;
    }
  }
  return true;
}

check('matrix structure: finders, timing, dark module, no unset cells', function () {
  var q = QR.encodeQR('GHOSTBOARD');
  var m = q.modules;
  var size = q.size;
  assert.ok(finderOk(m, 3, 3), 'top-left finder');
  assert.ok(finderOk(m, size - 4, 3), 'top-right finder');
  assert.ok(finderOk(m, 3, size - 4), 'bottom-left finder');
  for (var c = 8; c < size - 8; c++) {
    assert.equal(m[6][c], c % 2 === 0, 'timing row col ' + c);
    assert.equal(m[c][6], c % 2 === 0, 'timing col row ' + c);
  }
  assert.equal(m[4 * q.version + 9][8], true, 'dark module');
  for (var y = 0; y < size; y++) {
    for (var x = 0; x < size; x++) {
      assert.equal(typeof m[y][x], 'boolean', 'cell (' + x + ',' + y + ') is set');
    }
  }
});

check('format bits read back from the matrix equal the computed format word', function () {
  var q = QR.encodeQR('GHOSTBOARD');
  var m = q.modules;
  var bits = 0;
  function read(x, y, i) { if (m[y][x]) bits |= (1 << i); }
  for (var i = 0; i <= 5; i++) read(8, i, i);
  read(8, 7, 6);
  read(8, 8, 7);
  read(7, 8, 8);
  for (var j = 9; j < 15; j++) read(14 - j, 8, j);
  assert.equal(bits, D.formatInfo(q.mask));
});

/* --- 4. Reed–Solomon syndromes (independent GF) --- */
check('RS syndromes are zero for a short payload (version 1)', function () {
  var bytes = D.utf8Bytes('HELLO');
  var dataCw = D.encodeDataCodewords(bytes, 1);
  var all = D.interleaveCodewords(dataCw, 1);
  assert.equal(all.length, D.VERSIONS[1].total);
  var parts = splitBlocks(all, 1);
  assert.ok(syndromesZero(parts.data[0].concat(parts.ecc[0]), D.VERSIONS[1].ecc));
});

check('RS syndromes are zero for a medium payload (version 6, 2 blocks)', function () {
  var text = new Array(120).join('A'); /* 119 bytes -> version 6 */
  var q = QR.encodeQR(text);
  assert.equal(q.version, 6);
  var bytes = D.utf8Bytes(text);
  var dataCw = D.encodeDataCodewords(bytes, 6);
  var all = D.interleaveCodewords(dataCw, 6);
  var parts = splitBlocks(all, 6);
  assert.equal(parts.data.length, 2);
  for (var i = 0; i < 2; i++) {
    assert.ok(syndromesZero(parts.data[i].concat(parts.ecc[i]), D.VERSIONS[6].ecc),
      'block ' + i + ' syndromes must be zero');
  }
});

check('RS syndromes are zero for a max payload (version 10, 4 blocks)', function () {
  var text = new Array(272).join('x'); /* 271 bytes */
  var q = QR.encodeQR(text);
  assert.equal(q.version, 10);
  var bytes = D.utf8Bytes(text);
  var dataCw = D.encodeDataCodewords(bytes, 10);
  var all = D.interleaveCodewords(dataCw, 10);
  assert.equal(all.length, D.VERSIONS[10].total);
  var parts = splitBlocks(all, 10);
  assert.equal(parts.data.length, 4);
  for (var i = 0; i < 4; i++) {
    assert.ok(syndromesZero(parts.data[i].concat(parts.ecc[i]), D.VERSIONS[10].ecc),
      'block ' + i + ' syndromes must be zero');
  }
});

check('qrToSvg renders a valid SVG with one rect per dark module', function () {
  var q = QR.encodeQR('TEST');
  var svg = QR.qrToSvg(q.modules, 4);
  assert.ok(svg.indexOf('<svg') === 0);
  assert.ok(svg.indexOf('</svg>') !== -1);
  var dark = 0;
  q.modules.forEach(function (row) {
    row.forEach(function (c) { if (c) dark++; });
  });
  var rects = (svg.match(/<rect x=/g) || []).length;
  assert.equal(rects, dark);
});

console.log('\n' + passed + ' QR tests passed.');
