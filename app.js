/**
 * GhostBoard — The BBS Is Back (Kiroween 2026, Resurrection).
 *
 * Static, offline-first community board. No build step, no backend,
 * no login, no API keys. Data lives in localStorage on the device.
 *
 * This file is written so the pure logic can also run under Node:
 * the DOM code only runs when `document` exists, and the pure
 * functions are exported for the tests in tests/.
 */

'use strict';

var Price = null;
if (typeof require !== 'undefined' && typeof module !== 'undefined') {
  Price = require('./price-check.js');
} else if (typeof window !== 'undefined' && window.GhostBoardPrice) {
  Price = window.GhostBoardPrice;
}

var STORAGE_KEY = 'ghostboard:v1';

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

var CATEGORIES = [
  { id: 'catch',         en: 'Catch for Sale', id_label: 'Hasil Tangkapan' },
  { id: 'jobs',          en: 'Jobs & Help',    id_label: 'Kerja & Bantuan' },
  { id: 'lost',          en: 'Lost & Found',   id_label: 'Hilang & Temuan' },
  { id: 'announcements', en: 'Announcements',  id_label: 'Pengumuman' }
];

function categoryLabel(id, lang) {
  for (var i = 0; i < CATEGORIES.length; i++) {
    if (CATEGORIES[i].id === id) return lang === 'id' ? CATEGORIES[i].id_label : CATEGORIES[i].en;
  }
  return id;
}

/* ------------------------------------------------------------------ */
/* UI strings (EN default, ID toggle)                                  */
/* ------------------------------------------------------------------ */

