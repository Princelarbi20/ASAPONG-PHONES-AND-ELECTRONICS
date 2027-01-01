# ASAPONG Phones and Electronics

An online shop for phones, laptops, televisions, fridges and other electronics in Ghana. Customers browse and order, dealers apply to sell, and admins run the shop from a dashboard.

**Live site:** https://asapong-phones-and-electronics.vercel.app

## Features

**Customers**
- Browse by category, search, filter by price and sort
- Cart and checkout with Paystack or cash on delivery
- Order history, payment retry and email updates
- Email verification and password reset by code

**Dealers**
- Apply with business certificates (PDF)
- Submit products for an admin to approve

**Admins**
- Sales dashboard, orders, refunds and payment records
- Add, edit, approve and promote products
- Approve shops and manage customers
- Sign in with a password and an emailed code
- One super-admin controls who the other admins are

## Built with

| Part | Technology |
|---|---|
| Website | React 19, Vite 8, Redux Toolkit, React Router 7, Tailwind CSS 4 |
| API | Node.js 22, Express 5, Mongoose 9 |
| Data | MongoDB, and Redis for caching (optional) |
| Services | Paystack (payments), Cloudinary (images), Gmail (email) |
| Hosting | Vercel (website), Render (API) |

## Project layout

```
backend/       API server
  config/        settings, database, Redis
  controllers/   what each address does
  docs/          email and order rules in detail
  middleware/    login checks, limits, uploads, validation
  modules/       database models
  route/         API addresses
  scripts/       one-off maintenance scripts
  utils/         payments, email, background workers
frontEnd/      React website
  src/component/ shared parts
  src/pages/     customer, login and admin pages
  src/lib/       API calls and helpers
shared/        password rules for the website
postman/       Postman collection
```

`shared/` and `backend/shared/` hold the same password, delivery address and shipping fee rules. Change both copies together.

## Run it on your computer

You need:
- Node.js 22 or newer
- A MongoDB database that supports transactions, such as MongoDB Atlas. A plain single-server MongoDB cannot place orders.
- A Paystack test secret key

**1. Get the code**

```bash
git clone https://github.com/Princelarbi20/ASAPONG-PHONES-AND-ELECTRONICS.git
cd ASAPONG-PHONES-AND-ELECTRONICS
```

**2. Start the API**

Create `backend/.env`:

```env
NODE_ENV=development
PORT=5000
FRONTEND_ORIGIN=http://localhost:5173

MONGO_URI=your-mongodb-address

ACCESS_TOKEN_SECRET=long-random-text
ACCESS_TOKEN_EXPIRE=15m
REFRESH_TOKEN_SECRET=different-long-random-text
REFRESH_TOKEN_EXPIRE=7d

PAYSTACK_SECRET_KEY=sk_test_your-key
PAYSTACK_BASE_URL=https://api.paystack.co

EMAIL_USER=your-address@gmail.com
EMAIL_PASS=your-google-app-password
```

Make each secret with:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Then:

```bash
cd backend
npm install
npm run dev
```

**3. Start the website**

Create `frontEnd/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

In a second terminal:

```bash
cd frontEnd
npm install
npm run dev
```

Open http://localhost:5173.

**4. Create the first admin**

1. Register on the website and verify your email.
2. In MongoDB, open the `users` collection and change your account's `role` to `ADMIN`.
3. Set `SUPER_ADMIN_EMAIL` in `backend/.env` to that account's email and restart the API.
4. Sign in again. You can now add other admins from the dashboard.

## Settings

Never commit `.env` files or put secrets in the website's settings. Everything that starts with `VITE_` can be seen by visitors.

### API: required

| Name | Purpose |
|---|---|
| `MONGO_URI` | MongoDB address |
| `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` | Sign login tokens. In production they must be different and at least 32 characters. |
| `ACCESS_TOKEN_EXPIRE`, `REFRESH_TOKEN_EXPIRE` | Token lifetimes, such as `15m` and `7d` |
| `PAYSTACK_SECRET_KEY` | Starts with `sk_test_` or `sk_live_` |
| `PAYSTACK_BASE_URL` | `https://api.paystack.co` |
| `FRONTEND_ORIGIN` | Website address. Separate several with commas. Must be HTTPS in production. |

### API: optional

