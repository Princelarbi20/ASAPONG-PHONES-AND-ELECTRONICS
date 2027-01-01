// The website and the server both use this rule, so the total a customer sees
// is the total they pay. Keep shared/ and backend/shared/ identical.
export const SHIPPING_FEE = 15;
export const FREE_SHIPPING_OVER = 500;

// Amounts are in whole Ghana cedis. An order of exactly 500 still pays the fee.
export const getShippingFee = (subtotal) =>
  subtotal > 0 && subtotal <= FREE_SHIPPING_OVER ? SHIPPING_FEE : 0;