var I18N = {
  en: {
    tagline: 'The village board, back from the dead. Post it once — the whole harbor sees it.',
    online: 'Online — the lantern is lit',
    offline: 'Offline — posts are saved on this device and will sync later',
    syncing: 'Syncing queued posts…',
    queued: 'queued',
    queuedNote: 'post(s) waiting to sync. They are saved on this device.',
    all: 'All boards',
    searchPh: 'Search the board…',
    postTitle: 'Pin a new notice',
    fTitle: 'Title',
    fCategory: 'Category',
    fSpecies: 'Fish species (for catch)',
    fSpeciesNone: 'Not fish / other',
    fQty: 'Quantity (kg)',
    fPrice: 'Price (Rp / kg)',
    fDesc: 'Description',
    fName: 'Your name',
    fContact: 'Contact (optional)',
    fSubmit: 'Pin it to the board',
    formOk: 'Pinned to the board.',
    formOkQueued: 'Saved offline — it will sync when you are back online.',
    formErr: 'Please fill in title, description and your name.',
    crewTitle: 'Crew on Duty',
    crewIntro: 'Three ghost agents check every notice before it stays on the board. Nothing here calls a server — every check runs on this device.',
    crewMaster: 'Harbor Master — moderation',
    crewTranslator: 'Translator — language',
    crewPrice: 'Price Watcher — fair price',
    clear: 'Clear',
    flagged: 'Flagged',
    fair: 'Fair price',
    belowFair: 'Below fair price — check with the buyer',
    noPrice: 'No price to check',
    noRef: 'No reference price',
    original: 'Original',
    translationReady: 'EN + ID ready',
    translationPending: 'translation pending',
    reset: 'Reset demo data',
    resetDone: 'Demo data restored.',
    simulate: 'Demo: simulate offline',
    fairTableTitle: 'Fair-price guide (Rp/kg, Pasuruan harbor, Nov 2026)',
    fairTableNote: 'A starting guide, not a live market feed. A listing more than 20% below the low end is flagged.',
    listingsCount: 'notices on the board',
    landed: 'Landed',
    contact: 'Contact',
    synced: 'Synced',
    waiting: 'Waiting to sync',
    empty: 'Nothing on this board yet. Pin the first notice.',
    howTitle: 'How the board works',
    how1: '1. Read without logging in. The board is public, like a harbor chalkboard.',
    how2: '2. Post while offline. Your notice is saved on this device.',
    how3: '3. Back online, queued notices sync and the lantern turns green.'
  },
  id: {
    tagline: 'Papan pengumuman desa, kembali dari kematian. Sekali tempel — satu pelabuhan melihatnya.',
    online: 'Online — lentera menyala',
    offline: 'Offline — pengumuman disimpan di perangkat ini dan akan tersinkron nanti',
    syncing: 'Menyinkronkan antrean…',
    queued: 'antrean',
    queuedNote: 'pengumuman menunggu sinkron. Tersimpan di perangkat ini.',
    all: 'Semua papan',
    searchPh: 'Cari di papan…',
    postTitle: 'Tempel pengumuman baru',
    fTitle: 'Judul',
    fCategory: 'Kategori',
    fSpecies: 'Jenis ikan (untuk tangkapan)',
    fSpeciesNone: 'Bukan ikan / lainnya',
    fQty: 'Jumlah (kg)',
    fPrice: 'Harga (Rp / kg)',
    fDesc: 'Deskripsi',
    fName: 'Nama Anda',
    fContact: 'Kontak (opsional)',
    fSubmit: 'Tempel ke papan',
    formOk: 'Sudah ditempel ke papan.',
    formOkQueued: 'Tersimpan offline — akan tersinkron saat kembali online.',
    formErr: 'Isi judul, deskripsi, dan nama Anda.',
    crewTitle: 'Kru yang Bertugas',
    crewIntro: 'Tiga agen hantu memeriksa setiap pengumuman sebelum tetap di papan. Semua cek berjalan di perangkat ini — tanpa server.',
    crewMaster: 'Harbor Master — moderasi',
    crewTranslator: 'Translator — bahasa',
    crewPrice: 'Price Watcher — harga adil',
    clear: 'Bersih',
    flagged: 'Ditandai',
    fair: 'Harga adil',
    belowFair: 'Di bawah harga adil — cek ke pembeli',
    noPrice: 'Tidak ada harga untuk dicek',
    noRef: 'Tidak ada harga acuan',
    original: 'Asli',
    translationReady: 'EN + ID siap',
    translationPending: 'terjemahan menyusul',
    reset: 'Kembalikan data demo',
    resetDone: 'Data demo dipulihkan.',
    simulate: 'Demo: simulasikan offline',
    fairTableTitle: 'Panduan harga adil (Rp/kg, pelabuhan Pasuruan, Nov 2026)',
    fairTableNote: 'Panduan awal, bukan harga pasar live. Listing lebih dari 20% di bawah batas bawah akan ditandai.',
    listingsCount: 'pengumuman di papan',
    landed: 'Mendarat',
    contact: 'Kontak',
    synced: 'Tersinkron',
    waiting: 'Menunggu sinkron',
    empty: 'Papan ini masih kosong. Tempel pengumuman pertama.',
    howTitle: 'Cara kerja papan',
    how1: '1. Baca tanpa login. Papan ini publik, seperti papan tulis pelabuhan.',
    how2: '2. Posting saat offline. Pengumuman tersimpan di perangkat ini.',
    how3: '3. Saat kembali online, antrean tersinkron dan lentera jadi hijau.'
  }
};

function t(lang, key) {
  var dict = I18N[lang] || I18N.en;
  return dict[key] !== undefined ? dict[key] : (I18N.en[key] || key);
}

/* ------------------------------------------------------------------ */
/* Seed data — Jatirejo Harbor, 12 realistic demo listings            */
/* ------------------------------------------------------------------ */

