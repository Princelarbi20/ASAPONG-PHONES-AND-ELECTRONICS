import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { Product } from '../modules/productSchema.js';
import { userRouter } from '../route/userRouter.js';

const setup = async (t, total = 30) => {
  const capture = {};
  const query = { lean: async () => [{ _id: 'p1', name: 'Pixel' }] };
  for (const name of ['select', 'sort', 'skip', 'limit']) query[name] = (value) => { capture[name] = value; return query; };
  const find = t.mock.method(Product, 'find', (filter, _projection, options) => { Object.assign(capture, { filter, options }); return query; });
  t.mock.method(Product, 'countDocuments', async (filter, options) => { Object.assign(capture, { countFilter: filter, countOptions: options }); return total; });
  const app = express();
  app.use(userRouter);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  return { capture, find, url: `http://127.0.0.1:${server.address().port}/products/category` };
};

test('a category page returns one page of approved product summaries', async (t) => {
  const { capture, url } = await setup(t);
  const response = await fetch(`${url}/washing%20machines?page=2&limit=12`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.pagination, { page: 2, limit: 12, total: 30, totalPages: 3 });
  assert.deepEqual(capture.filter, { category: 'washing machines', status: 'APPROVED' });
  assert.deepEqual(capture.countFilter, capture.filter);
  assert.deepEqual(capture.options, { collation: { locale: 'en', strength: 2 } });
  assert.deepEqual(capture.countOptions, capture.options);
  assert.equal(capture.skip, 12);
  assert.equal(capture.limit, 12);
  assert.deepEqual(capture.sort, { createdAt: -1, _id: -1 });
  assert.equal(capture.select.includes('description'), false);
});

test('filters and sorting run in the database', async (t) => {
  const { capture, url } = await setup(t);
  const response = await fetch(`${url}/phones?sort=price-low&minPrice=100&maxPrice=900&discounted=true&showroom=best&search=a.b`);
  assert.equal(response.status, 200);
  assert.deepEqual(capture.sort, { price: 1, _id: 1 });
  assert.deepEqual(capture.filter.price, { $gte: 100, $lte: 900 });
  assert.deepEqual(capture.filter.oldPrice, { $gt: 0 });
  assert.equal(capture.filter.isBestSelling, true);
  assert.equal(capture.filter.$or[0].name.test('a.b'), true);
  assert.equal(capture.filter.$or[0].name.test('axb'), false);
});

test('a page never holds more than 48 products and bad input is refused', async (t) => {
  const { capture, find, url } = await setup(t);
  await fetch(`${url}/phones?limit=100`);
  assert.equal(capture.limit, 48);
  const calls = find.mock.callCount();
  for (const query of ['page=0', 'sort=constructor', 'showroom=x', 'minPrice=-1', 'status=PENDING']) {
    assert.equal((await fetch(`${url}/phones?${query}`)).status, 422, query);
  }
  assert.equal(find.mock.callCount(), calls);
});

test('fields outside the schema are still sent to MongoDB as filters', () => {
  const query = Product.find({ isBestSelling: true, oldPrice: { $gt: 0 } });
  query.cast(Product);
  assert.deepEqual(query.getFilter(), { isBestSelling: true, oldPrice: { $gt: 0 } });
});
