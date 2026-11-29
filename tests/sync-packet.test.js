#!/usr/bin/env node
/**
 * GhostBoard — sync-packet tests (packet format, content hash, merge
 * rules, single-notice QR payload). No framework, plain assert.
 * Run: node tests/sync-packet.test.js   (from the repo root)
 *
 * The merge rules are the feature's contract: importing a packet must
 * never duplicate a notice, must keep the newer copy on conflict, must
 * reject malformed listings, and must be idempotent.
 */
'use strict';

var assert = require('node:assert/strict');
var Sync = require('../sync-packet.js');
var App = require('../app.js');

var passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('ok - ' + name);
}

function clone(o) { return JSON.parse(JSON.stringify(o)); }

var SEED = App.SEED_LISTINGS;

var NEW_NOTICE = {
  id: 'user-abc', category: 'jobs', species: null, qtyKg: null, pricePerKg: null,
  title: 'Need a hand mending nets', titleId: null,
  description: 'Two hours tomorrow morning, paid in fish.',
  descriptionId: null, name: 'Pak Uji', contact: '',
  landedAt: '', createdAt: '2026-11-27T09:00:00+07:00',
  queued: false, synced: true
};

/* --- hashing --- */
check('listingHash is deterministic and 8 hex chars', function () {
  var h1 = Sync.listingHash(SEED[0]);
  var h2 = Sync.listingHash(clone(SEED[0]));
  assert.equal(h1, h2);
  assert.ok(/^[0-9a-f]{8}$/.test(h1), 'hash shape: ' + h1);
});

check('listingHash changes when any hashed field changes', function () {
  var a = clone(SEED[0]);
  var b = clone(SEED[0]);
  b.title = b.title + '!';
  assert.notEqual(Sync.listingHash(a), Sync.listingHash(b));
  var c = clone(SEED[0]);
  c._hash = 'deadbeef'; /* the _hash field itself is never hashed */
  assert.equal(Sync.listingHash(a), Sync.listingHash(c));
});

/* --- packet build / parse --- */
check('createPacket stamps every listing with its content hash', function () {
  var p = Sync.createPacket(SEED, 'harbor', 'Jatirejo Harbor', '2026-11-27T10:00:00+07:00');
  assert.equal(p.format, 'ghostboard-sync-packet');
  assert.equal(p.version, 1);
  assert.equal(p.count, 12);
  assert.equal(p.listings.length, 12);
  p.listings.forEach(function (l) {
    assert.equal(l._hash, Sync.listingHash(l), 'stamped hash matches recomputed hash');
  });
});

check('packet round-trips through text', function () {
  var p = Sync.createPacket(SEED, 'harbor', 'Jatirejo Harbor');
  var text = Sync.packetToText(p);
  assert.ok(text.indexOf('.ghost') === -1, 'packet text is plain JSON');
  var parsed = Sync.parsePacket(text);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.packet.count, 12);
  assert.equal(parsed.packet.listings[0]._hash, p.listings[0]._hash);
});

check('parsePacket rejects invalid JSON, wrong format, wrong version', function () {
  assert.equal(Sync.parsePacket('{nope').ok, false);
  assert.equal(Sync.parsePacket('{"format":"other","version":1,"listings":[]}').ok, false);
  var bad = { format: 'ghostboard-sync-packet', version: 99, listings: [] };
  assert.equal(Sync.parsePacket(JSON.stringify(bad)).ok, false);
  assert.equal(Sync.parsePacket(JSON.stringify({ format: 'ghostboard-sync-packet', version: 1 })).ok, false);
});

/* --- merge rules --- */
check('merge: importing your own board back adds nothing (dedup by hash)', function () {
  var p = Sync.createPacket(SEED, 'harbor', 'Jatirejo Harbor');
  var res = Sync.mergePacket(clone(SEED), p);
  assert.deepEqual(res.added, []);
  assert.deepEqual(res.updated, []);
  assert.equal(res.skipped.length, 12);
  assert.equal(res.listings.length, 12);
});

check('merge: a new notice is added', function () {
  var p = Sync.createPacket([NEW_NOTICE], 'harbor', 'Jatirejo Harbor');
  var res = Sync.mergePacket(clone(SEED), p);
  assert.deepEqual(res.added, ['user-abc']);
  assert.equal(res.listings.length, 13);
  assert.ok(res.listings.some(function (l) { return l.id === 'user-abc'; }));
});

