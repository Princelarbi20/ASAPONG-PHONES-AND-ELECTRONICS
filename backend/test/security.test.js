import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

// Runs the real app.js. Only the database calls are replaced, so nothing here can
// reach a live database, Paystack, Cloudinary or a mailbox.
const uploads = fs.mkdtempSync(path.join(os.tmpdir(), 'asapong-sec-'));
const PORT = 20000 + (process.pid % 20000);
Object.assign(process.env, {
  NODE_ENV: 'test', PORT: String(PORT), TEST_UPLOAD_DIR: uploads, EMAIL_SINK: 'true',
  TEST_MONGO_URI: 'mongodb://127.0.0.1:1/asapong_test', MONGO_URI: 'mongodb://127.0.0.1:1/other',
  TEST_ACCESS_TOKEN_SECRET: 'a'.repeat(40), TEST_REFRESH_TOKEN_SECRET: 'b'.repeat(40),
  ACCESS_TOKEN_SECRET: 'a'.repeat(40), REFRESH_TOKEN_SECRET: 'b'.repeat(40),
  ACCESS_TOKEN_EXPIRE: '15m', REFRESH_TOKEN_EXPIRE: '7d',
  PAYSTACK_SECRET_KEY: 'sk_test_securitycheck', PAYSTACK_BASE_URL: 'https://api.paystack.co',
  FRONTEND_ORIGIN: 'https://shop.example', REDIS_URL: '',
  CLOUDINARY_NAME: '', CLOUDINARY_API_KEY: '', CLOUDINARY_API_SECRET: '',
});
const base = `http://127.0.0.1:${PORT}`;
const ids = { USER: '1'.repeat(24), ADMIN: '2'.repeat(24), DEALER: '3'.repeat(24), OTHER: '4'.repeat(24) };
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('<script>alert(1)</script>')]);
const PDF = Buffer.from('%PDF-1.7 <script>alert(1)</script>');
let models; let routers;

before(async () => {
  mongoose.connect = async () => mongoose;
  mongoose.set('autoIndex', false); mongoose.set('autoCreate', false); mongoose.set('bufferCommands', false);
  mongoose.Model.createIndexes = async () => undefined;
  const [{ Register }, { ShopRequest }, { Product }, { Orders }, { PaymentAttempt }] = await Promise.all([
    import('../modules/userRegister.js'), import('../modules/shopRequestSchema.js'), import('../modules/productSchema.js'),
    import('../modules/orderSchema.js'), import('../modules/paymentAttemptSchema.js')]);
  models = { Register, ShopRequest, Product, Orders, PaymentAttempt };
  const account = (role) => ({ _id: ids[role], email: `${role}@x.co`, role, tokenVersion: 0, isVerified: true, isSuspended: false, status: 'APPROVED' });
  Register.findById = async (id) => ({ [ids.USER]: account('USER'), [ids.ADMIN]: account('ADMIN') })[String(id)] || null;
  ShopRequest.findById = async (id) => (String(id) === ids.DEALER ? account('DEALER') : null);
  await import('../app.js');
  routers = Object.fromEntries(await Promise.all([['admin', 'adminRouter'], ['user', 'userRouter'], ['auth', 'authRouter'], ['payment', 'paymentRouter']]
    .map(async ([file, name]) => [file, (await import(`../route/${file}Router.js`))[name]])));
  for (let i = 0; i < 100; i += 1) {
    try { await fetch(`${base}/nope`); return; } catch { await new Promise((r) => setTimeout(r, 50)); }
  }
  throw new Error('app did not start');
});
after(() => { fs.rmSync(uploads, { recursive: true, force: true }); setImmediate(() => process.exit(process.exitCode || 0)); });

const token = (role, extra = {}, secret = process.env.ACCESS_TOKEN_SECRET, options = { expiresIn: '5m' }) =>
  jwt.sign({ id: ids[role], role, accountType: role === 'DEALER' ? 'DEALER' : 'USER', ver: 0, ...extra }, secret, options);
let csrf;
const call = async (method, url, { role, body, headers = {}, cookie } = {}) => {
  csrf ||= (await (await fetch(`${base}/api/v1/csrf-token`)).json()).csrfToken;
  const isForm = body instanceof FormData;
  return fetch(base + url, { method, redirect: 'manual', headers: {
    'X-CSRF-Token': csrf, Cookie: cookie ?? (role ? `accessToken=${token(role)}` : ''),
    ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}), ...headers,
  }, body: isForm ? body : body && JSON.stringify(body) });
};
const routesOf = (router) => router.stack.filter((l) => l.route).flatMap((l) => Object.keys(l.route.methods).map((m) => [m.toUpperCase(), `/api/v1${l.route.path.replace(/:\w+/g, ids.OTHER)}`]));

