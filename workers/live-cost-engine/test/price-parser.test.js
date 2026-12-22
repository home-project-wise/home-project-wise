import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePrice, parseSheetSqFt, parseThickness } from '../src/units.js';

test('accepts JSON-LD currency strings with trailing zero precision', () => {
  assert.equal(parsePrice('12.9500'), 12.95);
  assert.equal(parsePrice('$1,234.5000'), 1234.5);
});

test('rejects non-zero fractional precision beyond cents instead of rounding', () => {
  assert.equal(parsePrice('12.9510'), null);
  assert.equal(parsePrice('12.9501'), null);
});

test('keeps ordinary currency values and numeric prices unchanged', () => {
  assert.equal(parsePrice('$6.75'), 6.75);
  assert.equal(parsePrice('1234'), 1234);
  assert.equal(parsePrice(9.99), 9.99);
});

test('parses product titles that use hyphenated inch and foot units', () => {
  assert.equal(parseThickness('7/16-in. - 4-ft. x 8-ft. OSB'), '7/16');
  assert.equal(parseThickness('Drywall 1/2 In. Regular 4 Ft. x 8 Ft.'), '1/2');
  assert.equal(parseSheetSqFt('7/16-in. - 4-ft. x 8-ft. OSB'), 32);
  assert.equal(parseSheetSqFt('Drywall 1/2 In. Regular 4 Ft. x 8 Ft.'), 32);
});
