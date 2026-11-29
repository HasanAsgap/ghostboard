#!/usr/bin/env node
/**
 * GhostBoard — app-logic tests (seed data, filters, posting, offline
 * queue, moderation, translation, i18n). No framework, plain assert.
 * Run: node tests/app-logic.test.js   (from the repo root)
 *
 * These test the same pure functions the browser app uses, so a pass
 * here means the behavior in index.html is the tested behavior.
 */
'use strict';

var assert = require('node:assert/strict');
var App = require('../app.js');

var passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('ok - ' + name);
}

var BASE_POST = {
  title: 'Tongkol segar',
  category: 'catch',
  species: 'Tongkol',
  qtyKg: 50,
  pricePerKg: 20000,
  description: 'Ikan segar dari perahu pagi ini.',
  name: 'Pak Uji',
  contact: ''
};

/* --- seed data --- */
check('seed data holds exactly 12 listings', function () {
  assert.equal(App.SEED_LISTINGS.length, 12);
});

check('seed covers all 4 categories', function () {
  var cats = {};
  App.SEED_LISTINGS.forEach(function (l) { cats[l.category] = true; });
  assert.deepEqual(Object.keys(cats).sort(),
    ['announcements', 'catch', 'jobs', 'lost']);
});

check('seed includes one below-fair-price listing (the warning demo)', function () {
  var below = App.SEED_LISTINGS.filter(function (l) {
    return App.crewCheck(l).price.status === 'below';
  });
  assert.equal(below.length, 1);
  assert.equal(below[0].id, 'seed-05');
});

/* --- filters --- */
check('filter by category catch returns 6 seed listings', function () {
  assert.equal(App.filterListings(App.SEED_LISTINGS, 'catch', '').length, 6);
});

check('filter by category jobs returns 2', function () {
  assert.equal(App.filterListings(App.SEED_LISTINGS, 'jobs', '').length, 2);
});

check('search finds listings by species and name', function () {
  assert.equal(App.filterListings(App.SEED_LISTINGS, 'all', 'cumi').length, 1);
  assert.equal(App.filterListings(App.SEED_LISTINGS, 'all', 'slamet').length, 1);
  assert.equal(App.filterListings(App.SEED_LISTINGS, 'all', 'zzzz').length, 0);
});

/* --- posting + validation --- */
check('valid post is accepted and synced when online', function () {
  var r = App.createListing(BASE_POST, true, '2026-11-26T10:00:00+07:00');
  assert.equal(r.ok, true);
  assert.equal(r.listing.queued, false);
  assert.equal(r.listing.synced, true);
});

check('post while offline is queued, not synced', function () {
  var r = App.createListing(BASE_POST, false, '2026-11-26T10:00:00+07:00');
  assert.equal(r.ok, true);
  assert.equal(r.listing.queued, true);
  assert.equal(r.listing.synced, false);
});

check('post without title/description/name is rejected', function () {
  var r = App.createListing(
    { title: '', category: 'jobs', description: '', name: '' }, true);
  assert.equal(r.ok, false);
  assert.ok(r.errors.indexOf('title') !== -1);
  assert.ok(r.errors.indexOf('name') !== -1);
});

/* --- offline queue + sync --- */
check('syncQueue marks queued posts synced and reports the count', function () {
  var offline = App.createListing(BASE_POST, false).listing;
  var list = [offline].concat(App.SEED_LISTINGS);
  assert.equal(App.queuedCount(list), 1);
  var res = App.syncQueue(list);
  assert.equal(res.syncedCount, 1);
  assert.equal(App.queuedCount(res.listings), 0);
  assert.equal(res.listings[0].synced, true);
});

check('syncQueue on a fully synced board syncs nothing', function () {
  var res = App.syncQueue(App.SEED_LISTINGS);
  assert.equal(res.syncedCount, 0);
});

/* --- crew checks --- */
check('moderation flags a link / transfer-first post', function () {
  var bad = App.moderateListing('Hadiah! Klik link http://example.test dan transfer dulu');
  assert.equal(bad.status, 'flagged');
  assert.ok(bad.flags.length >= 2);
});

check('moderation clears a normal catch listing', function () {
  var good = App.moderateListing('Fresh tongkol, 120 kg, come to pier 2 before noon.');
  assert.equal(good.status, 'clear');
});

check('language detection: Indonesian text is id, English text is en', function () {
  assert.equal(App.detectLanguage('Ikan segar dari perahu pagi ini, harga murah.'), 'id');
  assert.equal(App.detectLanguage('Fresh squid, caught last night, first come first served.'), 'en');
});

check('crew check on a fair listing: clear + fair price', function () {
  var c = App.crewCheck(App.SEED_LISTINGS[0]); // Tongkol 22000
  assert.equal(c.moderation.status, 'clear');
  assert.equal(c.price.status, 'ok');
  assert.equal(c.translation.status, 'ready');
});

check('crew check on a user post: translation pending (one language only)', function () {
  var post = App.createListing(BASE_POST, true).listing;
  var c = App.crewCheck(post);
  assert.equal(c.translation.status, 'pending');
});

/* --- boards --- */
check('three boards exist, 12 listings each, all 4 categories covered', function () {
  assert.deepEqual(App.BOARD_ORDER, ['harbor', 'emergency', 'mutual']);
  App.BOARD_ORDER.forEach(function (id) {
    var b = App.SEED_BOARDS[id];
    assert.equal(b.listings.length, 12, id + ' must hold 12 listings');
    var cats = {};
    b.listings.forEach(function (l) { cats[l.category] = true; });
    assert.deepEqual(Object.keys(cats).sort(),
      ['announcements', 'catch', 'jobs', 'lost'], id + ' categories');
  });
});

check('boardSeed returns an independent copy (mutating it never touches the seed)', function () {
  var copy = App.boardSeed('emergency');
  copy[0].title = 'MUTATED';
  assert.notEqual(App.SEED_BOARDS.emergency.listings[0].title, 'MUTATED');
  assert.notEqual(App.boardSeed('harbor')[0].id, App.boardSeed('emergency')[0].id);
});

check('emergency board is the blackout board: shelter, fuel, missing neighbor', function () {
  var titles = App.SEED_BOARDS.emergency.listings.map(function (l) { return l.title; }).join(' ');
  assert.ok(titles.indexOf('shelter') !== -1);
  assert.ok(titles.indexOf('fuel') !== -1);
  assert.ok(titles.indexOf('Missing') !== -1);
});

/* --- i18n --- */
check('i18n toggle: EN and ID strings differ for every key used', function () {
  var keys = ['tagline', 'online', 'offline', 'postTitle', 'fSubmit', 'crewTitle', 'belowFair',
    'boardLabel', 'syncTitle', 'exportBtn', 'qrLabel', 'how4', 'footer', 'cmdHelp'];
  keys.forEach(function (k) {
    assert.notEqual(App.t('en', k), App.t('id', k), k + ' must differ between EN and ID');
    assert.ok(App.t('en', k).length > 0);
    assert.ok(App.t('id', k).length > 0);
  });
});

check('i18n dictionaries have identical key sets (no key missing in either language)', function () {
  var enKeys = Object.keys(App.I18N.en).sort();
  var idKeys = Object.keys(App.I18N.id).sort();
  assert.deepEqual(enKeys, idKeys);
});

check('fmt fills {placeholders}', function () {
  assert.equal(App.fmt('Exported {file} — {count} notices.', { file: 'a.ghost', count: 12 }),
    'Exported a.ghost — 12 notices.');
  assert.equal(App.fmt('Hello {missing}', {}), 'Hello {missing}');
});

console.log('\n' + passed + ' app-logic tests passed.');