test('every admin route: 401 signed out, 403 for customers and dealers', async () => {
  const routes = routesOf(routers.admin);
  assert.ok(routes.length >= 20, `only ${routes.length} admin routes found`);
  for (const [method, url] of routes) {
    assert.equal((await call(method, url)).status, 401, `signed out ${method} ${url}`);
    for (const role of ['USER', 'DEALER']) assert.equal((await call(method, url, { role })).status, 403, `${role} ${method} ${url}`);
  }
});

test('every other route is either on the public list or refuses signed-out visitors', async () => {
  const open = new Set(['GET /get-All-product', 'GET /products/category/:category', 'GET /products/:id', 'POST /create-shop', 'POST /user-register', 'POST /verify-otp', 'POST /resend-otp', 'POST /user-login', 'POST /verify-admin-login', 'POST /forgot-password', 'POST /resend-reset-otp', 'POST /verify-reset-otp', 'POST /reset-password']);
  let checked = 0;
  for (const name of ['user', 'auth', 'payment']) {
    for (const layer of routers[name].stack.filter((l) => l.route)) {
      for (const method of Object.keys(layer.route.methods).map((m) => m.toUpperCase())) {
        if (open.has(`${method} ${layer.route.path}`)) continue;
        const url = `/api/v1${layer.route.path.replace(/:\w+/g, ids.OTHER)}`;
        assert.equal((await call(method, url)).status, 401, `${method} ${url}`);
        checked += 1;
      }
    }
  }
  assert.ok(checked >= 11, `only ${checked} checked`);
  assert.equal((await call('POST', '/api/v1/dellaer-add-product', { role: 'USER' })).status, 403);
});

