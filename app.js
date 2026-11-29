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
var Sync = null;
var QR = null;
if (typeof require !== 'undefined' && typeof module !== 'undefined') {
  Price = require('./price-check.js');
  Sync = require('./sync-packet.js');
  QR = require('./qr.js');
} else if (typeof window !== 'undefined' && window.GhostBoardPrice) {
  Price = window.GhostBoardPrice;
  Sync = window.GhostBoardSync;
  QR = window.GhostBoardQR;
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
    tagline: 'When the power dies, the board keeps working — post it once, the whole harbor sees it.',
    footer: 'GhostBoard — when the power dies, the board keeps working. Kiroween 2026 · MIT License · No account, no server, no tracking.',
    boardLabel: 'Board',
    syncTitle: 'Sync Packets — carry the board on foot',
    syncIntro: 'No signal? No problem. Export the board as a .ghost file, carry it to another phone, and import it there. Notices are matched by content hash, so nothing is ever duplicated.',
    exportBtn: 'Export board (.ghost)',
    copyBtn: 'Copy packet JSON',
    importBtn: 'Import packet…',
    syncFrom: 'Packet from “{board}”: ',
    syncNew: 'new',
    syncUpdated: 'updated',
    syncHad: 'already had',
    syncRejected: 'rejected',
    syncExportDone: 'Exported {file} — {count} notices.',
    syncCopyDone: 'Packet JSON copied — {count} notices.',
    syncImportError: 'Could not import: {error}',
    qrLabel: 'Share one notice as a QR code',
    qrBtn: 'Show QR',
    qrTooLong: 'This notice is too long for a QR code — use the .ghost file instead.',
    qrShown: 'QR code — version {v}, {n} bytes. Point any phone camera at it.',
    qrPick: 'Choose a notice…',
    cmdHelp: 'B — board · P — post · S — sync · T — theme · ? — this help',
    how4: '4. Carry the board: export a Sync Packet (.ghost) and import it on another phone — no signal needed.',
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
    tagline: 'Saat listrik padam, papan tetap bekerja — sekali tempel, satu pelabuhan melihatnya.',
    footer: 'GhostBoard — saat listrik padam, papan tetap bekerja. Kiroween 2026 · Lisensi MIT · Tanpa akun, tanpa server, tanpa pelacakan.',
    boardLabel: 'Papan',
    syncTitle: 'Paket Sinkron — bawa papan dengan berjalan kaki',
    syncIntro: 'Tidak ada sinyal? Tidak masalah. Ekspor papan sebagai file .ghost, bawa ke HP lain, dan impor di sana. Pengumuman dicocokkan lewat hash konten, jadi tidak ada yang pernah ganda.',
    exportBtn: 'Ekspor papan (.ghost)',
    copyBtn: 'Salin JSON paket',
    importBtn: 'Impor paket…',
    syncFrom: 'Paket dari “{board}”: ',
    syncNew: 'baru',
    syncUpdated: 'diperbarui',
    syncHad: 'sudah ada',
    syncRejected: 'ditolak',
    syncExportDone: 'Diekspor {file} — {count} pengumuman.',
    syncCopyDone: 'JSON paket disalin — {count} pengumuman.',
    syncImportError: 'Tidak bisa mengimpor: {error}',
    qrLabel: 'Bagikan satu pengumuman sebagai kode QR',
    qrBtn: 'Tampilkan QR',
    qrTooLong: 'Pengumuman ini terlalu panjang untuk kode QR — pakai file .ghost.',
    qrShown: 'Kode QR — versi {v}, {n} byte. Arahkan kamera HP apa pun ke sana.',
    qrPick: 'Pilih pengumuman…',
    cmdHelp: 'B — papan · P — posting · S — sinkron · T — tema · ? — bantuan ini',
    how4: '4. Bawa papan: ekspor Paket Sinkron (.ghost) dan impor di HP lain — tanpa sinyal.',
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

/** Fill {placeholders} in an i18n string. */
function fmt(str, vars) {
  return String(str).replace(/\{(\w+)\}/g, function (_, k) {
    return vars[k] !== undefined ? vars[k] : '{' + k + '}';
  });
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
/* Boards — three seed boards, one app                                 */
/*                                                                     */
/* Harbor is the daily board. Emergency is the board for a blackout:   */
/* shelter, water, fuel, missing neighbors — the board as resilient    */
/* community infrastructure, not nostalgia. Mutual Aid is gotong       */
/* royong: neighbors sharing tools, boats, and work. Switching boards  */
/* loads that board's seed; a Sync Packet can carry notices between    */
/* boards and between phones.                                          */
/* ------------------------------------------------------------------ */

var SEED_EMERGENCY = [
  {
    id: 'seed-e01', category: 'announcements', species: null, qtyKg: null, pricePerKg: null,
    title: 'POWER OUT — shelter open at the village hall, 40 beds',
    titleId: 'LISTRIK PADAM — balai desa buka sebagai tempat mengungsi, 40 tempat tidur',
    description: 'Power out since 18:20 across the village. The village hall is open as a shelter: 40 beds, drinking water, phone charging 19:00–21:00. Bring a blanket if you have one.',
    descriptionId: 'Listrik padam sejak 18:20 di seluruh desa. Balai desa buka sebagai tempat mengungsi: 40 tempat tidur, air minum, isi daya HP 19:00–21:00. Bawa selimut jika ada.',
    name: 'Village Hall', contact: '', landedAt: '', createdAt: '2026-11-26T18:35:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-e02', category: 'jobs', species: null, qtyKg: null, pricePerKg: null,
    title: 'Need: 5 jerry cans of fuel for the shelter generator',
    titleId: 'Butuh: 5 jeriken bahan bakar untuk genset balai desa',
    description: 'The generator runs the water pump and the shelter lights. Fuel needed before 22:00 — the mosque has 2 cans, we need 3 more.',
    descriptionId: 'Genset menyalakan pompa air dan lampu balai desa. Bahan bakar dibutuhkan sebelum 22:00 — masjid punya 2 jeriken, butuh 3 lagi.',
    name: 'Pak RT 03', contact: '0821-7788-9900', landedAt: '', createdAt: '2026-11-26T18:50:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-e03', category: 'announcements', species: null, qtyKg: null, pricePerKg: null,
    title: 'Water pump offline — well water at Pak RT’s house',
    titleId: 'Pompa air mati — air sumur di rumah Pak RT',
    description: 'The electric pump is down with the power. Well water is available at Pak RT’s house, bring your own buckets, until 21:00.',
    descriptionId: 'Pompa listrik mati bersama listrik. Air sumur tersedia di rumah Pak RT, bawa ember sendiri, sampai 21:00.',
    name: 'Pak RT 03', contact: '', landedAt: '', createdAt: '2026-11-26T19:05:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-e04', category: 'jobs', species: null, qtyKg: null, pricePerKg: null,
    title: 'Free: 30 packs of candles + matches, pier 1',
    titleId: 'Gratis: 30 paket lilin + korek api, dermaga 1',
    description: 'Candles and matches for families without lamps. One pack per household, at the blue boat on pier 1.',
    descriptionId: 'Lilin dan korek api untuk keluarga tanpa lampu. Satu paket per rumah, di perahu biru dermaga 1.',
    name: 'Bu Siti', contact: '', landedAt: '', createdAt: '2026-11-26T19:10:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-e05', category: 'lost', species: null, qtyKg: null, pricePerKg: null,
    title: 'Missing: Mr. Karso, 78, last seen near pier 3',
    titleId: 'Hilang: Pak Karso, 78 tahun, terakhir di dermaga 3',
    description: 'Mr. Karso left home at 17:30 to check his boat and has not returned. Grey sarong, blue cap. Please check the piers and call his family.',
    descriptionId: 'Pak Karso keluar rumah 17:30 untuk memeriksa perahu dan belum kembali. Sarung abu-abu, topi biru. Tolong periksa dermaga dan hubungi keluarganya.',
    name: 'Keluarga Karso', contact: '0813-4455-6677', landedAt: '', createdAt: '2026-11-26T19:20:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-e06', category: 'lost', species: null, qtyKg: null, pricePerKg: null,
    title: 'Found: a red jerry can at the mosque steps',
    titleId: 'Ditemukan: jeriken merah di tangga masjid',
    description: 'A red 5-litre jerry can found at the mosque steps after evening prayer. Claim it at the mosque office.',
    descriptionId: 'Jeriken merah 5 liter ditemukan di tangga masjid setelah salat magrib. Ambil di kantor masjid.',
    name: 'Takmir Masjid', contact: '', landedAt: '', createdAt: '2026-11-26T19:30:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-e07', category: 'jobs', species: null, qtyKg: null, pricePerKg: null,
    title: 'Volunteers needed: check on elderly residents door to door',
    titleId: 'Butuh relawan: kunjungi warga lansia dari rumah ke rumah',
    description: 'Two volunteers per alley, flashlights provided. Start at the village hall 20:00. We check every house with an elderly resident living alone.',
    descriptionId: 'Dua relawan per gang, senter disediakan. Kumpul di balai desa 20:00. Kami kunjungi setiap rumah lansia yang tinggal sendiri.',
    name: 'Karang Taruna', contact: '0857-2233-4455', landedAt: '', createdAt: '2026-11-26T19:15:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-e08', category: 'announcements', species: null, qtyKg: null, pricePerKg: null,
    title: 'Ice available: 20 blocks at the cold storage',
    titleId: 'Es tersedia: 20 balok di gudang dingin',
    description: 'The cold storage runs on its own generator. 20 blocks of ice left for fish that must not spoil — first come, first served, one block per boat.',
    descriptionId: 'Gudang dingin pakai genset sendiri. Tersisa 20 balok es untuk ikan yang tidak boleh rusak — siapa cepat dia dapat, satu balok per perahu.',
    name: 'Cold Storage', contact: '', landedAt: '', createdAt: '2026-11-26T18:45:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-e09', category: 'announcements', species: null, qtyKg: null, pricePerKg: null,
    title: 'Charging station: solar panels at the school, 07:00–17:00',
    titleId: 'Stasiun isi daya: panel surya di sekolah, 07:00–17:00',
    description: 'The school’s solar panels charge phones and radios tomorrow 07:00–17:00. Bring your own cable. Medical devices first.',
    descriptionId: 'Panel surya sekolah mengisi daya HP dan radio besok 07:00–17:00. Bawa kabel sendiri. Alat medis didahulukan.',
    name: 'SDN Jatirejo', contact: '', landedAt: '', createdAt: '2026-11-26T19:40:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-e10', category: 'jobs', species: null, qtyKg: null, pricePerKg: null,
    title: 'Shared diesel: 100 litres, split by need',
    titleId: 'Solar bersama: 100 liter, dibagi sesuai kebutuhan',
    description: 'The cooperative’s diesel stock is shared while the power is out. Boats that must sail tomorrow get priority. Register at the harbor office.',
    descriptionId: 'Stok solar koperasi dibagi selama listrik padam. Perahu yang harus melaut besok didahulukan. Daftar di kantor pelabuhan.',
    name: 'KUB Bintang Sejahtera', contact: '', landedAt: '', createdAt: '2026-11-26T19:00:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-e11', category: 'announcements', species: null, qtyKg: null, pricePerKg: null,
    title: 'Clinic open: nurse on duty until 22:00',
    titleId: 'Klinik buka: perawat jaga sampai 22:00',
    description: 'The village clinic stays open on lamp light until 22:00. Bring your chronic medicine list. Emergency cases go to the hospital by boat.',
    descriptionId: 'Klinik desa tetap buka dengan lampu sampai 22:00. Bawa daftar obat rutin. Kasus darurat dibawa ke rumah sakit dengan perahu.',
    name: 'Bidan Desa', contact: '0822-9900-1122', landedAt: '', createdAt: '2026-11-26T19:25:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-e12', category: 'catch', species: 'Tongkol', qtyKg: 80, pricePerKg: 22000,
    title: 'Tongkol, 80 kg — must sell before the ice melts',
    titleId: 'Tongkol, 80 kg — harus terjual sebelum es mencair',
    description: 'Caught this morning, ice is melting with the power out. Sold at the fair harbor price, whole load preferred.',
    descriptionId: 'Tangkapan pagi ini, es mencair karena listrik padam. Dijual dengan harga pelabuhan yang adil, borongan diutamakan.',
    name: 'Pak Harto', contact: '0821-5566-7788', landedAt: '06:00', createdAt: '2026-11-26T18:40:00+07:00',
    queued: false, synced: true
  }
];

var SEED_MUTUAL = [
  {
    id: 'seed-m01', category: 'announcements', species: null, qtyKg: null, pricePerKg: null,
    title: 'Gotong royong: repair the pier, Saturday 07:00',
    titleId: 'Gotong royong: perbaiki dermaga, Sabtu 07:00',
    description: 'The north pier needs new planks before the season. Bring hammers and saws if you have them; lunch is provided by the village.',
    descriptionId: 'Dermaga utara butuh papan baru sebelum musim. Bawa palu dan gergaji jika ada; makan siang disediakan desa.',
    name: 'Kepala Desa', contact: '', landedAt: '', createdAt: '2026-11-26T08:00:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-m02', category: 'jobs', species: null, qtyKg: null, pricePerKg: null,
    title: 'Shared boat engine — book a slot this week',
    titleId: 'Mesin perahu bersama — pesan slot minggu ini',
    description: 'The cooperative’s spare engine is free for members this week. Book a day at the harbor office; fuel is shared by use.',
    descriptionId: 'Mesin cadangan koperasi gratis untuk anggota minggu ini. Pesan hari di kantor pelabuhan; bahan bakar dibagi sesuai pemakaian.',
    name: 'KUB Bintang Sejahtera', contact: '', landedAt: '', createdAt: '2026-11-26T08:10:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-m03', category: 'jobs', species: null, qtyKg: null, pricePerKg: null,
    title: 'Free: net-mending workshop, bring your net',
    titleId: 'Gratis: lokakarya menambal jaring, bawa jaringmu',
    description: 'Pak Darno teaches net mending every Sunday 09:00 at the harbor shed. Bring your torn net and thread; beginners welcome.',
    descriptionId: 'Pak Darno mengajar menambal jaring tiap Minggu 09:00 di gudang pelabuhan. Bawa jaring robek dan benang; pemula boleh ikut.',
    name: 'Pak Darno', contact: '', landedAt: '', createdAt: '2026-11-26T08:20:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-m04', category: 'jobs', species: null, qtyKg: null, pricePerKg: null,
    title: 'Need: a strong back to haul the boat, Friday',
    titleId: 'Butuh: tenaga kuat menarik perahu, Jumat',
    description: 'Our boat needs hauling for hull repair on Friday 08:00. Four people, two hours, lunch and a share of the next catch.',
    descriptionId: 'Perahu kami perlu ditarik untuk perbaikan lambung Jumat 08:00. Empat orang, dua jam, makan siang dan bagi hasil tangkapan berikutnya.',
    name: 'Pak Bambang', contact: '0812-9900-1122', landedAt: '', createdAt: '2026-11-26T08:30:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-m05', category: 'lost', species: null, qtyKg: null, pricePerKg: null,
    title: 'Lost: a wooden oar near the mangroves',
    titleId: 'Hilang: dayung kayu dekat hutan bakau',
    description: 'A carved wooden oar, lost near the mangroves yesterday. It belonged to my late father — a reward for its return.',
    descriptionId: 'Dayung kayu ukir, hilang dekat hutan bakau kemarin. Milik almarhum ayah saya — ada imbalan bagi yang mengembalikan.',
    name: 'Pak Agus', contact: '0823-4455-6677', landedAt: '', createdAt: '2026-11-25T19:00:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-m06', category: 'announcements', species: null, qtyKg: null, pricePerKg: null,
    title: 'Community kitchen: Friday lunch, bring rice',
    titleId: 'Dapur umum: makan siang Jumat, bawa beras',
    description: 'Friday lunch at the village hall, cooked together. Bring a cup of rice per family; fish and vegetables are provided.',
    descriptionId: 'Makan siang Jumat di balai desa, dimasak bersama. Bawa secangkir beras per keluarga; ikan dan sayur disediakan.',
    name: 'Ibu-ibu PKK', contact: '', landedAt: '', createdAt: '2026-11-26T08:40:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-m07', category: 'jobs', species: null, qtyKg: null, pricePerKg: null,
    title: 'Borrow: a hand winch for launching boats',
    titleId: 'Pinjam: katrol tangan untuk meluncurkan perahu',
    description: 'Need a hand winch for two days to launch a repaired boat. Will return it cleaned and with 10 kg of fish as thanks.',
    descriptionId: 'Butuh katrol tangan dua hari untuk meluncurkan perahu yang diperbaiki. Dikembalikan bersih plus 10 kg ikan sebagai terima kasih.',
    name: 'Pak Joko', contact: '0857-1122-3344', landedAt: '', createdAt: '2026-11-26T08:50:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-m08', category: 'catch', species: 'Layang', qtyKg: 60, pricePerKg: 24000,
    title: 'Layang, 60 kg — fair price, pier 1',
    titleId: 'Layang, 60 kg — harga adil, dermaga 1',
    description: 'Good layang for frying, sold at the fair harbor price. Sold by the kilo at pier 1, near the blue boat.',
    descriptionId: 'Layang bagus untuk digoreng, dijual dengan harga pelabuhan yang adil. Per kilo di dermaga 1, dekat perahu biru.',
    name: 'Bu Siti', contact: '', landedAt: '07:00', createdAt: '2026-11-26T07:15:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-m09', category: 'announcements', species: null, qtyKg: null, pricePerKg: null,
    title: 'Tide table: high tide 04:30 and 16:45 this week',
    titleId: 'Jadwal pasang: pasang tinggi 04:30 dan 16:45 minggu ini',
    description: 'High tides at 04:30 and 16:45 all week. Plan departures on the rising tide; the channel is shallow at low water.',
    descriptionId: 'Pasang tinggi 04:30 dan 16:45 sepanjang minggu. Rencanakan berangkat saat air naik; alur dangkal saat surut.',
    name: 'Harbor Office', contact: '', landedAt: '', createdAt: '2026-11-25T16:30:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-m10', category: 'lost', species: null, qtyKg: null, pricePerKg: null,
    title: 'Found: a child’s red sandal at the harbor steps',
    titleId: 'Ditemukan: sandal merah anak di tangga pelabuhan',
    description: 'One small red sandal found at the harbor steps this morning. Claim it at the harbor office.',
    descriptionId: 'Satu sandal merah kecil ditemukan di tangga pelabuhan pagi ini. Ambil di kantor pelabuhan.',
    name: 'Bu Dewi', contact: '', landedAt: '', createdAt: '2026-11-26T07:40:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-m11', category: 'jobs', species: null, qtyKg: null, pricePerKg: null,
    title: 'Volunteer: teach basic phone skills, Sunday',
    titleId: 'Relawan: ajar keterampilan dasar HP, Minggu',
    description: 'Teach elders to save contacts, read the board, and call for help. One hour, Sunday 10:00, at the village hall.',
    descriptionId: 'Ajar warga lansia menyimpan kontak, membaca papan, dan menelepon bantuan. Satu jam, Minggu 10:00, di balai desa.',
    name: 'Karang Taruna', contact: '0857-2233-4455', landedAt: '', createdAt: '2026-11-26T09:00:00+07:00',
    queued: false, synced: true
  },
  {
    id: 'seed-m12', category: 'announcements', species: null, qtyKg: null, pricePerKg: null,
    title: 'Harbor cleanup, first Sunday of the month',
    titleId: 'Bersih-bersih pelabuhan, Minggu pertama tiap bulan',
    description: 'Monthly harbor cleanup, first Sunday 07:00. Gloves and bags provided; the village provides breakfast after.',
    descriptionId: 'Bersih-bersih pelabuhan bulanan, Minggu pertama 07:00. Sarung tangan dan kantong disediakan; desa menyediakan sarapan setelahnya.',
    name: 'KUB Bintang Sejahtera', contact: '', landedAt: '', createdAt: '2026-11-25T17:00:00+07:00',
    queued: false, synced: true
  }
];

var SEED_BOARDS = {
  harbor: {
    id: 'harbor', icon: '⚓', name: 'Jatirejo Harbor', nameId: 'Pelabuhan Jatirejo',
    descEn: 'The daily board: catch, jobs, lost & found, announcements.',
    descId: 'Papan harian: tangkapan, kerja, hilang & temuan, pengumuman.',
    listings: SEED_LISTINGS
  },
  emergency: {
    id: 'emergency', icon: '🚨', name: 'Emergency Board — Blackout', nameId: 'Papan Darurat — Listrik Padam',
    descEn: 'When the power dies, the board keeps working: shelter, water, fuel, missing neighbors.',
    descId: 'Saat listrik padam, papan tetap bekerja: tempat mengungsi, air, bahan bakar, tetangga yang hilang.',
    listings: SEED_EMERGENCY
  },
  mutual: {
    id: 'mutual', icon: '🤝', name: 'Mutual Aid — Gotong Royong', nameId: 'Gotong Royong — Saling Bantu',
    descEn: 'Neighbors helping neighbors: shared tools, shared boats, shared work.',
    descId: 'Tetangga membantu tetangga: alat bersama, perahu bersama, kerja bersama.',
    listings: SEED_MUTUAL
  }
};

var BOARD_ORDER = ['harbor', 'emergency', 'mutual'];

/** Deep copy of a board's seed listings (mutating it never touches the seed). */
function boardSeed(boardId) {
  var b = SEED_BOARDS[boardId] || SEED_BOARDS.harbor;
  return JSON.parse(JSON.stringify(b.listings));
}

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
  board: 'harbor',
  theme: 'crt',
  filter: 'all',
  query: '',
  simulateOffline: false,
  syncing: false,
  listings: [],
  boards: {}
};

function currentBoard() {
  return SEED_BOARDS[state.board] || SEED_BOARDS.harbor;
}

function loadState() {
  try {
    var raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var saved = JSON.parse(raw);
      if (saved) {
        if (saved.lang === 'en' || saved.lang === 'id') state.lang = saved.lang;
        if (saved.board && SEED_BOARDS[saved.board]) state.board = saved.board;
        if (saved.theme === 'crt' || saved.theme === 'modern') state.theme = saved.theme;
        /* Per-board listings (v2). Old saves carry a single `listings`
         * array: that was the harbor board. */
        if (saved.boards && typeof saved.boards === 'object') {
          BOARD_ORDER.forEach(function (id) {
            if (Array.isArray(saved.boards[id]) && saved.boards[id].length) {
              state.boards[id] = saved.boards[id];
            }
          });
        }
        if (Array.isArray(saved.listings) && saved.listings.length &&
            !state.boards[state.board]) {
          state.boards[state.board] = saved.listings;
        }
        if (state.boards[state.board]) {
          state.listings = state.boards[state.board];
          return;
        }
      }
    }
  } catch (e) { /* storage unavailable — fall through to seed */ }
  state.listings = boardSeed(state.board);
  state.boards[state.board] = state.listings;
}