| Name | Purpose |
|---|---|
| `NODE_ENV`, `PORT` | Use `production` on the live server. The port is 5000, or 10000 in production, unless set. |
| `SUPER_ADMIN_EMAIL` | The admin who can add, suspend and restore other admins. Nobody can until this is set. |
| `ADMIN_LOGIN_CODE` | `on` or `off`. Without it, the emailed admin code is on in production only. |
| `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM` | Gmail address, Google App Password and sender. Needed for registration, resets and admin codes. |
| `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image storage. Without all three, uploads are saved on the server's disk. |
| `CLOUDINARY_LOG` | Address of the logo shown in emails |
| `REDIS_URL` | Turns on caching |
| `CLIENT_URL` | Where Paystack sends customers back. Set it if `FRONTEND_ORIGIN` lists more than one address. |
| `CSRF_SECRET`, `EMAIL_OUTBOX_ENCRYPTION_SECRET` | Separate secrets. The refresh token secret is used if they are missing. |
| `TRUST_PROXY_HOPS` | Number of proxies in front of the API, 1 by default. Request limits depend on it. |
| `OTP_EXPIRE_TIME` | Life of email verification codes in milliseconds, 15 minutes by default |
| `REVERSE_GEOCODE_URL` | Turns a customer's location into a street and city at checkout, for example `https://nominatim.openstreetmap.org/reverse`. Without it, only the GPS coordinates are filled in. |
| `REVERSE_GEOCODE_USER_AGENT` | Name sent with those lookups. The public OpenStreetMap server asks for one that identifies your shop. |
| `UNPAID_ORDER_EXPIRY_MINUTES` | How long an unpaid online order holds stock, 30 by default |

### Website

| Name | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Address of the API. Required. |
| `API_PROXY_TARGET` | Only when `VITE_API_BASE_URL` is `/api`: where to forward API requests |

## Commands

| Folder | Command | What it does |
|---|---|---|
| `backend` | `npm run dev` | Start the API and restart on changes |
| `backend` | `npm start` | Start the API |
| `backend` | `npm test` | Run the tests. They use fake data and need no database. |
| `frontEnd` | `npm run dev` | Start the website |
| `frontEnd` | `npm run build` | Build for production into `dist/` |
| `frontEnd` | `npm run lint` | Check the code |

## API overview

Every address below starts with `/api/v1`.

| Area | Addresses | Who |
|---|---|---|
| Products | `GET /get-All-product`, `/products/category/:category`, `/products/:id` | Everyone |
| Accounts | `POST /user-register`, `/verify-otp`, `/resend-otp`, `/user-login`, `/verify-admin-login`, `/forgot-password`, `/verify-reset-otp`, `/resend-reset-otp`, `/reset-password` | Everyone |
| Shop application | `POST /create-shop` | Everyone |
| Session | `GET /auth/session`, `POST /user-log-out`, `PUT /user-reset-password` | Signed in |
| Cart | `GET /cart`, `POST /add-to-cart`, `PUT /update/:productId`, `DELETE /remove/:productId` | Signed in |
| Orders | `POST /create-order`, `GET /my-orders` | Signed in |
| Payments | `POST /payment/initialize`, `GET /verify-payment/:reference` | Order owner |
| Dealer products | `POST /dellaer-add-product` | Approved dealers |
| Administration | See `backend/route/adminRouter.js` | Admins |
| Paystack webhook | `POST /payments/webhook` | Paystack only |

Requests that change anything need an `X-CSRF-Token` header. Get the token from `GET /csrf-token`. Login uses httpOnly cookies.

`GET /health-check` (without `/api/v1`) reports whether the API is ready.

## Deploying

1. **API on Render.** Use `backend/Dockerfile` with the repository root as the build context. `render.yaml` has a starting setup. Add the settings above.
2. **Website on Vercel.** Set the root directory to `frontEnd` and allow files outside it, because the build uses `shared/`. Set `VITE_API_BASE_URL` to the Render address.
3. **Paystack.** Set the webhook address to `https://your-api-address/api/v1/payments/webhook`.
4. When both change, deploy the API first.

`docker-compose.yml` runs both parts together on port 8080 in production mode. Production mode needs an HTTPS `FRONTEND_ORIGIN`, so put an HTTPS proxy in front of it. For everyday work, use the steps in "Run it on your computer".

## Common problems

| Problem | Likely cause |
|---|---|
| The API stops at startup | A required setting is missing. In production, also check the length of the secrets and that `FRONTEND_ORIGIN` uses HTTPS. |
| Login gives a server error | A token lifetime is not written like `15m` or `7d` |
| "Request origin is not allowed" | `FRONTEND_ORIGIN` does not match the website address |
| No emails arrive | `EMAIL_PASS` is missing or is not a Google App Password |
| An admin cannot get a sign-in code | Fix the email settings. To get in meanwhile, set `ADMIN_LOGIN_CODE=off`, and remove it afterwards. |
| A new product is not in the shop | It is still waiting for approval |

## More documentation

- [Email setup](backend/docs/email-delivery.md)
- [Order expiry and refunds](backend/docs/order-lifecycle.md)