var SEED_LISTINGS = [
  {
    id: 'seed-01', category: 'catch', species: 'Tongkol', qtyKg: 120, pricePerKg: 22000,
    title: 'Fresh tongkol, 120 kg — landed at dawn',
    titleId: 'Tongkol segar, 120 kg — mendarat subuh',
    description: 'Caught at dawn by KM Bintang Sejahtera. Ice-cold, whole fish. Come to pier 2 before noon.',
    descriptionId: 'Tangkapan subuh KM Bintang Sejahtera. Masih dingin es, ikan utuh. Datang ke dermaga 2 sebelum siang.',
    name: 'Pak Slamet', contact: '0822-3344-5566', landedAt: '05:30', createdAt: '2026-11-26T05:45:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-02', category: 'catch', species: 'Cakalang', qtyKg: 80, pricePerKg: 42000,
    title: 'Cakalang, 80 kg — good size today',
    titleId: 'Cakalang, 80 kg — ukuran bagus hari ini',
    description: 'Big cakalang, 3–5 kg each. Sold whole or cleaned. Harbor price, no middleman markup.',
    descriptionId: 'Cakalang besar, 3–5 kg per ekor. Dijual utuh atau sudah dibersihkan. Harga pelabuhan, tanpa markup tengkulak.',
    name: 'Bu Ratna', contact: '0813-7788-9900', landedAt: '06:10', createdAt: '2026-11-26T06:25:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-03', category: 'catch', species: 'Kembung', qtyKg: 45, pricePerKg: 30000,
    title: 'Kembung, 45 kg — for the morning market',
    titleId: 'Kembung, 45 kg — untuk pasar pagi',
    description: 'Fresh kembung for stalls and home cooking. Bring your own basket; we weigh at the pier.',
    descriptionId: 'Kembung segar untuk warung dan masakan rumah. Bawa keranjang sendiri; timbang di dermaga.',
    name: 'Pak Darno', contact: '', landedAt: '06:40', createdAt: '2026-11-26T06:50:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-04', category: 'catch', species: 'Cumi', qtyKg: 25, pricePerKg: 55000,
    title: 'Cumi, 25 kg — caught last night',
    titleId: 'Cumi, 25 kg — tangkapan semalam',
    description: 'Night-caught squid, still firm. Good for grilling. First come, first served.',
    descriptionId: 'Cumi tangkapan malam, masih kenyal. Cocok dibakar. Siapa cepat, dia dapat.',
    name: 'Pak Joko', contact: '0857-1122-3344', landedAt: '04:50', createdAt: '2026-11-26T05:05:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-05', category: 'catch', species: 'Tongkol', qtyKg: 200, pricePerKg: 12000,
    title: 'Tongkol, 200 kg — must sell before noon',
    titleId: 'Tongkol, 200 kg — harus terjual sebelum siang',
    description: 'Big load, no ice left. A buyer offered a very low price. Anyone able to take the whole load?',
    descriptionId: 'Muatan besar, es sudah habis. Ada pembeli menawar sangat murah. Ada yang bisa ambil semuanya?',
    name: 'Pak Harto', contact: '0821-5566-7788', landedAt: '05:15', createdAt: '2026-11-26T05:30:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-06', category: 'catch', species: 'Layang', qtyKg: 60, pricePerKg: 24000,
    title: 'Layang, 60 kg — cheap and fresh',
    titleId: 'Layang, 60 kg — murah dan segar',
    description: 'Good layang for frying. Sold by the kilo at pier 1, near the blue boat.',
    descriptionId: 'Layang bagus untuk digoreng. Dijual per kilo di dermaga 1, dekat perahu biru.',
    name: 'Bu Siti', contact: '', landedAt: '07:00', createdAt: '2026-11-26T07:15:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-07', category: 'jobs', species: null, qtyKg: null, pricePerKg: null,
    title: 'Need 2 crew for tonight’s trip',
    titleId: 'Butuh 2 awak untuk melaut malam ini',
    description: 'Boat leaves at 18:00, back around 04:00. Experience with nets preferred. Share of the catch + meals.',
    descriptionId: 'Perahu berangkat 18:00, kembali sekitar 04:00. Pengalaman jaring diutamakan. Bagi hasil + makan.',
    name: 'Pak Bambang', contact: '0812-9900-1122', landedAt: '', createdAt: '2026-11-26T08:00:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-08', category: 'jobs', species: null, qtyKg: null, pricePerKg: null,
    title: 'Fish sorting help wanted at the harbor',
    titleId: 'Butuh bantuan sortir ikan di pelabuhan',
    description: 'Two hours every morning, 06:00–08:00, this week. Paid daily. No experience needed.',
    descriptionId: 'Dua jam tiap pagi, 06:00–08:00, minggu ini. Dibayar harian. Tanpa pengalaman boleh.',
    name: 'Bu Yuni', contact: '0856-2233-4455', landedAt: '', createdAt: '2026-11-26T08:20:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-09', category: 'lost', species: null, qtyKg: null, pricePerKg: null,
    title: 'Lost: blue fishing net near the pier',
    titleId: 'Hilang: jaring biru dekat dermaga',
    description: 'A blue net, about 30 meters, lost near pier 3 yesterday evening. Reward for the finder.',
    descriptionId: 'Jaring biru, sekitar 30 meter, hilang dekat dermaga 3 kemarin sore. Ada imbalan bagi penemu.',
    name: 'Pak Agus', contact: '0823-4455-6677', landedAt: '', createdAt: '2026-11-25T19:40:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-10', category: 'lost', species: null, qtyKg: null, pricePerKg: null,
    title: 'Found: a tackle box at the harbor steps',
    titleId: 'Ditemukan: kotak pancing di tangga pelabuhan',
    description: 'A red tackle box found this morning at the harbor steps. Describe the contents to claim it.',
    descriptionId: 'Kotak pancing merah ditemukan pagi ini di tangga pelabuhan. Sebutkan isinya untuk mengambilnya.',
    name: 'Bu Dewi', contact: '', landedAt: '', createdAt: '2026-11-26T07:40:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-11', category: 'announcements', species: null, qtyKg: null, pricePerKg: null,
    title: 'Harbor meeting: new landing fees, Friday 19:00',
    titleId: 'Rapat pelabuhan: retribusi baru, Jumat 19:00',
    description: 'KUB Bintang Sejahtera invites all boat owners to the village hall. New landing fees will be discussed.',
    descriptionId: 'KUB Bintang Sejahtera mengundang semua pemilik perahu ke balai desa. Retribusi pendaratan baru akan dibahas.',
    name: 'KUB Bintang Sejahtera', contact: '', landedAt: '', createdAt: '2026-11-25T17:00:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-12', category: 'announcements', species: null, qtyKg: null, pricePerKg: null,
    title: 'Weather warning: strong winds on Saturday',
    titleId: 'Peringatan cuaca: angin kencang hari Sabtu',
    description: 'Winds up to 40 km/h expected Saturday morning. Small boats should stay ashore until noon.',
    descriptionId: 'Angin hingga 40 km/jam diperkirakan Sabtu pagi. Perahu kecil sebaiknya tidak melaut sampai siang.',
    name: 'Harbor Office', contact: '', landedAt: '', createdAt: '2026-11-25T16:30:00+07:00',
    queued: false, synced: true
  }
];

