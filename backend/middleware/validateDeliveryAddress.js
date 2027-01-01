import { validateDeliveryAddress as checkAddress } from '../shared/deliveryAddress.js';

// Stops an order before any stock is reserved, and passes on the tidied address.
export const validateDeliveryAddress = (req, res, next) => {
  const { errors, address } = checkAddress(req.body.shippingAddress);
  const fields = Object.entries(errors);
  if (fields.length) {
    return res.status(422).json({
      success: false,
      message: 'Please check your delivery address.',
      errors: fields.map(([field, message]) => ({ field: `shippingAddress.${field}`, message })),
    });
  }
  req.body.shippingAddress = address;
  return next();
};
