/**
 * GhostBoard — fair-price check (pure logic, no DOM, no network).
 *
 * Shared by the browser app (loaded before app.js) and by the Node tests
 * (require). UMD-style so it works in both worlds with no build step.
 *
 * Reference prices are realistic landing prices in Pasuruan, East Java,
 * Indonesia, November 2026 (IDR per kg, fresh catch sold at the harbor).
 * They are a starting guide, not a live market feed — the app says so
 * on screen, and the table lives here so judges can inspect it.
 */

'use strict';

var FAIR_PRICES = {
  'Tongkol':        { low: 18000, high: 28000, en: 'Eastern little tuna', id: 'Tongkol' },
  'Cakalang':       { low: 35000, high: 55000, en: 'Skipjack tuna', id: 'Cakalang' },
  'Kembung':        { low: 25000, high: 40000, en: 'Indian mackerel', id: 'Kembung' },
  'Layang':         { low: 20000, high: 32000, en: 'Scad', id: 'Layang' },
  'Teri':           { low: 20000, high: 35000, en: 'Anchovy (fresh)', id: 'Teri' },
  'Cumi':           { low: 45000, high: 75000, en: 'Squid', id: 'Cumi' },
  'Kakap Merah':    { low: 60000, high: 90000, en: 'Red snapper', id: 'Kakap Merah' },
  'Bandeng':        { low: 25000, high: 38000, en: 'Milkfish', id: 'Bandeng' }
};

/** A price more than 20% below the fair low triggers the warning. */
var BELOW_THRESHOLD = 0.8;

/**
 * Check one listing price against the reference table.
 * @param {string} species - key of FAIR_PRICES, or anything else.
 * @param {number} pricePerKg - price in IDR per kg.
 * @returns {{status: 'ok'|'below'|'unknown', species: string, price: number,
 *   low: number|null, high: number|null, message: string}}
 */
function checkFairPrice(species, pricePerKg) {
  var ref = FAIR_PRICES[species];
  if (!ref || typeof pricePerKg !== 'number' || !isFinite(pricePerKg) || pricePerKg <= 0) {
    return {
      status: 'unknown', species: species, price: pricePerKg,
      low: ref ? ref.low : null, high: ref ? ref.high : null,
      message: 'No reference price for this item — no warning.'
    };
  }
  if (pricePerKg < ref.low * BELOW_THRESHOLD) {
    return {
      status: 'below', species: species, price: pricePerKg,
      low: ref.low, high: ref.high,
      message: 'Below fair price — check with the buyer.'
    };
  }
  return {
    status: 'ok', species: species, price: pricePerKg,
    low: ref.low, high: ref.high,
    message: 'Within the fair price range.'
  };
}

function formatRupiah(n) {
  if (typeof n !== 'number' || !isFinite(n)) return '—';
  return 'Rp' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

var GhostBoardPrice = {
  FAIR_PRICES: FAIR_PRICES,
  BELOW_THRESHOLD: BELOW_THRESHOLD,
  checkFairPrice: checkFairPrice,
  formatRupiah: formatRupiah
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = GhostBoardPrice;
}
if (typeof window !== 'undefined') {
  window.GhostBoardPrice = GhostBoardPrice;
}
