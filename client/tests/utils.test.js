import test from 'node:test';
import assert from 'node:assert/strict';
import { formatInr, getIstTodayString } from '../src/utils/format.js';
import en from '../src/i18n/locales/en.js';
import kn from '../src/i18n/locales/kn.js';
import hi from '../src/i18n/locales/hi.js';

test('formatInr formats paise into Indian Rupee strings', () => {
  assert.equal(formatInr(150000), '₹1,500.00');
  assert.equal(formatInr(59900, { decimals: 0 }), '₹599');
  assert.equal(formatInr(0), '₹0.00');
});

test('getIstTodayString formats IST YYYY-MM-DD', () => {
  const d = new Date('2026-06-15T19:00:00.000Z');
  assert.equal(getIstTodayString(d), '2026-06-16');
});

test('All locale files (en, kn, hi) have identical translation keys', () => {
  const enKeys = Object.keys(en).sort();
  const knKeys = Object.keys(kn).sort();
  const hiKeys = Object.keys(hi).sort();
  assert.deepEqual(knKeys, enKeys);
  assert.deepEqual(hiKeys, enKeys);
});
