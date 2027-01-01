import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { getShippingFee } from '../shared/shippingFee.js';

test('shipping is 15 up to and including 500, then free', () => {
  for (const [subtotal, fee] of [[0, 0], [1, 15], [499, 15], [500, 15], [501, 0]]) {
    assert.equal(getShippingFee(subtotal), fee);
  }
});

test('the website and server copies of the shipping rule match', (t) => {
  const website = new URL('../../shared/shippingFee.js', import.meta.url);
  if (!existsSync(website)) return t.skip('only the backend folder is present');
  const read = (url) => readFileSync(url, 'utf8').replace(/\r\n/g, '\n');
  assert.equal(read(website), read(new URL('../shared/shippingFee.js', import.meta.url)));
});