test('forged, swapped and edited tokens are refused', async () => {
  const url = '/api/v1/admin-products';
  const none = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(JSON.stringify({ id: ids.ADMIN, role: 'ADMIN', accountType: 'USER' })).toString('base64url')}.`;
  for (const [label, value] of Object.entries({
    'alg none': none,
    'wrong secret': token('ADMIN', {}, 'x'.repeat(40)),
    'refresh secret': token('ADMIN', {}, process.env.REFRESH_TOKEN_SECRET),
    'customer claiming ADMIN': token('USER', { role: 'ADMIN' }),
    'old token version': token('ADMIN', { ver: 9 }),
  })) assert.equal((await call('GET', url, { cookie: `accessToken=${value}` })).status, 401, label);
});

test('a session ends 30 days after sign-in and keeps its start time when renewed', async () => {
  const now = Math.floor(Date.now() / 1000);
  const renew = (sst) => call('GET', '/api/v1/auth/session', { cookie: `refreshToken=${token('USER', { sst }, process.env.REFRESH_TOKEN_SECRET)}` });
  assert.equal((await renew(now - 31 * 86400)).status, 401);
  const res = await renew(now - 86400);
  const cookie = res.headers.getSetCookie().find((c) => c.startsWith('refreshToken='));
  assert.equal(jwt.decode(cookie.split(';')[0].slice(13)).sst, now - 86400);
});

test('a customer cannot pay for or check another customer\'s order', async (t) => {
  const order = { _id: ids.OTHER, user: ids.OTHER, paymentStatus: 'PENDING', status: 'PENDING', totalPrice: 5 };
  t.mock.method(models.Orders, 'findById', () => Object.assign(Promise.resolve(order), { populate: async () => order }));
  t.mock.method(models.PaymentAttempt, 'findOne', () => ({ select: async () => ({ order: ids.OTHER }) }));
  assert.equal((await call('POST', '/api/v1/payment/initialize', { role: 'USER', body: { orderId: ids.OTHER } })).status, 403);
  assert.equal((await call('GET', '/api/v1/verify-payment/ORD-12345678', { role: 'USER' })).status, 403);
});

test('verify-payment returns only the needed payment fields', async (t) => {
  const order = { _id: ids.OTHER, user: ids.USER, toObject: () => ({ paymentStatus: 'FAILED' }) };
  t.mock.method(models.Orders, 'findById', async () => order);
  t.mock.method(models.Orders, 'findOneAndUpdate', async () => order);
  t.mock.method(models.PaymentAttempt, 'findOne', () => Object.assign(Promise.resolve({ order: ids.OTHER }), { select: async () => ({ order: ids.OTHER }) }));
  t.mock.method(models.PaymentAttempt, 'findOneAndUpdate', async () => ({}));
  const realFetch = globalThis.fetch; let sentTo;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (String(url).startsWith(base)) return realFetch(url, options);
    sentTo = String(url);
    return Response.json({ status: true, data: { status: 'failed', reference: 'ORD-12345678', amount: 5, currency: 'GHS', authorization: { authorization_code: 'AUTH_x' }, customer: { email: 'p@x.co' } } });
  });
  process.env.PAYSTACK_BASE_URL = 'https://evil.example';
  t.after(() => { process.env.PAYSTACK_BASE_URL = 'https://api.paystack.co'; });
  const res = await call('GET', '/api/v1/verify-payment/ORD-12345678', { role: 'USER' });
  const text = await res.text();
  assert.equal(JSON.parse(text).data.status, 'failed');
  assert.doesNotMatch(text, /AUTH_x|p@x\.co/);
  assert.ok(sentTo.startsWith('https://api.paystack.co/'), sentTo);
});

test('security headers, CORS and CSRF', async () => {
  const res = await call('GET', '/api/v1/csrf-token', { headers: { Origin: 'https://evil.example' } });
  for (const [name, pattern] of [['content-security-policy', /default-src 'none'/], ['x-content-type-options', /nosniff/], ['x-frame-options', /DENY/], ['referrer-policy', /no-referrer/]]) assert.match(res.headers.get(name) || '', pattern, name);
  assert.equal(res.headers.get('x-powered-by'), null);
  assert.equal(res.headers.get('access-control-allow-origin'), null);
  assert.equal((await call('GET', '/health-check', { headers: { Origin: 'https://shop.example' } })).headers.get('access-control-allow-origin'), 'https://shop.example');
  assert.equal((await call('POST', '/api/v1/add-to-cart', { role: 'USER', headers: { Origin: 'https://evil.example' } })).status, 403);
  assert.equal((await call('POST', '/api/v1/add-to-cart', { role: 'USER', headers: { 'X-CSRF-Token': 'made.up.token' } })).status, 403);
});

test('database operators and unknown fields are refused', async () => {
  for (const body of [{ email: { $ne: null }, password: 'x' }, { email: 'a@b.co', password: { $gt: '' } }, { email: 'a@b.co', password: 'x', role: 'ADMIN' }]) {
    assert.equal((await call('POST', '/api/v1/user-login', { body })).status, 422);
  }
  assert.equal((await call('GET', '/api/v1/get-All-product?search[$ne]=x')).status, 422);
});

test('uploads get a server-made name whatever the visitor called the file', async (t) => {
  let saved;
  t.mock.method(models.ShopRequest, 'findOne', async () => null);
  t.mock.method(models.ShopRequest, 'create', async (v) => { saved = v; return { ...v, _id: ids.OTHER }; });
  const form = new FormData();
  Object.entries({ shopName: 'Shop', description: 'd', category: 'Phones', email: 's@x.co', number: '0241234567', password: 'GoodPassword1!' }).forEach(([k, v]) => form.set(k, v));
  form.set('files', new Blob([PDF], { type: 'application/pdf' }), 'evil.html');
  const res = await call('POST', '/api/v1/create-shop', { body: form });
  assert.equal(res.status, 201, await res.text());
  assert.match(saved.shopCertificates[0].url, /^\/uploads\/certificates\/\d+-[a-f0-9-]{36}\.pdf$/);

  let product;
  t.mock.method(models.Product, 'create', async (v) => { product = v; return v; });
  const productForm = new FormData();
  Object.entries({ name: 'P', description: 'd', price: '1', category: 'Phones', stock: '1' }).forEach(([k, v]) => productForm.set(k, v));
  productForm.set('images', new Blob([PNG], { type: 'image/png' }), 'evil.html');
  assert.equal((await call('POST', '/api/v1/products', { role: 'ADMIN', body: productForm })).status, 201);
  assert.match(product.images[0], /^\/uploads\/products\/\d+-[a-f0-9-]{36}\.png$/);

  const before = fs.readdirSync(uploads).length;
  productForm.set('images', new Blob(['<html>'], { type: 'image/png' }), 'x.png');
  assert.equal((await call('POST', '/api/v1/products', { role: 'ADMIN', body: productForm })).status, 400);
  assert.equal(fs.readdirSync(uploads).length, before, 'a fake image is not left on disk');
});

test('certificates cannot be reached through any address without an admin login', async (t) => {
  const express = (await import('express')).default;
  const { createUploadedFilesRouter } = await import('../middleware/uploadedFiles.js');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'asapong-up-'));
  for (const [file, data] of [['certificates/a.pdf', PDF], ['certificates/old.html', PDF], ['products/a.png', PNG], ['products/old.html', PNG], ['secret.txt', 'x']]) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); fs.writeFileSync(path.join(root, file), data);
  }
  const cookieParser = (await import('cookie-parser')).default;
  const app = express(); app.use(cookieParser()); app.use('/uploads', createUploadedFilesRouter(root));
  const server = app.listen(0, '127.0.0.1'); await new Promise((r) => server.once('listening', r));
  t.after(() => { server.close(); fs.rmSync(root, { recursive: true, force: true }); });
  // http.get, because fetch tidies up addresses such as /a/../b before sending them.
  const get = (url, role) => new Promise((resolve, reject) => http.get({ port: server.address().port, path: url, agent: false, headers: role ? { Cookie: `accessToken=${token(role)}` } : {} }, (r) => { r.resume(); resolve(r); }).on('error', reject));
  for (const url of ['/uploads/certificates/a.pdf', '/uploads/%63ertificates/a.pdf', '/uploads//certificates/a.pdf', '/uploads/products/../certificates/a.pdf', '/uploads/products/%2e%2e/certificates/a.pdf', '/uploads/products/..%2fcertificates/a.pdf', '/uploads/products/..%5ccertificates%5ca.pdf', '/uploads/CERTIFICATES/a.pdf', '/uploads/secret.txt', '/uploads/products/old.html']) {
    for (const role of [undefined, 'USER', 'DEALER']) assert.notEqual((await get(url, role)).statusCode, 200, `${role} ${url}`);
  }
  const pdf = await get('/uploads/certificates/a.pdf', 'ADMIN');
  assert.equal(pdf.statusCode, 200); assert.equal(pdf.headers['content-type'], 'application/pdf');
  const old = await get('/uploads/certificates/old.html', 'ADMIN');
  assert.match(old.headers['content-disposition'], /attachment/); assert.doesNotMatch(old.headers['content-type'], /html/);
  assert.equal((await get('/uploads/products/a.png')).statusCode, 200);
});

test('editing a product cannot point it at other files, and deleting removes only product images', async (t) => {
  const outside = path.join(uploads, 'keep.env'); const inside = path.join(uploads, 'mine.png');
  fs.writeFileSync(outside, 'x'); fs.writeFileSync(inside, PNG);
  let saved;
  t.mock.method(models.Product, 'findById', async () => ({ images: ['/uploads/products/mine.png'], imagePublicIds: [] }));
  t.mock.method(models.Product, 'findByIdAndUpdate', async (_i, c) => { saved = c.$set; return {}; });
  const form = new FormData();
  Object.entries({ name: 'P', description: 'd', price: '1', category: 'Phones', stock: '1', brand: 'B', existingImages: JSON.stringify(['.env', '../app.js', '/uploads/products/mine.png']) }).forEach(([k, v]) => form.set(k, v));
  assert.equal((await call('PUT', `/api/v1/products-update/${ids.OTHER}`, { role: 'ADMIN', body: form })).status, 200);
  assert.deepEqual(saved.images, ['/uploads/products/mine.png']);

  t.mock.method(models.Product, 'findById', async () => ({ images: [outside, '/uploads/products/../keep.env', '/uploads/products/mine.png'] }));
  t.mock.method(models.Product, 'findByIdAndDelete', async () => ({}));
  assert.equal((await call('DELETE', `/api/v1/products-delete/${ids.OTHER}`, { role: 'ADMIN' })).status, 200);
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(fs.existsSync(outside), true); assert.equal(fs.existsSync(inside), false);
});

test('a wrong password really reaches MongoDB as a lockout update', async (t) => {
  // Only the driver is replaced, so Mongoose itself must accept the update.
  const user = { _id: ids.USER, email: 'u@x.co', password: await bcrypt.hash('Right1!', 4) };
  t.mock.method(models.Register, 'findOne', () => ({ select: async () => user }));
  let sent;
  t.mock.method(models.Register.collection, 'findOneAndUpdate', async (_f, update) => { sent = update; return { _id: new mongoose.Types.ObjectId(ids.USER), failedLoginAttempts: 1 }; });
  const res = await call('POST', '/api/v1/user-login', { body: { email: 'u@x.co', password: 'Wrong1!' } });
  assert.equal(res.status, 401, await res.text());
  assert.ok(Array.isArray(sent) && sent[0].$set.failedLoginAttempts);
});

test('a suspended account is only revealed to someone with the password', async (t) => {
  const user = { _id: ids.USER, email: 'u@x.co', isSuspended: true, password: await bcrypt.hash('Right1!', 4) };
  t.mock.method(models.Register, 'findOne', () => ({ select: async () => user }));
  t.mock.method(models.Register, 'findOneAndUpdate', async () => ({ failedLoginAttempts: 1 }));
  assert.equal((await call('POST', '/api/v1/user-login', { body: { email: 'u@x.co', password: 'Wrong1!' } })).status, 401);
  assert.equal((await call('POST', '/api/v1/user-login', { body: { email: 'u@x.co', password: 'Right1!' } })).status, 403);
});

test('an email code stops working after five wrong guesses, even sent together', async (t) => {
  const { verifyOtpController } = await import('../controllers/authController/verifyOtpController.js');
  const user = { _id: ids.USER, email: 'u@x.co', isVerified: false, otp: await bcrypt.hash('123456', 4), otpExpires: new Date(Date.now() + 60000), otpAttempts: 0 };
  t.mock.method(models.Register, 'findOne', () => ({ select: async () => ({ ...user }) }));
  t.mock.method(models.Register, 'updateOne', async (_f, u) => {
    if (!u.$inc) return { modifiedCount: 1 };
    assert.equal(_f.otpAttempts.$not.$gte, 5);
    if (user.otpAttempts >= 5) return { modifiedCount: 0 };
    user.otpAttempts += 1; return { modifiedCount: 1 };
  });
  const attempt = async (otp) => { const res = { cookie() {}, status(c) { this.code = c; return this; }, json() { return this; } }; await verifyOtpController({ body: { email: user.email, otp } }, res); return res.code; };
  const codes = await Promise.all(Array.from({ length: 8 }, () => attempt('000000')));
  assert.deepEqual(codes.sort(), [401, 401, 401, 401, 401, 429, 429, 429]);
  assert.equal(await attempt('123456'), 429, 'even the right code is refused once the limit is reached');
});

test('code pages answer the same for unknown and verified accounts', async (t) => {
  for (const user of [null, { isVerified: true, otp: null }]) {
    t.mock.method(models.Register, 'findOne', () => ({ select: async () => user }));
    const verify = await call('POST', '/api/v1/verify-otp', { body: { email: 'q@x.co', otp: '123456' } });
    assert.equal(verify.status, 400); assert.match((await verify.json()).message, /expired/);
    assert.equal((await call('POST', '/api/v1/resend-otp', { body: { email: 'q@x.co' } })).status, 200);
  }
});

test('a dealer\'s email cannot be taken by a customer account', async (t) => {
  t.mock.method(models.ShopRequest, 'exists', async () => ({ _id: ids.DEALER }));
  assert.equal((await call('POST', '/api/v1/user-register', { body: { userName: 'Ama', email: 'd@x.co', phone: '0241234567', password: 'GoodPassword1!' } })).status, 409);
});

test('server faults do not show internal details', async (t) => {
  const boom = () => { throw new Error('mongodb://user:pw@host failed'); };
  t.mock.method(models.Product, 'find', boom); t.mock.method(models.Product, 'countDocuments', boom);
  t.mock.method(models.Register, 'find', boom); t.mock.method(models.ShopRequest, 'find', boom); t.mock.method(models.Orders, 'aggregate', boom);
  for (const [method, url, role] of [['GET', '/get-All-product'], ['POST', '/get-all-admin', 'ADMIN'], ['GET', '/get-shop-request', 'ADMIN'], ['GET', '/dashboard-stats', 'ADMIN']]) {
    const res = await call(method, `/api/v1${url}`, { role }); const text = await res.text();
    assert.equal(res.status, 500, url); assert.doesNotMatch(text, /mongodb|pw@host|stack/i, url);
  }
  assert.doesNotMatch(await (await call('GET', '/no-such-page')).text(), /node_modules|Cannot GET/);
});

test('an admin cannot suspend their own account', async () => {
  assert.equal((await call('PUT', `/api/v1/suspend-user/${ids.ADMIN}`, { role: 'ADMIN' })).status, 400);
});

test('only the super-admin can add, suspend or restore admins', async (t) => {
  t.after(() => { delete process.env.SUPER_ADMIN_EMAIL; });
  let saves = 0; let targetRole = 'ADMIN'; const realFind = models.Register.findById;
  t.mock.method(models.Register, 'findById', async (id) => (String(id) === ids.OTHER
    ? { _id: ids.OTHER, email: 'o@x.co', userName: 'O', role: targetRole, save: async () => { saves += 1; } } : realFind(id)));
  t.mock.method(models.Register, 'findOne', async () => null);
  t.mock.method(models.Register, 'create', async (v) => ({ ...v, _id: ids.OTHER }));
  const person = { userName: 'Kofi', phone: '0241234567', email: 'k@x.co', password: 'GoodPassword1!' };
  const act = async () => [
    (await call('POST', '/api/v1/add-new-admin', { role: 'ADMIN', body: { ...person, role: 'ADMIN' } })).status,
    (await call('POST', '/api/v1/add-new-admin', { role: 'ADMIN', body: person })).status,
    (await call('PUT', `/api/v1/suspend-user/${ids.OTHER}`, { role: 'ADMIN' })).status,
    (await call('PUT', `/api/v1/unsuspend-user/${ids.OTHER}`, { role: 'ADMIN' })).status,
  ];
  for (const email of [undefined, 'someone-else@x.co']) {
    if (email) process.env.SUPER_ADMIN_EMAIL = email;
    assert.deepEqual(await act(), [403, 403, 403, 403], String(email));
  }
  assert.equal(saves, 0);
  targetRole = 'USER';
  assert.equal((await call('PUT', `/api/v1/suspend-user/${ids.OTHER}`, { role: 'ADMIN' })).status, 200, 'ordinary admins still manage customers');
  assert.equal((await call('POST', '/api/v1/add-new-admin', { role: 'ADMIN', body: { ...person, role: 'USER' } })).status, 201);
  targetRole = 'ADMIN'; process.env.SUPER_ADMIN_EMAIL = ' Admin@X.co ';
  assert.deepEqual(await act(), [201, 201, 200, 200]);
  process.env.SUPER_ADMIN_EMAIL = 'USER@x.co';
  assert.equal((await call('POST', '/api/v1/add-new-admin', { role: 'USER', body: person })).status, 403, 'a customer with that email gains nothing');
});

test('an admin also needs the emailed code, once, with few guesses', async (t) => {
  const { default: crypto } = await import('node:crypto'); const { syncBuiltinESMExports } = await import('node:module');
  const realInt = crypto.randomInt; crypto.randomInt = () => 482913; syncBuiltinESMExports();
  process.env.ADMIN_LOGIN_CODE = 'on';
  t.after(() => { crypto.randomInt = realInt; syncBuiltinESMExports(); delete process.env.ADMIN_LOGIN_CODE; });
  const user = { _id: ids.ADMIN, email: 'admin@x.co', userName: 'A', role: 'ADMIN', isVerified: true, password: await bcrypt.hash('Right1!', 4), failedLoginAttempts: 0 };
  const query = (value) => ({ select: async () => value && structuredClone(value) });
  t.mock.method(models.Register, 'findOne', (f) => query(f.email ? user : (f['adminLogin.challengeHash'] === user.adminLogin?.challengeHash && user.adminLogin ? user : null)));
  t.mock.method(models.Register, 'findOneAndUpdate', async () => { user.failedLoginAttempts += 1; return { ...user }; });
  t.mock.method(models.Register, 'updateOne', async (f, u) => {
    if (u.$set?.adminLogin) { user.adminLogin = u.$set.adminLogin; return { modifiedCount: 1 }; }
    if (u.$set) { Object.assign(user, u.$set); return { modifiedCount: 1, matchedCount: 1 }; }
    if (f['adminLogin.challengeHash'] !== user.adminLogin?.challengeHash) return { modifiedCount: 0 };
    if (u.$inc) { if (user.adminLogin.attempts >= f['adminLogin.attempts'].$lt) return { modifiedCount: 0 }; user.adminLogin.attempts += 1; }
    if (u.$unset) delete user.adminLogin;
    return { modifiedCount: 1 };
  });
  const cookies = (res) => res.headers.getSetCookie().filter((c) => /^(access|refresh)Token=ey/.test(c)).length;
  const signIn = async () => { const res = await call('POST', '/api/v1/user-login', { body: { email: 'admin@x.co', password: 'Right1!' } }); assert.equal(res.status, 200); assert.equal(cookies(res), 0, 'the password alone gives no session'); const body = await res.json(); assert.equal(body.requiresCode, true); assert.equal(JSON.stringify(body).includes('482913'), false); return body.challenge; };
  const enter = (challenge, code) => call('POST', '/api/v1/verify-admin-login', { body: { challenge, code } });

  let challenge = await signIn();
  assert.equal((await enter('x'.repeat(43), '482913')).status, 400, 'another browser cannot use the code');
  assert.equal((await enter(challenge, '000000')).status, 400);
  assert.equal(user.failedLoginAttempts, 1, 'a wrong code counts towards the lock');
  const good = await enter(challenge, '482913');
  assert.equal(good.status, 200); assert.equal(cookies(good), 2); assert.equal(user.failedLoginAttempts, 0);
  assert.equal((await enter(challenge, '482913')).status, 400, 'a code works once');

  challenge = await signIn();
  await Promise.all(Array.from({ length: 5 }, () => enter(challenge, '000000')));
  const late = await enter(challenge, '482913'); assert.equal(late.status, 400); assert.equal((await late.json()).restartLogin, true);

  challenge = await signIn(); user.adminLogin.expiresAt = new Date(Date.now() - 1);
  assert.equal((await enter(challenge, '482913')).status, 400, 'expired');
  challenge = await signIn(); user.lockUntil = new Date(Date.now() + 60000);
  assert.equal((await enter(challenge, '482913')).status, 400, 'locked');
});

test('the admin code is on for the live site and can be switched off', async (t) => {
  const { adminLoginCodeRequired } = await import('../utils/adminLoginCode.js');
  t.after(() => { process.env.NODE_ENV = 'test'; delete process.env.ADMIN_LOGIN_CODE; });
  assert.equal(adminLoginCodeRequired(), false);
  process.env.NODE_ENV = 'production'; assert.equal(adminLoginCodeRequired(), true);
  process.env.ADMIN_LOGIN_CODE = 'off'; assert.equal(adminLoginCodeRequired(), false);
});

test('orders are limited per account', async (t) => {
  t.mock.method(mongoose, 'startSession', async () => ({ withTransaction: async () => { throw Object.assign(new Error('Your cart is empty.'), { statusCode: 400 }); }, endSession: async () => {} }));
  const body = { shippingAddress: { address: '12 Ring Road', city: 'Accra', state: 'Greater Accra', country: 'Ghana', postalCode: 'GA-184-9063' } };
  const codes = [];
  for (let i = 0; i < 11; i += 1) codes.push((await call('POST', '/api/v1/create-order', { role: 'USER', body })).status);
  assert.deepEqual(codes, [...Array(10).fill(400), 429]);
  assert.equal((await call('POST', '/api/v1/create-order', { role: 'ADMIN', body })).status, 400, 'another account is not affected');
});

test('login is limited per address', async (t) => {
  t.mock.method(models.Register, 'findOne', () => ({ select: async () => null }));
  t.mock.method(models.ShopRequest, 'findOne', () => ({ select: async () => null }));
  let last; for (let i = 0; i < 11; i += 1) last = (await call('POST', '/api/v1/user-login', { body: { email: 'z@x.co', password: 'x' } })).status;
  assert.equal(last, 429);
});

test('production refuses weak or shared secrets and bad proxy settings', async (t) => {
  const { assertProductionSecrets, getTrustedProxyHops } = await import('../config/environmentSafety.js');
  const saved = { ...process.env }; t.after(() => { for (const k of ['NODE_ENV', 'ACCESS_TOKEN_SECRET', 'TRUST_PROXY_HOPS']) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; } });
  process.env.NODE_ENV = 'production'; assertProductionSecrets();
  process.env.ACCESS_TOKEN_SECRET = 'short'; assert.throws(assertProductionSecrets, /32 characters/);
  process.env.ACCESS_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET; assert.throws(assertProductionSecrets, /different/);
  process.env.TRUST_PROXY_HOPS = 'true'; assert.throws(getTrustedProxyHops);
});
