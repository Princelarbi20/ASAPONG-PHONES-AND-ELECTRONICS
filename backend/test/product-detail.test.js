import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { Product } from '../modules/productSchema.js';
import { userRouter } from '../route/userRouter.js';

const ID = 'a'.repeat(24);
const chain = (value, capture = {}) => new Proxy({}, {
  get: (_target, name) => name === 'lean'
    ? async () => value
    : (arg) => { capture[name] = arg; return chain(value, capture); },
});

const serve = async (t) => {
  const app = express();
  app.use('/api/v1', userRouter);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  return `http://127.0.0.1:${server.address().port}/api/v1`;
};

test('product detail returns one product with at most four related summaries', async (t) => {
  const related = {};
  let relatedArgs;
  let productFilter;
  t.mock.method(Product, 'findOne', (filter) => { productFilter = filter; return chain({ _id: ID, name: 'Pixel', category: 'Phones' }); });
  t.mock.method(Product, 'find', (...args) => { relatedArgs = args; return chain([{ _id: 'other' }], related); });
  const response = await fetch(`${await serve(t)}/products/${ID}`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.product.name, 'Pixel');
  assert.equal(body.related.length, 1);
  assert.deepEqual(productFilter, { _id: ID, status: 'APPROVED' });
  assert.deepEqual(relatedArgs[0], { status: 'APPROVED', category: 'Phones', _id: { $ne: ID } });
  assert.equal(related.limit, 4);
  assert.equal(related.select.includes('description'), false);
});

test('product detail returns 404 for a missing product and 422 for a malformed id', async (t) => {
  t.mock.method(Product, 'findOne', () => chain(null));
  const base = await serve(t);
  assert.equal((await fetch(`${base}/products/${ID}`)).status, 404);
  assert.equal((await fetch(`${base}/products/not-an-id`)).status, 422);
});

test('new-arrival listing filters in the database', async (t) => {
  let filter;
  t.mock.method(Product, 'find', (value) => { filter = value; return chain([]); });
  const response = await fetch(`${await serve(t)}/get-All-product?summary=true&newArrival=true`);
  assert.equal(response.status, 200);
  assert.deepEqual(filter, { status: 'APPROVED', newArrival: true });
});
