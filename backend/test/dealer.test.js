import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { Product } from '../modules/productSchema.js';
import { Orders } from '../modules/orderSchema.js';
import { dealerRouter } from '../route/dealerRouter.js';
import { getDealerProductsController } from '../controllers/dellarController/getDealerProductsController.js';
import { updateDealerProductController } from '../controllers/dellarController/updateDealerProductController.js';
import { updateDealerStockController } from '../controllers/dellarController/updateDealerStockController.js';
import { deleteDealerProductController } from '../controllers/dellarController/deleteDealerProductController.js';

const DEALER = 'd'.repeat(24);
const ID = 'a'.repeat(24);
const OWN = { _id: ID, dealerId: DEALER };
const makeResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});
const rethrow = (error) => { throw error; };
const body = { name: 'TV', description: 'A TV', category: 'Television', brand: 'LG', price: '100', stock: '3' };
const request = (extra = {}) => ({ params: { id: ID }, query: {}, body, user: { id: DEALER }, ...extra });

test('every dealer route refuses visitors who are not signed in', async (t) => {
  const app = express();
  app.use(express.json());
  app.use(dealerRouter);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const routes = [
    ['GET', '/dashboard-stats'], ['GET', '/products'], ['POST', '/products'], ['PUT', `/products/${ID}`],
    ['PATCH', `/products/${ID}/stock`], ['DELETE', `/products/${ID}`], ['GET', '/orders'],
    ['GET', '/profile'], ['PUT', '/profile'], ['PUT', '/change-password'],
  ];
  for (const [method, path] of routes) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method });
    assert.equal(response.status, 401, `${method} ${path}`);
  }
});

test('products are matched by dealer account, not by shop name', async (t) => {
  const filters = [];
  const query = { sort() { return this; }, skip() { return this; }, limit() { return this; }, lean: async () => [] };
  t.mock.method(Product, 'find', (filter) => { filters.push(filter); return query; });
  t.mock.method(Product, 'countDocuments', async () => 0);
  t.mock.method(Product, 'findOneAndUpdate', async (filter) => { filters.push(filter); return null; });
  t.mock.method(Product, 'exists', async (filter) => { filters.push(filter); return null; });
  await getDealerProductsController(request(), makeResponse(), rethrow);
  const stock = makeResponse();
  await updateDealerStockController(request(), stock, rethrow);
  const removal = makeResponse();
  await deleteDealerProductController(request(), removal, rethrow);
  assert.deepEqual(filters, [{ dealerId: DEALER }, OWN, OWN]);
  assert.equal(stock.statusCode, 404);
  assert.equal(removal.statusCode, 404);
});

test('editing needs approval again and only keeps images the product already had', async (t) => {
  let args;
  t.mock.method(Product, 'findOne', async () => ({ images: ['/uploads/products/a.png'], oldPrice: 90 }));
  t.mock.method(Product, 'findOneAndUpdate', async (...value) => { args = value; return {}; });
  await updateDealerProductController(request({
    body: { ...body, existingImages: JSON.stringify(['/uploads/products/a.png', 'https://evil.test/x.png']) },
  }), makeResponse(), rethrow);
  assert.deepEqual(args[0], OWN);
  assert.equal(args[1].$set.status, 'PENDING');
  assert.deepEqual(args[1].$set.images, ['/uploads/products/a.png']);
  assert.deepEqual(args[1].$unset, { oldPrice: 1 });
});

test('a product in an open order cannot be deleted', async (t) => {
  t.mock.method(Product, 'exists', async () => ({ _id: ID }));
  t.mock.method(Orders, 'exists', async () => ({ _id: ID }));
  const remove = t.mock.method(Product, 'findByIdAndDelete', async () => null);
  const res = makeResponse();
  await deleteDealerProductController(request(), res, rethrow);
  assert.equal(res.statusCode, 409);
  assert.equal(remove.mock.callCount(), 0);
});
