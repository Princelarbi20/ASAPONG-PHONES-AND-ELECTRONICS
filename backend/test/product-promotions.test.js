import test from 'node:test';
import assert from 'node:assert/strict';
import { Product } from '../modules/productSchema.js';
import { addProductController } from '../controllers/adminControllers/addProductController.js';
import { updateProductController } from '../controllers/adminControllers/updateProductController.js';

const ID = 'a'.repeat(24);
const makeResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});
const rethrow = (error) => { throw error; };
const body = { name: 'Pixel', description: 'Phone', price: '900', category: 'Phones', brand: 'Google', stock: '3', rating: '4' };

const update = async (t, extra) => {
  let saved;
  t.mock.method(Product, 'findById', async () => ({ images: [], imagePublicIds: [] }));
  t.mock.method(Product, 'findByIdAndUpdate', async (_id, change) => { saved = change.$set; return { _id: ID }; });
  const res = makeResponse();
  await updateProductController({ params: { id: ID }, body: { ...body, ...extra }, files: [] }, res, rethrow);
  return { res, saved };
};

test('a new product saves its old price and shop sections', async (t) => {
  let saved;
  t.mock.method(Product, 'create', async (value) => { saved = value; return value; });
  const res = makeResponse();
  await addProductController({ method: 'POST', params: {}, files: [], body: { ...body, oldPrice: '1200', isBestSelling: 'true', isSpeedShopping: 'false', newArrival: 'true' } }, res, rethrow);
  assert.equal(res.statusCode, 201);
  assert.equal(saved.oldPrice, 1200);
  assert.equal(saved.isBestSelling, true);
  assert.equal(saved.isSpeedShopping, false);
  assert.equal(saved.newArrival, true);
});

test('editing keeps promotions that were not sent', async (t) => {
  const { res, saved } = await update(t, {});
  assert.equal(res.statusCode, 200);
  for (const field of ['newArrival', 'oldPrice', 'isDealOfTheWeek', 'isSpeedShopping', 'isBestSelling']) {
    assert.equal(field in saved, false, field);
  }
});

test('an empty old price removes the discount', async (t) => {
  const { saved } = await update(t, { oldPrice: '', isDealOfTheWeek: 'true' });
  assert.equal(saved.oldPrice, null);
  assert.equal(saved.isDealOfTheWeek, true);
});

test('an old price that is not higher than the price is refused', async (t) => {
  const { res, saved } = await update(t, { oldPrice: '900' });
  assert.equal(res.statusCode, 400);
  assert.equal(saved, undefined);
});
