import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { normalizeGpsCode, normalizeRegion, validateDeliveryAddress } from '../shared/deliveryAddress.js';
import { validateDeliveryAddress as middleware } from '../middleware/validateDeliveryAddress.js';

const good = { address: '12 Ring Road', city: 'Accra', state: 'Greater Accra', country: 'Ghana', postalCode: 'GA-184-9063' };
const errorsFor = (change) => Object.keys(validateDeliveryAddress({ ...good, ...change }).errors);

test('real Ghana addresses are accepted', () => {
  for (const change of [
    {}, { address: 'Opposite Shell, Adenta' }, { address: 'Hse 4, Nii Okaiman St.' }, { city: 'Tema Community 1' },
    { address: 'Near the market', city: 'Ho', state: 'Volta' }, { address: 'Hospital Road', city: 'Wa', state: 'Upper West' },
    { address: 'Methodist Church', city: 'Ejisu', state: 'Ashanti' }, { postalCode: '00233' }, { postalCode: '5.56000, -0.20500' },
  ]) assert.deepEqual(errorsFor(change), [], JSON.stringify(change));
});

test('each wrong field is reported', () => {
  for (const address of ['', 'a', 'asdf', 'aaaaaaa', '12345678', 'Accra', 'Kumasi', 'sdfghjk', '<b>Ring Road</b>', 'x'.repeat(201)]) assert.deepEqual(errorsFor({ address }), ['address'], address);
  for (const city of ['', 'x', '12345', 'test', 'bcdfg']) assert.deepEqual(errorsFor({ city }), ['city'], city);
  for (const state of ['', 'Lagos', 'GA']) assert.deepEqual(errorsFor({ state }), ['state'], state);
  for (const postalCode of ['', '12345', 'hello', 'GA-12', '51.50000, -0.12000']) assert.deepEqual(errorsFor({ postalCode }), ['postalCode'], postalCode);
  assert.deepEqual(errorsFor({ country: 'Togo' }), ['country']);
  assert.deepEqual(errorsFor({ city: 'Kumasi' }), ['state'], 'city in another region');
  assert.equal(Object.keys(validateDeliveryAddress(undefined).errors).length, 5);
});

test('small differences in typing are tidied', () => {
  assert.equal(normalizeRegion(' greater  accra region '), 'Greater Accra');
  assert.equal(normalizeGpsCode('ga1849063'), 'GA-184-9063');
  assert.equal(normalizeGpsCode('ak 1039 5028'), 'AK-1039-5028');
  assert.equal(validateDeliveryAddress({ ...good, address: '  12   Ring Road ' }).address.address, '12 Ring Road');
});

test('the API refuses a bad address and passes on a tidied one', () => {
  const res = { status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
  let passed = 0;
  middleware({ body: { shippingAddress: { ...good, city: '123' } } }, res, () => { passed += 1; });
  assert.equal(res.statusCode, 422);
  assert.equal(res.body.errors[0].field, 'shippingAddress.city');
  assert.equal(passed, 0);
  const req = { body: { shippingAddress: { ...good, state: 'greater accra region' } } };
  middleware(req, res, () => { passed += 1; });
  assert.equal(passed, 1);
  assert.equal(req.body.shippingAddress.state, 'Greater Accra');
});

const websiteCopy = new URL('../../shared/deliveryAddress.js', import.meta.url);
test('the website and API copies are the same', { skip: !existsSync(websiteCopy) && 'Website files are not here.' }, async () => {
  const read = async (url) => (await readFile(url, 'utf8')).replace(/\r\n/g, '\n');
  assert.equal(await read(websiteCopy), await read(new URL('../shared/deliveryAddress.js', import.meta.url)));
});
