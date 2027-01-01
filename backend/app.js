import './config/loadEnvironment.js';
import connectDB from './config/db.js';
import express from 'express';
import { jsonCompression } from './middleware/jsonCompression.js';
import errorHandler from './middleware/errorHandler.js';
import cors from "cors";
import cookieParser from 'cookie-parser';
import { performance } from 'node:perf_hooks';
import { userRouter } from './route/userRouter.js';
import { adminRouter } from './route/adminRouter.js';
import { dealerRouter } from './route/dealerRouter.js';
import { paymentRouter } from './route/paymentRouter.js';
import { authRouter } from './route/authRouter.js';
import { securityHeaders } from './middleware/securityHeaders.js';
import { createUploadedFilesRouter } from './middleware/uploadedFiles.js';
import { generalLimiter } from './middleware/loginLimitation.js';
import { heathRouter } from './route/heathRouter.js';
import { csrfProtection, issueCsrfToken } from './middleware/csrfProtection.js';

// Paystack webhook (needs the raw body, so it is registered before express.json())
import { paystackWebhookController } from './controllers/Payment-controllers/paymentWebhookController.js';
import { validateRequest } from './middleware/requestValidation.js';
import { assertProductionSecrets, assertTestEnvironment, getTrustedProxyHops } from './config/environmentSafety.js';
import { randomUUID } from 'node:crypto';
import { startEmailOutboxWorker } from './utils/emailOutbox.js';
import { startOrderNotificationWorker } from './utils/orderNotificationOutbox.js';
import { startOrderExpiryWorker } from './utils/orderExpiryWorker.js';
import { startPaystackRefundWorker } from './utils/paystackRefunds.js';
import { PaystackRefund } from './modules/paystackRefundSchema.js';
import { OrderNotificationOutbox } from './modules/orderNotificationOutbox.js';
import { getTrustedOrigins } from './config/trustedOrigins.js';
import { AuthAuditLog } from './modules/authAuditLog.js';
import { once } from 'node:events';
const app = express();
app.disable('x-powered-by');
app.use(securityHeaders);
app.use(jsonCompression);

// req.ip is used by the rate limits and the login audit trail. Set TRUST_PROXY_HOPS
// if more than one proxy stands between visitors and this server.
app.set('trust proxy', getTrustedProxyHops());
assertTestEnvironment();
assertProductionSecrets();


for (const variable of [
  ...(process.env.NODE_ENV === 'test' ? ['TEST_MONGO_URI'] : ['MONGO_URI']),
  'ACCESS_TOKEN_SECRET',
  'ACCESS_TOKEN_EXPIRE',
  'REFRESH_TOKEN_SECRET',
  'REFRESH_TOKEN_EXPIRE',
  'PAYSTACK_SECRET_KEY',
  'PAYSTACK_BASE_URL',
  'FRONTEND_ORIGIN'
]) {
  if (!process.env[variable]) throw new Error(`${variable} must be configured before the server starts.`);
}

// CORS (fixed: removed the leading space in the fallback origin)
// CORS (fixed: removed the leading space in the fallback origin)

// CORS configuration
// Use validated frontend origins instead of passing raw environment values.
const trustedOrigins = getTrustedOrigins();

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header (e.g. server-to-server).
      if (!origin) {
        return callback(null, true);
      }

      // Allow only explicitly trusted frontend domains.
      if (trustedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // Do not allow untrusted origins.
      return callback(null, false);
    },

    credentials: true,

    methods: [
      'GET',
      'HEAD',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'OPTIONS',
    ],

    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-CSRF-Token',
    ],

    exposedHeaders: [
      'X-Request-ID',
    ],

    optionsSuccessStatus: 204,
  })
);



app.post('/api/v1/payments/webhook',express.raw({ type: 'application/json' }),validateRequest({ query: {} }),paystackWebhookController);

// Middlewares
app.use('/api/v1', generalLimiter);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  req.id = randomUUID();
  req.requestStartedAt = performance.now();
  res.setHeader('X-Request-ID', req.id);
  res.on('finish', () => {
    if (/\/(?:user-register|verify-otp|resend-otp|forgot-password|verify-reset-otp|resend-reset-otp|reset-password)$/.test(req.path)) {
      console.info('[performance] auth_request', JSON.stringify({
        requestId: req.id,
        route: req.path,
        status: res.statusCode,
        durationMs: Number((performance.now() - req.requestStartedAt).toFixed(1)),
      }));
    }
  });
  next();
});
app.use('/api/v1', csrfProtection);
app.get('/api/v1/csrf-token', validateRequest({ query: {}, body: {} }), (req, res) => {
  res.json({ csrfToken: issueCsrfToken(req, res) });
});
app.use('/api/v1', adminRouter);
app.use('/api/v1/dealer', dealerRouter);
app.use('/api/v1', userRouter);
app.use('/api/v1', authRouter);
app.use('/api/v1', paymentRouter);
app.use('/health-check', heathRouter);
app.use('/uploads', createUploadedFilesRouter());

// API Endpoints


app.use((req, res) => res.status(404).json({ success: false, message: 'Not found.' }));
app.use(errorHandler);
const fallbackPort = process.env.NODE_ENV === 'production' ? 10000 : 5000;
const PORT = Number(process.env.PORT || fallbackPort);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

const startServer = async () => {
  const startedAt = performance.now();
  let startupPhase = 'database';
  try {
    await connectDB();
    startupPhase = 'indexes';
    // The unique paymentAttempt index is the final database guard against
    // multiple refund records being created by simultaneous workers.
    await PaystackRefund.createIndexes();
    await OrderNotificationOutbox.createIndexes();
    await AuthAuditLog.createIndexes();
    startupPhase = 'workers';
    startEmailOutboxWorker();
    startOrderNotificationWorker();
    startOrderExpiryWorker();
    startPaystackRefundWorker();
    startupPhase = 'http_bind';
    const server = app.listen(PORT, '0.0.0.0');
    await once(server, 'listening');
    const address = server.address();
    console.log(`Server is running on port ${address.port}`);
    console.info('[performance] app_ready', JSON.stringify({
      port: address.port,
      host: '0.0.0.0',
      startupMs: Number((performance.now() - startedAt).toFixed(1)),
    }));
  } catch (error) {
    console.error('[startup] startup_failed', JSON.stringify({
      phase: startupPhase,
      name: error.name,
      code: error.code || null,
      startupMs: Number((performance.now() - startedAt).toFixed(1)),
    }));
    process.exit(1);
  }
};

startServer();
