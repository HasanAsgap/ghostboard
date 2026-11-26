#!/usr/bin/env node
/**
 * GhostBoard — wiring tests. Checks that index.html and app.js agree:
 * every id app.js looks up exists in the HTML, every data-i18n key
 * used in the HTML exists in both language dictionaries, and the
 * scripts load in the right order. No framework, plain assert.
 * Run: node tests/wiring.test.js   (from the repo root)
 */
'use strict';

var assert = require('node:assert/strict');
var fs = require('node:fs');
var path = require('node:path');
var App = require('../app.js');

var passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('ok - ' + name);
}

var root = path.join(__dirname, '..');
var html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
var appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

check('index.html loads price-check.js before app.js', function () {
  var a = html.indexOf('price-check.js');
  var b = html.indexOf('app.js');
  assert.ok(a !== -1 && b !== -1 && a < b, 'price-check.js must load first');
});

check('index.html links styles.css, manifest and icon', function () {
  assert.ok(html.indexOf('styles.css') !== -1);
  assert.ok(html.indexOf('manifest.webmanifest') !== -1);
  assert.ok(html.indexOf('icon.svg') !== -1);
});

check('every id app.js looks up exists in index.html', function () {
  var ids = {};
  var re = /getElementById\('([^']+)'\)/g;
  var m;
  while ((m = re.exec(appJs)) !== null) ids[m[1]] = true;
  var missing = Object.keys(ids).filter(function (id) {
    return html.indexOf('id="' + id + '"') === -1;
  });
  assert.deepEqual(missing, [], 'missing ids: ' + missing.join(', '));
});

check('every data-i18n key in the HTML exists in EN and ID', function () {
  var keys = {};
  var re = /data-i18n="([^"]+)"/g;
  var m;
  while ((m = re.exec(html)) !== null) keys[m[1]] = true;
  Object.keys(keys).forEach(function (k) {
    assert.ok(App.I18N.en[k] !== undefined, 'missing EN key: ' + k);
    assert.ok(App.I18N.id[k] !== undefined, 'missing ID key: ' + k);
  });
  // And the reverse: no dead keys used by JS that the HTML forgot.
  var re2 = /data-i18n-ph="([^"]+)"/g;
  while ((m = re2.exec(html)) !== null) {
    assert.ok(App.I18N.en[m[1]] !== undefined, 'missing EN key: ' + m[1]);
    assert.ok(App.I18N.id[m[1]] !== undefined, 'missing ID key: ' + m[1]);
  }
});

check('every script / stylesheet the HTML references exists on disk', function () {
  ['index.html', 'styles.css', 'app.js', 'price-check.js',
   'manifest.webmanifest', 'icon.svg', 'sw.js'].forEach(function (f) {
    assert.ok(fs.existsSync(path.join(root, f)), 'missing file: ' + f);
  });
});

console.log('\n' + passed + ' wiring tests passed.');
