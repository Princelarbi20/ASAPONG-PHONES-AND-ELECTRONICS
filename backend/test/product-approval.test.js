import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import mongoose from 'mongoose';
import { Product } from '../modules/productSchema.js';
import { Register } from '../modules/userRegister.js';
import { adminRouter } from '../route/adminRouter.js';
import { getAdminProducts, getAllProducts } from '../controllers/adminControllers/getAllProductsController.js';
import { updateProductStatusController } from '../controllers/adminControllers/updateProductStatusController.js';
import { addToCartController } from '../controllers/userController/addToCartController.js';
import { createOrderController } from '../controllers/userController/createOrderController.js';

const ID = 'a'.repeat(24);
const makeResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});
const rethrow = (error) => { throw error; };

test('the shop list is approved-only; the admin list shows everything or one status', async (t) => {
  const filters = [];
  const query = { select() { return this; }, sort() { return this; }, lean: async () => [] };
  t.mock.method(Product, 'find', (filter) => { filters.push(filter); return query; });
  // A customer cannot widen the shop list by sending a status.
  await getAllProducts({ query: { status: 'PENDING' } }, makeResponse());
  await getAdminProducts({ query: {} }, makeResponse());
  await getAdminProducts({ query: { status: 'PENDING' } }, makeResponse());
  assert.deepEqual(filters, [{ status: 'APPROVED' }, {}, { status: { $in: ['PENDING', null] } }]);
});

test('approving saves the status and a missing product returns 404', async (t) => {
  let args;
  let result = { _id: ID, status: 'APPROVED' };
  t.mock.method(Product, 'findByIdAndUpdate', async (...value) => { args = value; return result; });
  const req = { params: { id: ID }, body: { status: 'APPROVED' } };
  const res = makeResponse();
  await updateProductStatusController(req, res, rethrow);
  assert.equal(res.statusCode, 200);
  assert.equal(args[0], ID);
  assert.deepEqual(args[1], { $set: { status: 'APPROVED' } });
  result = null;
  const missing = makeResponse();
  await updateProductStatusController(req, missing, rethrow);
  assert.equal(missing.statusCode, 404);
});

test('admin product routes refuse visitors who are not signed in', async (t) => {
  const app = express();
  app.use(express.json());
  app.use(adminRouter);
  app.use((error, _req, res, _next) => res.status(error.statusCode || 500).json({}));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(`${base}/admin-products`)).status, 401);
  assert.equal((await fetch(`${base}/products-status/${ID}`, {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status: 'APPROVED' }),
  })).status, 401);
});

test('an unapproved product cannot be added to the cart', async (t) => {
  let filter;
  t.mock.method(Register, 'findById', async () => ({ cart: [] }));
  t.mock.method(Product, 'findOne', (value) => { filter = value; return { select: async () => null }; });
  const res = makeResponse();
  await addToCartController({ body: { productId: ID }, user: { id: ID } }, res, rethrow);
  assert.equal(res.statusCode, 404);
  assert.deepEqual(filter, { _id: ID, status: 'APPROVED' });
});

test('an unapproved product already in the cart cannot be ordered', async (t) => {
  const user = { _id: ID, cart: [{ quantity: 1, productId: { _id: ID, name: 'Hidden', status: 'PENDING', price: 10 } }] };
  t.mock.method(mongoose, 'startSession', async () => ({ withTransaction: (run) => run(), endSession: async () => {} }));
  t.mock.method(Register, 'findById', () => ({ session() { return this; }, populate: async () => user }));
  const updateOne = t.mock.method(Product, 'updateOne', async () => ({ modifiedCount: 1 }));
  const res = makeResponse();
  let error;
  await createOrderController({
    user: { id: ID },
    body: { shippingAddress: { address: '1 Main St', city: 'Accra', state: 'GA', country: 'Ghana', postalCode: '00233' } },
  }, res, (value) => { error = value; });
  assert.equal(error?.statusCode ?? res.statusCode, 409);
  assert.equal(updateOne.mock.callCount(), 0);
});
