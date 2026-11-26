#!/usr/bin/env node
/**
 * GhostBoard — fair-price tests. No framework, plain node:assert.
 * Run: node tests/price-check.test.js   (from the repo root)
 */
'use strict';

var assert = require('node:assert/strict');
var P = require('../price-check.js');

var passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('ok - ' + name);
}

/* --- targeted cases --- */
check('price inside the range is ok (Tongkol 22000)', function () {
  var r = P.checkFairPrice('Tongkol', 22000);
  assert.equal(r.status, 'ok');
  assert.equal(r.low, 18000);
  assert.equal(r.high, 28000);
});

check('price 12000 for Tongkol is below fair price (seed-05 case)', function () {
  var r = P.checkFairPrice('Tongkol', 12000);
  assert.equal(r.status, 'below');
  assert.match(r.message, /Below fair price/);
});

check('price exactly at the 20% line (14400) is NOT below', function () {
  // 0.8 * 18000 = 14400 — the warning only fires strictly below it.
  assert.equal(P.checkFairPrice('Tongkol', 14400).status, 'ok');
});

check('price 1 rupiah below the line (14399) IS below', function () {
  assert.equal(P.checkFairPrice('Tongkol', 14399).status, 'below');
});

check('high price is ok, not a warning (Cumi 75000)', function () {
  assert.equal(P.checkFairPrice('Cumi', 75000).status, 'ok');
});

check('unknown species returns unknown, never a warning', function () {
  var r = P.checkFairPrice('Mystery Fish', 1000);
  assert.equal(r.status, 'unknown');
  assert.equal(r.low, null);
});

check('missing / invalid price returns unknown', function () {
  assert.equal(P.checkFairPrice('Tongkol', 0).status, 'unknown');
  assert.equal(P.checkFairPrice('Tongkol', -5).status, 'unknown');
  assert.equal(P.checkFairPrice('Tongkol', NaN).status, 'unknown');
});

check('formatRupiah uses Indonesian thousands separators', function () {
  assert.equal(P.formatRupiah(22000), 'Rp22.000');
  assert.equal(P.formatRupiah(125000), 'Rp125.000');
});

/* --- property-style check: holds for EVERY species in the table --- */
check('property: 50% of the low price always warns, for all species', function () {
  var names = Object.keys(P.FAIR_PRICES);
  assert.ok(names.length >= 6, 'table should hold at least 6 species');
  names.forEach(function (name) {
    var low = P.FAIR_PRICES[name].low;
    assert.equal(
      P.checkFairPrice(name, Math.floor(low * 0.5)).status, 'below',
      name + ' at 50% of low must warn'
    );
  });
});

check('property: any price inside [low, high] never warns, for all species', function () {
  Object.keys(P.FAIR_PRICES).forEach(function (name) {
    var ref = P.FAIR_PRICES[name];
    [ref.low, Math.floor((ref.low + ref.high) / 2), ref.high].forEach(function (p) {
      assert.equal(
        P.checkFairPrice(name, p).status, 'ok',
        name + ' at ' + p + ' must not warn'
      );
    });
  });
});

check('property: a price 25% below low always warns, for all species', function () {
  // The warning fires below 0.8 * low, so 0.75 * low must warn for all species.
  // (10% below low is still inside the 20% tolerance and must NOT warn.)
  Object.keys(P.FAIR_PRICES).forEach(function (name) {
    var low = P.FAIR_PRICES[name].low;
    assert.equal(P.checkFairPrice(name, Math.floor(low * 0.75)).status, 'below');
    assert.equal(P.checkFairPrice(name, Math.floor(low * 0.9)).status, 'ok');
  });
});

console.log('\n' + passed + ' price-check tests passed.');
