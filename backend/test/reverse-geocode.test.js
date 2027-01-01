import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { reverseGeocode } from '../utils/reverseGeocode.js';
import { userRouter } from '../route/userRouter.js';

const useLookup = (t, implementation) => {
  process.env.REVERSE_GEOCODE_URL = 'https://maps.example/reverse';
  t.after(() => { delete process.env.REVERSE_GEOCODE_URL; });
  return t.mock.method(globalThis, 'fetch', implementation);
};
const reply = (address) => ({ ok: true, json: async () => ({ address }) });

test('no lookup is made until it is switched on', async (t) => {
  delete process.env.REVERSE_GEOCODE_URL;
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => reply({}));
  assert.equal(await reverseGeocode(5.56, -0.205), null);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('the address is mapped to checkout fields and nearby lookups share one request', async (t) => {
  const fetchMock = useLookup(t, async () => reply({
    house_number: '4', road: 'William Tubman Road', suburb: 'West Ridge', city: 'Accra', state: 'Greater Accra Region', country_code: 'gh',
  }));
  const expected = { address: '4 William Tubman Road, West Ridge', city: 'Accra', state: 'Greater Accra Region', countryCode: 'GH' };
  assert.deepEqual(await reverseGeocode(5.560011, -0.205011), expected);
  assert.deepEqual(await reverseGeocode(5.560012, -0.205012), expected);
  assert.equal(fetchMock.mock.callCount(), 1);
  const [url, options] = fetchMock.mock.calls[0].arguments;
  assert.equal(url.searchParams.get('lat'), '5.5600');
  assert.ok(options.headers['User-Agent']);
});

test('requests are at least one second apart', async (t) => {
  const times = [];
  useLookup(t, async () => { times.push(Date.now()); return reply({ city: 'Kumasi' }); });
  await Promise.all([reverseGeocode(6.1, -1.1), reverseGeocode(6.2, -1.2)]);
  assert.ok(times[1] - times[0] >= 950);
});

test('a failed lookup returns nothing and never logs the location', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  useLookup(t, async () => ({ ok: false, status: 500 }));
  assert.equal(await reverseGeocode(7.1234, -1.4321), null);
  assert.equal(JSON.stringify(log.mock.calls.map((call) => call.arguments)).includes('7.1234'), false);
});

test('visitors who are not signed in cannot use the lookup', async (t) => {
  const app = express();
  app.use(express.json());
  app.use(userRouter);
  app.use((error, _req, res, _next) => res.status(error.statusCode || 500).json({}));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const response = await fetch(`http://127.0.0.1:${server.address().port}/reverse-geocode`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ latitude: 5.5, longitude: -0.2 }),
  });
  assert.equal(response.status, 401);
});