/* ------------------------------------------------------------------ */
/* Crew checks — pure functions (run on-device, no server)             */
/* ------------------------------------------------------------------ */

var SPAM_PATTERNS = [
  { re: /https?:\/\/|www\./i, flag: 'link' },
  { re: /transfer dulu/i, flag: 'asks for transfer first' },
  { re: /klik link/i, flag: 'asks to click a link' },
  { re: /click (the )?link/i, flag: 'asks to click a link' },
  { re: /hadiah gratis/i, flag: 'free-prize bait' },
  { re: /free money|double your money/i, flag: 'money bait' },
  { re: /investasi pasti untung/i, flag: 'investment bait' },
  { re: /pinjol|judol/i, flag: 'loan/gambling bait' }
];

/**
 * Harbor Master — moderation. Returns { status: 'clear'|'flagged', flags }.
 */
function moderateListing(text) {
  var hay = (text || '').toString();
  var flags = [];
  for (var i = 0; i < SPAM_PATTERNS.length; i++) {
    if (SPAM_PATTERNS[i].re.test(hay)) flags.push(SPAM_PATTERNS[i].flag);
  }
  return { status: flags.length ? 'flagged' : 'clear', flags: flags };
}

var ID_MARKERS = [
  'ikan', 'tangkap', 'jual', 'butuh', 'hilang', 'ditemukan', 'harga',
  'perahu', 'pelabuhan', 'malam', 'pagi', 'tolong', 'saya', 'kami',
  'desa', 'nelayan', 'mendarat', 'dermaga', 'segar', 'murah'
];

/** Translator — detect the language of a text (heuristic word list). */
function detectLanguage(text) {
  var hay = ' ' + (text || '').toString().toLowerCase() + ' ';
  var hits = 0;
  for (var i = 0; i < ID_MARKERS.length; i++) {
    if (hay.indexOf(ID_MARKERS[i]) !== -1) hits++;
  }
  return hits >= 2 ? 'id' : 'en';
}

