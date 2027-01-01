import { isProductionDeployment } from '../config/deploymentEnvironment.js';

// The API only ever returns JSON and uploaded files, so browsers are told not to
// run, frame, or guess the type of anything that comes from it.
const headers = {
  'Content-Security-Policy': "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'X-Permitted-Cross-Domain-Policies': 'none',
  // The storefront is on another domain and shows product images from here.
  'Cross-Origin-Resource-Policy': 'cross-origin',
};

export const securityHeaders = (req, res, next) => {
  res.set(headers);
  if (isProductionDeployment()) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
};