check('merge: same id, different content, newer copy wins', function () {
  var edited = clone(SEED[0]);
  edited.title = 'Fresh tongkol, 120 kg — SOLD OUT';
  edited.createdAt = '2026-11-27T08:00:00+07:00';
  var p = Sync.createPacket([edited], 'harbor', 'Jatirejo Harbor');
  var res = Sync.mergePacket(clone(SEED), p);
  assert.deepEqual(res.updated, ['seed-01']);
  var kept = res.listings.filter(function (l) { return l.id === 'seed-01'; })[0];
  assert.equal(kept.title, 'Fresh tongkol, 120 kg — SOLD OUT');
  assert.equal(res.listings.length, 12);
});

check('merge: same id, different content, older copy loses (timestamps by Date.parse, not string order)', function () {
  /* Existing: 05:00 UTC. Incoming: 11:00 +07:00 = 04:00 UTC (older),
   * but lexicographically "11:00" > "05:00" — a string compare would
   * wrongly let the older copy win. */
  var board = clone(SEED);
  board[0].createdAt = '2026-11-26T05:00:00.000Z';
  var stale = clone(SEED[0]);
  stale.title = 'Stale edit that must lose';
  stale.createdAt = '2026-11-26T11:00:00+07:00';
  var p = Sync.createPacket([stale], 'harbor', 'Jatirejo Harbor');
  var res = Sync.mergePacket(board, p);
  assert.deepEqual(res.updated, []);
  assert.deepEqual(res.skipped, ['seed-01']);
  var kept = res.listings.filter(function (l) { return l.id === 'seed-01'; })[0];
  assert.equal(kept.createdAt, '2026-11-26T05:00:00.000Z');
});

check('merge: malformed listings are rejected, never rendered', function () {
  var bad = { id: 'bad-1', category: 'nope', title: 'x', description: 'y',
    name: 'z', createdAt: '2026-11-27T00:00:00+07:00' };
  var noTitle = clone(NEW_NOTICE);
  noTitle.title = '   ';
  var p = { listings: [bad, noTitle, NEW_NOTICE] };
  var res = Sync.mergePacket(clone(SEED), p);
  assert.equal(res.rejected.length, 2);
  assert.deepEqual(res.added, ['user-abc']);
  assert.equal(res.listings.length, 13);
});

check('merge is idempotent (property): merging the same packet twice adds nothing the second time', function () {
  var p = Sync.createPacket([NEW_NOTICE], 'harbor', 'Jatirejo Harbor');
  var once = Sync.mergePacket(clone(SEED), p);
  var twice = Sync.mergePacket(once.listings, p);
  assert.deepEqual(twice.added, []);
  assert.deepEqual(twice.updated, []);
  assert.equal(twice.listings.length, 13);
});

check('merge commutes for disjoint packets (property): A then B == B then A', function () {
  var a = clone(NEW_NOTICE);
  var b = clone(NEW_NOTICE);
  b.id = 'user-def';
  b.title = 'Second new notice';
  var pa = Sync.createPacket([a], 'harbor', 'Jatirejo Harbor');
  var pb = Sync.createPacket([b], 'harbor', 'Jatirejo Harbor');
  var ab = Sync.mergePacket(Sync.mergePacket(clone(SEED), pa).listings, pb);
  var ba = Sync.mergePacket(Sync.mergePacket(clone(SEED), pb).listings, pa);
  assert.deepEqual(
    ab.listings.map(function (l) { return l.id; }).sort(),
    ba.listings.map(function (l) { return l.id; }).sort());
  assert.equal(ab.listings.length, 14);
});

/* --- single-notice payload (QR) --- */
check('single-notice text round-trips, and garbage is rejected', function () {
  var text = Sync.singleNoticeText(SEED[0]);
  assert.ok(text.length < 1500, 'compact payload: ' + text.length + ' chars');
  var back = Sync.parseSingleNoticeText(text);
  assert.ok(back);
  assert.equal(back.id, 'seed-01');
  assert.equal(back.title, SEED[0].title);
  assert.equal(Sync.parseSingleNoticeText('{"f":"gb2"}'), null);
  assert.equal(Sync.parseSingleNoticeText('not json'), null);
  assert.equal(Sync.parseSingleNoticeText('{"f":"gb1","id":"x"}'), null);
});

check('base64url round-trips, including non-ASCII text', function () {
  var text = 'Tongkol segar — 120 kg, dermaga 2 🐟';
  var enc = Sync.base64UrlEncode(text);
  assert.ok(!/[+/=]/.test(enc), 'URL-safe alphabet');
  assert.equal(Sync.base64UrlDecode(enc), text);
});

console.log('\n' + passed + ' sync-packet tests passed.');
