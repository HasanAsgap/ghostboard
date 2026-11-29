/**
 * GhostBoard — Sync Packets (pure logic, no DOM, no network).
 *
 * A Sync Packet is how the board travels when there is no network:
 * one phone exports the board as a `.ghost` file (plain JSON), another
 * phone imports it. This is the BBS "sneakernet" — the board carried
 * on foot, on a memory card, or on paper as a QR code.
 *
 * Deduplication is by content hash: every listing carries an FNV-1a
 * hash of its canonical content. Importing a packet never duplicates
 * a notice the board already has, and when the same notice arrives
 * with different content, the newer copy wins (last-writer-wins by
 * createdAt). Merging is idempotent and order-independent for
 * disjoint sets — the properties the tests prove.
 *
 * UMD-style so it works in the browser (loaded before app.js) and in
 * Node tests (require). No dependencies.
 */

'use strict';

var PACKET_FORMAT = 'ghostboard-sync-packet';
var PACKET_VERSION = 1;

/* Canonical field order for hashing — the hash must be identical on
 * every device, so the field list is fixed here, not Object.keys(). */
var HASH_FIELDS = [
  'id', 'category', 'species', 'qtyKg', 'pricePerKg',
  'title', 'titleId', 'description', 'descriptionId',
  'name', 'contact', 'landedAt', 'createdAt'
];

var VALID_CATEGORIES = ['catch', 'jobs', 'lost', 'announcements'];