/**
 * Run all three crew checks for one listing.
 * Returns { moderation, translation, price }.
 */
function crewCheck(listing) {
  var text = (listing.title || '') + ' ' + (listing.description || '');
  var moderation = moderateListing(text);
  var lang = detectLanguage((listing.description || '') + ' ' + (listing.title || ''));
  var hasBoth = !!(listing.description && listing.descriptionId);
  var translation = {
    detected: lang,
    available: hasBoth,
    status: hasBoth ? 'ready' : 'pending'
  };
  var price;
  if (listing.species && listing.pricePerKg) {
    var r = Price.checkFairPrice(listing.species, listing.pricePerKg);
    price = { status: r.status, low: r.low, high: r.high, message: r.message };
  } else {
    price = { status: 'na', low: null, high: null, message: 'No price to check.' };
  }
  return { moderation: moderation, translation: translation, price: price };
}

/* ------------------------------------------------------------------ */
/* Board logic — pure functions                                        */
/* ------------------------------------------------------------------ */

function filterListings(listings, category, query) {
  var q = (query || '').trim().toLowerCase();
  return listings.filter(function (l) {
    if (category && category !== 'all' && l.category !== category) return false;
    if (!q) return true;
    var hay = ((l.title || '') + ' ' + (l.titleId || '') + ' ' +
      (l.description || '') + ' ' + (l.descriptionId || '') + ' ' +
      (l.name || '') + ' ' + (l.species || '')).toLowerCase();
    return hay.indexOf(q) !== -1;
  });
}

function validatePost(data) {
  var errors = [];
  if (!data.title || !data.title.trim()) errors.push('title');
  if (!data.description || !data.description.trim()) errors.push('description');
  if (!data.name || !data.name.trim()) errors.push('name');
  if (data.category === 'catch' && data.pricePerKg && !data.species) errors.push('species');
  if (data.pricePerKg !== null && data.pricePerKg !== undefined &&
      (isNaN(data.pricePerKg) || data.pricePerKg <= 0)) errors.push('price');
  return errors;
}

/**
 * Create a listing from form data. `online` decides queued/synced.
 * Returns { ok: true, listing } or { ok: false, errors }.
 */
function createListing(data, online, nowIso) {
  var errors = validatePost(data);
  if (errors.length) return { ok: false, errors: errors };
  var listing = {
    id: 'user-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000),
    category: data.category,
    species: data.species || null,
    qtyKg: data.qtyKg || null,
    pricePerKg: data.pricePerKg || null,
    title: data.title.trim(),
    titleId: null,
    description: data.description.trim(),
    descriptionId: null,
    name: data.name.trim(),
    contact: (data.contact || '').trim(),
    landedAt: '',
    createdAt: nowIso || new Date().toISOString(),
    queued: !online,
    synced: !!online
  };
  return { ok: true, listing: listing };
}

/** Mark every queued listing as synced. Returns { listings, syncedCount }. */
function syncQueue(listings) {
  var count = 0;
  var next = listings.map(function (l) {
    if (l.queued) {
      count++;
      var copy = {};
      for (var k in l) copy[k] = l[k];
      copy.queued = false;
      copy.synced = true;
      return copy;
    }
    return l;
  });
  return { listings: next, syncedCount: count };
}

function queuedCount(listings) {
  var n = 0;
  for (var i = 0; i < listings.length; i++) if (listings[i].queued) n++;
  return n;
}

/* ------------------------------------------------------------------ */
/* Browser app — only runs when document exists                        */
/* ------------------------------------------------------------------ */

var isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

var state = {
  lang: 'en',
  filter: 'all',
  query: '',
  simulateOffline: false,
  syncing: false,
  listings: []
};

function loadState() {
  try {
    var raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var saved = JSON.parse(raw);
      if (saved && Array.isArray(saved.listings) && saved.listings.length) {
        state.listings = saved.listings;
        if (saved.lang === 'en' || saved.lang === 'id') state.lang = saved.lang;
        return;
      }
    }
  } catch (e) { /* storage unavailable — fall through to seed */ }
  state.listings = JSON.parse(JSON.stringify(SEED_LISTINGS));
}