function saveState() {
  /* Keep the per-board map in sync: switching boards must never lose
   * the posts made on the board you leave. */
  state.boards[state.board] = state.listings;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      lang: state.lang, board: state.board, theme: state.theme,
      boards: state.boards, listings: state.listings
    }));
  } catch (e) { /* storage unavailable — app still works in memory */ }
}

/** Switch to another board (loads that board's saved listings, or its
 *  seed). The board you leave keeps its posts. */
function switchBoard(boardId) {
  if (!SEED_BOARDS[boardId]) boardId = 'harbor';
  state.boards[state.board] = state.listings;
  state.board = boardId;
  state.listings = state.boards[boardId] || boardSeed(boardId);
  state.boards[boardId] = state.listings;
  state.filter = 'all';
  state.query = '';
  saveState();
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
  renderQrSelect();
  applyTheme();
}

function applyTheme() {
  document.body.setAttribute('data-theme', state.theme);
  var crt = document.getElementById('theme-crt');
  var modern = document.getElementById('theme-modern');
  if (crt) crt.classList.toggle('active', state.theme === 'crt');
  if (modern) modern.classList.toggle('active', state.theme === 'modern');
}

function boardName() {
  var b = currentBoard();
  return b.icon + ' ' + (state.lang === 'id' ? b.nameId : b.name);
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
  var boardNameEl = document.getElementById('board-name');
  if (boardNameEl) boardNameEl.textContent = boardName();
  var boardDescEl = document.getElementById('board-desc');
  if (boardDescEl) {
    var b = currentBoard();
    boardDescEl.textContent = state.lang === 'id' ? b.descId : b.descEn;
  }
  var boardSelect = document.getElementById('board-select');
  if (boardSelect) boardSelect.value = state.board;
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

/* ------------------------------------------------------------------ */
/* Sync Packets — export / import / QR (DOM glue; logic is in          */
/* sync-packet.js and qr.js)                                           */
/* ------------------------------------------------------------------ */

function renderQrSelect() {
  var sel = document.getElementById('qr-notice');
  if (!sel) return;
  var prev = sel.value;
  var html = '<option value="">' + esc(t(state.lang, 'qrPick')) + '</option>';
  for (var i = 0; i < state.listings.length; i++) {
    var l = state.listings[i];
    var title = listingTitle(l);
    if (title.length > 48) title = title.slice(0, 47) + '…';
    html += '<option value="' + esc(l.id) + '">' + esc(title) + '</option>';
  }
  sel.innerHTML = html;
  if (prev) sel.value = prev;
}

function syncResultLine(res, packetBoard) {
  var parts = [];
  if (packetBoard) parts.push(fmt(t(state.lang, 'syncFrom'), { board: packetBoard }));
  parts.push(res.added.length + ' ' + t(state.lang, 'syncNew') + ' · ' +
    res.updated.length + ' ' + t(state.lang, 'syncUpdated') + ' · ' +
    res.skipped.length + ' ' + t(state.lang, 'syncHad') + ' · ' +
    res.rejected.length + ' ' + t(state.lang, 'syncRejected'));
  return parts.join('');
}

function packetFileName() {
  var d = new Date();
  function p(n) { return (n < 10 ? '0' : '') + n; }
  return 'ghostboard-' + state.board + '-' + d.getFullYear() + p(d.getMonth() + 1) +
    p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.ghost';
}

function exportPacket() {
  var b = currentBoard();
  var packet = Sync.createPacket(state.listings, state.board,
    state.lang === 'id' ? b.nameId : b.name);
  var text = Sync.packetToText(packet);
  var file = packetFileName();
  var blob = new Blob([text], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = file;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  var el = document.getElementById('sync-result');
  if (el) el.textContent = fmt(t(state.lang, 'syncExportDone'),
    { file: file, count: packet.count });
}

function copyPacket() {
  var b = currentBoard();
  var packet = Sync.createPacket(state.listings, state.board,
    state.lang === 'id' ? b.nameId : b.name);
  var text = Sync.packetToText(packet);
  var done = function () {
    var el = document.getElementById('sync-result');
    if (el) el.textContent = fmt(t(state.lang, 'syncCopyDone'), { count: packet.count });
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
  } else {
    fallbackCopy(text);
    done();
  }
}

function fallbackCopy(text) {
  var ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (e) { /* clipboard unavailable */ }
  document.body.removeChild(ta);
}

/** Import packet text (from a file). Returns true on a parsed packet. */
function importPacketText(text) {
  var el = document.getElementById('sync-result');
  var parsed = Sync.parsePacket(text);
  if (!parsed.ok) {
    if (el) el.textContent = fmt(t(state.lang, 'syncImportError'), { error: parsed.error });
    return false;
  }
  var res = Sync.mergePacket(state.listings, parsed.packet);
  state.listings = res.listings;
  saveState();
  renderAll();
  if (el) el.textContent = syncResultLine(res, parsed.packet.board || '');
  return true;
}

function showQr() {
  var sel = document.getElementById('qr-notice');
  var canvas = document.getElementById('qr-canvas');
  var note = document.getElementById('qr-note');
  if (!sel || !canvas || !note) return;
  var id = sel.value;
  var listing = null;
  for (var i = 0; i < state.listings.length; i++) {
    if (state.listings[i].id === id) { listing = state.listings[i]; break; }
  }
  if (!listing) { canvas.hidden = true; note.textContent = ''; return; }
  /* Try the full notice first; if it does not fit in a QR code, retry
   * without the second-language versions; if it still does not fit,
   * say so honestly instead of emitting an unscannable code. */
  var text = Sync.singleNoticeText(listing);
  var res = QR.encodeQR(text);
  if (res.error) {
    text = Sync.singleNoticeText(listing, true);
    res = QR.encodeQR(text);
  }
  if (res.error) {
    canvas.hidden = true;
    note.textContent = t(state.lang, 'qrTooLong');
    return;
  }
  QR.drawQR(canvas, res.modules, 6);
  canvas.hidden = false;
  var bytes = QR._debug.utf8Bytes(text).length;
  note.textContent = fmt(t(state.lang, 'qrShown'), { v: res.version, n: bytes });
}

function runCommand(cmd) {
  var help = document.getElementById('cmd-help');
  if (cmd === 'help') {
    if (help) help.hidden = !help.hidden;
    return;
  }
  if (help) help.hidden = true;
  if (cmd === 'board') {
    var board = document.getElementById('board');
    if (board) board.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var sel = document.getElementById('board-select');
    if (sel) sel.focus();
  } else if (cmd === 'post') {
    var title = document.getElementById('f-title');
    if (title) { title.scrollIntoView({ behavior: 'smooth', block: 'center' }); title.focus(); }
  } else if (cmd === 'sync') {
    var panel = document.getElementById('sync-panel');
    if (panel) { panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    var btn = document.getElementById('export-packet');
    if (btn) btn.focus();
  } else if (cmd === 'theme') {
    state.theme = state.theme === 'crt' ? 'modern' : 'crt';
    saveState();
    applyTheme();
  }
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
    state.listings = boardSeed(state.board);
    saveState();
    renderAll();
    document.getElementById('form-msg').textContent = t(state.lang, 'resetDone');
  });
  document.getElementById('board-select').addEventListener('change', function (ev) {
    switchBoard(ev.target.value);
    renderAll();
  });
  document.getElementById('theme-crt').addEventListener('click', function () {
    state.theme = 'crt'; saveState(); applyTheme();
  });
  document.getElementById('theme-modern').addEventListener('click', function () {
    state.theme = 'modern'; saveState(); applyTheme();
  });
  document.getElementById('export-packet').addEventListener('click', exportPacket);
  document.getElementById('copy-packet').addEventListener('click', copyPacket);
  document.getElementById('show-qr').addEventListener('click', showQr);
  document.getElementById('import-btn').addEventListener('click', function () {
    document.getElementById('import-file').click();
  });
  document.getElementById('import-file').addEventListener('change', function (ev) {
    var file = ev.target.files && ev.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () { importPacketText(String(reader.result || '')); };
    reader.readAsText(file);
    ev.target.value = '';
  });
  /* Command bar — buttons + keyboard (B/P/S/T/?), ignored while typing. */
  var cmds = document.querySelectorAll('#cmd-bar [data-cmd]');
  for (var ci = 0; ci < cmds.length; ci++) {
    cmds[ci].addEventListener('click', function (ev) {
      runCommand(ev.currentTarget.getAttribute('data-cmd'));
    });
  }
  document.addEventListener('keydown', function (ev) {
    var tag = ev.target && ev.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    var map = { b: 'board', p: 'post', s: 'sync', t: 'theme', '?': 'help' };
    var cmd = map[ev.key];
    if (cmd) { ev.preventDefault(); runCommand(cmd); }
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
    SEED_EMERGENCY: SEED_EMERGENCY,
    SEED_MUTUAL: SEED_MUTUAL,
    SEED_BOARDS: SEED_BOARDS,
    BOARD_ORDER: BOARD_ORDER,
    boardSeed: boardSeed,
    categoryLabel: categoryLabel,
    t: t,
    fmt: fmt,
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