/** FNV-1a 32-bit hash, returned as 8 lowercase hex chars. */
function fnv1a(str) {
  var hash = 0x811c9dc5;
  for (var i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    /* Math.imul keeps the multiplication in 32 bits. */
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  var out = hash.toString(16);
  while (out.length < 8) out = '0' + out;
  return out;
}

/** Canonical JSON for one listing (fixed key order, no _hash field). */
function canonicalListing(listing) {
  var parts = [];
  for (var i = 0; i < HASH_FIELDS.length; i++) {
    var k = HASH_FIELDS[i];
    var v = listing[k];
    parts.push(JSON.stringify(k) + ':' + JSON.stringify(v === undefined ? null : v));
  }
  return '{' + parts.join(',') + '}';
}

/** Content hash of a listing. The _hash field itself is never hashed. */
function listingHash(listing) {
  return fnv1a(canonicalListing(listing));
}

/** A listing with its content hash attached (what travels in a packet). */
function stampListing(listing) {
  var copy = {};
  for (var k in listing) {
    if (Object.prototype.hasOwnProperty.call(listing, k)) copy[k] = listing[k];
  }
  copy._hash = listingHash(listing);
  return copy;
}

/**
 * Build a packet from the board's listings.
 * @param {Array} listings - the board's listings.
 * @param {string} boardId - e.g. 'harbor'.
 * @param {string} boardName - human-readable board name.
 * @param {string} [exportedAt] - ISO timestamp (defaults to now).
 */
function createPacket(listings, boardId, boardName, exportedAt) {
  return {
    format: PACKET_FORMAT,
    version: PACKET_VERSION,
    board: boardName || '',
    boardId: boardId || '',
    exportedAt: exportedAt || new Date().toISOString(),
    count: listings.length,
    listings: listings.map(stampListing)
  };
}

/** Pretty JSON text of a packet (what goes in the .ghost file). */
function packetToText(packet) {
  return JSON.stringify(packet, null, 2);
}

/** Compact JSON text of a single listing, for QR codes.
 * Short keys keep the payload small: a short notice fits in a QR code
 * (max 271 bytes at version 10, level L); a long one honestly does
 * not, and the UI says so instead of emitting an unscannable code. */
function singleNoticeText(listing, stripTranslations) {
  var o = {
    f: 'gb1', i: listing.id, c: listing.category,
    t: listing.title, d: listing.description, n: listing.name,
    a: listing.createdAt
  };
  if (!stripTranslations) {
    if (listing.titleId) o.ti = listing.titleId;
    if (listing.descriptionId) o.di = listing.descriptionId;
  }
  if (listing.species) o.s = listing.species;
  if (listing.qtyKg) o.q = listing.qtyKg;
  if (listing.pricePerKg) o.p = listing.pricePerKg;
  if (listing.contact) o.k = listing.contact;
  if (listing.landedAt) o.l = listing.landedAt;
  return JSON.stringify(o);
}

/** Parse the compact single-notice text back into a listing, or null. */
function parseSingleNoticeText(text) {
  var obj;
  try { obj = JSON.parse(text); } catch (e) { return null; }
  if (!obj || obj.f !== 'gb1') return null;
  var shaped = {
    id: obj.i, category: obj.c, title: obj.t, description: obj.d,
    name: obj.n, createdAt: obj.a,
    titleId: obj.ti || null, descriptionId: obj.di || null,
    species: obj.s || null,
    qtyKg: obj.q === undefined ? null : obj.q,
    pricePerKg: obj.p === undefined ? null : obj.p,
    contact: obj.k || '', landedAt: obj.l || ''
  };
  var err = validateListingShape(shaped);
  if (err) return null;
  return {
    id: shaped.id, category: shaped.category,
    species: shaped.species,
    qtyKg: shaped.qtyKg, pricePerKg: shaped.pricePerKg,
    title: shaped.title, titleId: shaped.titleId,
    description: shaped.description, descriptionId: shaped.descriptionId,
    name: shaped.name, contact: shaped.contact,
    landedAt: shaped.landedAt, createdAt: shaped.createdAt,
    queued: false, synced: true
  };
}

/**
 * Shape check for one listing. Returns an error string or null.
 * Deliberately strict: a packet must not smuggle a malformed notice
 * onto the board (and the board renders listing fields as HTML, so
 * shape is the first line of defence; esc() is the second).
 */
function validateListingShape(l) {
  if (!l || typeof l !== 'object') return 'listing is not an object';
  if (typeof l.id !== 'string' || !l.id) return 'missing id';
  if (VALID_CATEGORIES.indexOf(l.category) === -1) return 'bad category: ' + l.category;
  if (typeof l.title !== 'string' || !l.title.trim()) return 'missing title';
  if (typeof l.description !== 'string' || !l.description.trim()) return 'missing description';
  if (typeof l.name !== 'string' || !l.name.trim()) return 'missing name';
  if (typeof l.createdAt !== 'string' || isNaN(Date.parse(l.createdAt))) {
    return 'bad createdAt';
  }
  if (l.pricePerKg !== null && l.pricePerKg !== undefined &&
      (typeof l.pricePerKg !== 'number' || !isFinite(l.pricePerKg) || l.pricePerKg <= 0)) {
    return 'bad pricePerKg';
  }
  return null;
}

/**
 * Parse packet text. Returns { ok: true, packet } or { ok: false, error }.
 * The returned packet is normalized: listings keep their _hash, and
 * `count` is recomputed from the array (a lying count is ignored).
 */
function parsePacket(text) {
  var obj;
  try {
    obj = JSON.parse(text);
  } catch (e) {
    return { ok: false, error: 'Not valid JSON.' };
  }
  if (!obj || typeof obj !== 'object') return { ok: false, error: 'Packet is not an object.' };
  if (obj.format !== PACKET_FORMAT) {
    return { ok: false, error: 'Not a GhostBoard sync packet (wrong format).' };
  }
  if (obj.version !== PACKET_VERSION) {
    return { ok: false, error: 'Unsupported packet version: ' + obj.version + '.' };
  }
  if (!Array.isArray(obj.listings)) {
    return { ok: false, error: 'Packet has no listings array.' };
  }
  return {
    ok: true,
    packet: {
      format: obj.format,
      version: obj.version,
      board: typeof obj.board === 'string' ? obj.board : '',
      boardId: typeof obj.boardId === 'string' ? obj.boardId : '',
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : '',
      count: obj.listings.length,
      listings: obj.listings
    }
  };
}

/**
 * Merge a packet into the board.
 *
 * Rules (all deterministic, all tested):
 *  - Same id + same content hash → skipped ("already had").
 *  - Same id + different hash → the copy with the later createdAt
 *    wins (last-writer-wins). Timestamps are compared with Date.parse,
 *    never lexicographically: seeds use +07:00 offsets, user posts
 *    use Z, and string order would get those wrong.
 *  - New id → added.
 *  - Malformed listing → rejected (listed, never rendered).
 *
 * Returns { listings, added, updated, skipped, rejected } where the
 * id lists hold listing ids (rejected holds { id, reason }).
 * The returned listings are sorted newest-first, like the board.
 */
function mergePacket(current, packet) {
  var byId = {};
  var next = current.slice();
  for (var i = 0; i < next.length; i++) byId[next[i].id] = i;

  var added = [], updated = [], skipped = [], rejected = [];

  for (var j = 0; j < packet.listings.length; j++) {
    var raw = packet.listings[j];
    var err = validateListingShape(raw);
    if (err) {
      rejected.push({ id: (raw && raw.id) || '?', reason: err });
      continue;
    }
    var incoming = {
      id: raw.id, category: raw.category,
      species: raw.species || null,
      qtyKg: raw.qtyKg === undefined ? null : raw.qtyKg,
      pricePerKg: raw.pricePerKg === undefined ? null : raw.pricePerKg,
      title: raw.title, titleId: raw.titleId || null,
      description: raw.description, descriptionId: raw.descriptionId || null,
      name: raw.name, contact: raw.contact || '',
      landedAt: raw.landedAt || '', createdAt: raw.createdAt,
      queued: false, synced: true
    };
    var incomingHash = listingHash(incoming);
    if (byId.hasOwnProperty(incoming.id)) {
      var idx = byId[incoming.id];
      var existing = next[idx];
      if (listingHash(existing) === incomingHash) {
        skipped.push(incoming.id);
      } else if (Date.parse(incoming.createdAt) > Date.parse(existing.createdAt)) {
        next[idx] = incoming;
        updated.push(incoming.id);
      } else {
        skipped.push(incoming.id);
      }
    } else {
      byId[incoming.id] = next.length;
      next.push(incoming);
      added.push(incoming.id);
    }
  }

  next.sort(function (a, b) { return Date.parse(b.createdAt) - Date.parse(a.createdAt); });
  return { listings: next, added: added, updated: updated, skipped: skipped, rejected: rejected };
}

/** Base64url encode/decode (compact sharing; ASCII-safe for QR text). */
function base64UrlEncode(text) {
  var bytes;
  if (typeof Buffer !== 'undefined') {
    bytes = Buffer.from(text, 'utf8');
    return bytes.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  /* Browser fallback: UTF-8 via encodeURIComponent, then btoa. */
  var utf8 = unescape(encodeURIComponent(text));
  return btoa(utf8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(b64) {
  var std = b64.replace(/-/g, '+').replace(/_/g, '/');
  while (std.length % 4) std += '=';
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(std, 'base64').toString('utf8');
  }
  return decodeURIComponent(escape(atob(std)));
}

var GhostBoardSync = {
  PACKET_FORMAT: PACKET_FORMAT,
  PACKET_VERSION: PACKET_VERSION,
  VALID_CATEGORIES: VALID_CATEGORIES,
  fnv1a: fnv1a,
  canonicalListing: canonicalListing,
  listingHash: listingHash,
  stampListing: stampListing,
  createPacket: createPacket,
  packetToText: packetToText,
  parsePacket: parsePacket,
  mergePacket: mergePacket,
  validateListingShape: validateListingShape,
  singleNoticeText: singleNoticeText,
  parseSingleNoticeText: parseSingleNoticeText,
  base64UrlEncode: base64UrlEncode,
  base64UrlDecode: base64UrlDecode
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = GhostBoardSync;
}
if (typeof window !== 'undefined') {
  window.GhostBoardSync = GhostBoardSync;
}