function saveState() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      lang: state.lang, listings: state.listings
    }));
  } catch (e) { /* storage unavailable — app still works in memory */ }
}

function isOnline() {
  if (state.simulateOffline) return false;
  if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
    return navigator.onLine;
  }
  return true;
}

function esc(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function listingTitle(l) {
  if (state.lang === 'id' && l.titleId) return l.titleId;
  return l.title;
}

function listingDesc(l) {
  if (state.lang === 'id' && l.descriptionId) return l.descriptionId;
  return l.description;
}

function renderAll() {
  renderStaticText();
  renderFilters();
  renderBoard();
  renderCrewPanel();
  renderPriceTable();
  renderNetStatus();
}

function renderStaticText() {
  var nodes = document.querySelectorAll('[data-i18n]');
  for (var i = 0; i < nodes.length; i++) {
    nodes[i].textContent = t(state.lang, nodes[i].getAttribute('data-i18n'));
  }
  var ph = document.querySelectorAll('[data-i18n-ph]');
  for (var j = 0; j < ph.length; j++) {
    ph[j].setAttribute('placeholder', t(state.lang, ph[j].getAttribute('data-i18n-ph')));
  }
  document.getElementById('lang-en').classList.toggle('active', state.lang === 'en');
  document.getElementById('lang-id').classList.toggle('active', state.lang === 'id');
  document.documentElement.setAttribute('lang', state.lang === 'id' ? 'id' : 'en');
  renderSelects();
}

/* Rebuild the form selects so their labels follow the active language. */
function renderSelects() {
  var cat = document.getElementById('f-category');
  var prevCat = cat.value;
  var html = '';
  for (var i = 0; i < CATEGORIES.length; i++) {
    html += '<option value="' + CATEGORIES[i].id + '">' +
      esc(state.lang === 'id' ? CATEGORIES[i].id_label : CATEGORIES[i].en) + '</option>';
  }
  cat.innerHTML = html;
  if (prevCat) cat.value = prevCat;

  var sp = document.getElementById('f-species');
  var prevSp = sp.value;
  var shtml = '<option value="">' + esc(t(state.lang, 'fSpeciesNone')) + '</option>';
  var names = Object.keys(Price.FAIR_PRICES).sort();
  for (var j = 0; j < names.length; j++) {
    shtml += '<option value="' + esc(names[j]) + '">' + esc(names[j]) + '</option>';
  }
  sp.innerHTML = shtml;
  if (prevSp) sp.value = prevSp;
}

function renderFilters() {
  var bar = document.getElementById('filter-bar');
  var html = '<button type="button" class="chip' + (state.filter === 'all' ? ' active' : '') +
    '" data-filter="all">' + esc(t(state.lang, 'all')) + '</button>';
  for (var i = 0; i < CATEGORIES.length; i++) {
    var c = CATEGORIES[i];
    html += '<button type="button" class="chip' + (state.filter === c.id ? ' active' : '') +
      '" data-filter="' + c.id + '">' + esc(state.lang === 'id' ? c.id_label : c.en) + '</button>';
  }
  bar.innerHTML = html;
  var chips = bar.querySelectorAll('.chip');
  for (var j = 0; j < chips.length; j++) {
    chips[j].addEventListener('click', function (ev) {
      state.filter = ev.currentTarget.getAttribute('data-filter');
      renderFilters();
      renderBoard();
    });
  }
}

function badgeHtml(kind, text) {
  return '<span class="badge badge-' + kind + '">' + esc(text) + '</span>';
}

function renderBoard() {
  var board = document.getElementById('board');
  var items = filterListings(state.listings, state.filter, state.query);
  var sorted = items.slice().sort(function (a, b) {
    return String(b.createdAt).localeCompare(String(a.createdAt));
  });
  document.getElementById('count-text').textContent =
    state.listings.length + ' ' + t(state.lang, 'listingsCount');
  if (!sorted.length) {
    board.innerHTML = '<p class="empty">' + esc(t(state.lang, 'empty')) + '</p>';
    return;
  }
  var html = '';
  for (var i = 0; i < sorted.length; i++) {
    var l = sorted[i];
    var check = crewCheck(l);
    var priceLine = '';
    if (l.species && l.pricePerKg) {
      priceLine = '<p class="price-line"><strong>' + esc(Price.formatRupiah(l.pricePerKg)) +
        ' / kg</strong> · ' + esc(l.species) +
        (l.qtyKg ? ' · ' + esc(String(l.qtyKg)) + ' kg' : '') + '</p>';
      if (check.price.status === 'below') {
        priceLine += '<p class="warning">⚠ ' + esc(t(state.lang, 'belowFair')) +
          ' (' + esc(Price.formatRupiah(check.price.low)) + '–' +
          esc(Price.formatRupiah(check.price.high)) + ' / kg)</p>';
      }
    }
    var modBadge = check.moderation.status === 'clear'
      ? badgeHtml('ok', '🛡️ ' + t(state.lang, 'clear'))
      : badgeHtml('warn', '🛡️ ' + t(state.lang, 'flagged'));
    var trBadge = check.translation.available
      ? badgeHtml('ok', '🌐 ' + t(state.lang, 'translationReady'))
      : badgeHtml('muted', '🌐 ' + t(state.lang, 'original') + ' ' +
          check.translation.detected.toUpperCase() + ' — ' + t(state.lang, 'translationPending'));
    var prBadge;
    if (check.price.status === 'below') prBadge = badgeHtml('warn', '💰 ' + t(state.lang, 'belowFair'));
    else if (check.price.status === 'ok') prBadge = badgeHtml('ok', '💰 ' + t(state.lang, 'fair'));
    else if (check.price.status === 'unknown') prBadge = badgeHtml('muted', '💰 ' + t(state.lang, 'noRef'));
    else prBadge = badgeHtml('muted', '💰 ' + t(state.lang, 'noPrice'));
    var syncBadge = l.queued
      ? badgeHtml('warn', '◌ ' + t(state.lang, 'waiting'))
      : badgeHtml('ok', '✓ ' + t(state.lang, 'synced'));
    html += '<article class="card' + (l.queued ? ' is-queued' : '') + '">' +
      '<div class="card-top"><span class="cat">' + esc(categoryLabel(l.category, state.lang)) +
      '</span>' + syncBadge + '</div>' +
      '<h3>' + esc(listingTitle(l)) + '</h3>' +
      priceLine +
      '<p>' + esc(listingDesc(l)) + '</p>' +
      '<p class="meta">' + esc(l.name) +
      (l.landedAt ? ' · ' + esc(t(state.lang, 'landed')) + ' ' + esc(l.landedAt) : '') +
      (l.contact ? ' · ' + esc(t(state.lang, 'contact')) + ': ' + esc(l.contact) : '') + '</p>' +
      '<div class="badges">' + modBadge + trBadge + prBadge + '</div>' +
      '</article>';
  }
  board.innerHTML = html;
}

function renderCrewPanel() {
  var flagged = 0, below = 0, checked = 0;
  for (var i = 0; i < state.listings.length; i++) {
    var c = crewCheck(state.listings[i]);
    checked++;
    if (c.moderation.status === 'flagged') flagged++;
    if (c.price.status === 'below') below++;
  }
  var el = document.getElementById('crew-stats');
  if (el) {
    el.textContent = checked + ' ' + (state.lang === 'id' ? 'pengumuman diperiksa' : 'notices checked') +
      ' · ' + flagged + ' ' + t(state.lang, 'flagged').toLowerCase() +
      ' · ' + below + ' ' + (state.lang === 'id' ? 'di bawah harga adil' : 'below fair price');
  }
}

function renderPriceTable() {
  var body = document.getElementById('price-table-body');
  if (!body) return;
  var html = '';
  var names = Object.keys(Price.FAIR_PRICES).sort();
  for (var i = 0; i < names.length; i++) {
    var r = Price.FAIR_PRICES[names[i]];
    html += '<tr><td>' + esc(names[i]) + '</td><td>' + esc(Price.formatRupiah(r.low)) +
      '</td><td>' + esc(Price.formatRupiah(r.high)) + '</td></tr>';
  }
  body.innerHTML = html;
}

function renderNetStatus() {
  var online = isOnline();
  var lantern = document.getElementById('lantern');
  var text = document.getElementById('net-status-text');
  var banner = document.getElementById('queue-banner');
  var fog = document.getElementById('fog-bar');
  lantern.classList.toggle('on', online);
  lantern.classList.toggle('off', !online);
  lantern.classList.toggle('syncing', state.syncing);
  if (state.syncing) {
    text.textContent = t(state.lang, 'syncing');
    fog.classList.add('visible');
  } else if (online) {
    text.textContent = t(state.lang, 'online');
    fog.classList.remove('visible');
  } else {
    text.textContent = t(state.lang, 'offline');
    fog.classList.add('visible');
  }
  var q = queuedCount(state.listings);
  if (q > 0) {
    banner.hidden = false;
    banner.textContent = '◌ ' + q + ' ' + t(state.lang, 'queuedNote');
  } else {
    banner.hidden = true;
    banner.textContent = '';
  }
}

function handleOnlineChange() {
  if (isOnline()) {
    var res = syncQueue(state.listings);
    if (res.syncedCount > 0) {
      state.syncing = true;
      renderNetStatus();
      state.listings = res.listings;
      saveState();
      window.setTimeout(function () {
        state.syncing = false;
        renderAll();
      }, 800);
      return;
    }
  }
  renderAll();
}

function bindEvents() {
  document.getElementById('lang-en').addEventListener('click', function () {
    state.lang = 'en'; saveState(); renderAll();
  });
  document.getElementById('lang-id').addEventListener('click', function () {
    state.lang = 'id'; saveState(); renderAll();
  });
  document.getElementById('search-input').addEventListener('input', function (ev) {
    state.query = ev.target.value; renderBoard();
  });
  document.getElementById('simulate-offline').addEventListener('change', function (ev) {
    state.simulateOffline = ev.target.checked;
    handleOnlineChange();
  });
  document.getElementById('reset-demo').addEventListener('click', function () {
    state.listings = JSON.parse(JSON.stringify(SEED_LISTINGS));
    saveState();
    renderAll();
    document.getElementById('form-msg').textContent = t(state.lang, 'resetDone');
  });
  document.getElementById('post-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var priceVal = document.getElementById('f-price').value.trim();
    var qtyVal = document.getElementById('f-qty').value.trim();
    var data = {
      title: document.getElementById('f-title').value,
      category: document.getElementById('f-category').value,
      species: document.getElementById('f-species').value || null,
      qtyKg: qtyVal ? Number(qtyVal) : null,
      pricePerKg: priceVal ? Number(priceVal) : null,
      description: document.getElementById('f-desc').value,
      name: document.getElementById('f-name').value,
      contact: document.getElementById('f-contact').value
    };
    var res = createListing(data, isOnline());
    var msg = document.getElementById('form-msg');
    if (!res.ok) {
      msg.textContent = t(state.lang, 'formErr');
      msg.classList.add('error');
      return;
    }
    state.listings.unshift(res.listing);
    saveState();
    ev.target.reset();
    msg.classList.remove('error');
    msg.textContent = res.listing.queued
      ? t(state.lang, 'formOkQueued')
      : t(state.lang, 'formOk');
    renderAll();
  });
  window.addEventListener('online', handleOnlineChange);
  window.addEventListener('offline', handleOnlineChange);
}

function init() {
  loadState();
  bindEvents();
  renderAll();
  if ('serviceWorker' in navigator && window.location.protocol.indexOf('http') === 0) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* offline cache is optional */ });
  }
}

if (isBrowser) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}

/* Node export for tests (browser ignores this block). */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    CATEGORIES: CATEGORIES,
    I18N: I18N,
    SEED_LISTINGS: SEED_LISTINGS,
    categoryLabel: categoryLabel,
    t: t,
    moderateListing: moderateListing,
    detectLanguage: detectLanguage,
    crewCheck: crewCheck,
    filterListings: filterListings,
    validatePost: validatePost,
    createListing: createListing,
    syncQueue: syncQueue,
    queuedCount: queuedCount,
    STORAGE_KEY: STORAGE_KEY
  };
}
