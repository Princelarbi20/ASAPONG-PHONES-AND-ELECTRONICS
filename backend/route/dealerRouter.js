import express from 'express';
import { verifyToken } from '../middleware/verifyToken.js';
import { refreshToken } from '../middleware/refreshToken.js';
import isDellaer from '../middleware/isDellaer.js';
import { passwordChangeLimiter, uploadLimiter } from '../middleware/loginLimitation.js';
import { upload } from '../middleware/upload.js';
import { validateImages } from '../middleware/validateUploadedFiles.js';
import { validatePaginationQuery, validateRequest, validateNoInputRequest, validators as v } from '../middleware/requestValidation.js';
import { passwordCharacterLength } from '../shared/passwordPolicy.js';
import { Orders } from '../modules/orderSchema.js';
import { addProductDealerController } from '../controllers/dellarController/dellaerAddProduct.js';
import { getDealerDashboardController } from '../controllers/dellarController/getDealerDashboardController.js';
import { getDealerProductsController } from '../controllers/dellarController/getDealerProductsController.js';
import { updateDealerProductController } from '../controllers/dellarController/updateDealerProductController.js';
import { updateDealerStockController } from '../controllers/dellarController/updateDealerStockController.js';
import { deleteDealerProductController } from '../controllers/dellarController/deleteDealerProductController.js';
import { getDealerOrdersController } from '../controllers/dellarController/getDealerOrdersController.js';
import { getDealerProfileController } from '../controllers/dellarController/getDealerProfileController.js';
import { updateDealerProfileController } from '../controllers/dellarController/updateDealerProfileController.js';
import { changeDealerPasswordController } from '../controllers/dellarController/changeDealerPasswordController.js';

// Mounted at /api/v1/dealer. Every route needs an approved, signed-in dealer.
export const dealerRouter = express.Router();
dealerRouter.use(verifyToken, refreshToken, isDellaer);

const text = (max) => (value) => typeof value === 'string' && value.length <= max;
const oneOf = (values) => (value) => values.includes(value);
const paging = { page: text(8), limit: text(3) }; // ranges are checked by validatePaginationQuery
const ownProduct = { 'id*': v.objectId };
const productBody = {
  'name*': v.shortText, 'description*': v.longText, 'price*': v.price, 'category*': v.shortText,
  'stock*': v.stock, 'brand*': v.shortText, specifications: v.specifications,
};
const imageList = (value) => {
  if (!text(10000)(value)) return false;
  try {
    const images = JSON.parse(value);
    return Array.isArray(images) && images.length <= 16 && images.every(text(2048));
  } catch {
    return false;
  }
};

dealerRouter.get('/dashboard-stats', validateRequest({ query: { days: oneOf(['7', '30', '90']) }, body: {} }), getDealerDashboardController);

dealerRouter.get('/products', validatePaginationQuery, validateRequest({
  query: { ...paging, search: text(100), category: text(100), status: oneOf(['PENDING', 'APPROVED', 'REJECTED']) }, body: {},
}), getDealerProductsController);
dealerRouter.post('/products', uploadLimiter, upload.array('images', 16), validateImages, validateRequest({ body: productBody, query: {} }), addProductDealerController);
dealerRouter.put('/products/:id', uploadLimiter, upload.array('images', 16), validateImages, validateRequest({ params: ownProduct, body: { ...productBody, existingImages: imageList }, query: {} }), updateDealerProductController);
dealerRouter.patch('/products/:id/stock', validateRequest({ params: ownProduct, body: { 'stock*': v.stock }, query: {} }), updateDealerStockController);
dealerRouter.delete('/products/:id', validateRequest({ params: ownProduct, body: {}, query: {} }), deleteDealerProductController);

dealerRouter.get('/orders', validatePaginationQuery, validateRequest({
  query: {
    ...paging, search: text(100),
    status: oneOf(Orders.schema.path('status').enumValues),
    paymentStatus: oneOf(Orders.schema.path('paymentStatus').enumValues),
  },
  body: {},
}), getDealerOrdersController);

dealerRouter.get('/profile', validateNoInputRequest, getDealerProfileController);
dealerRouter.put('/profile', validateRequest({ body: { 'description*': v.longText, 'category*': (value) => v.shortText(value) && value.length <= 100, 'number*': v.phone }, query: {} }), updateDealerProfileController);
dealerRouter.put('/change-password', passwordChangeLimiter, validateRequest({
  body: { 'currentPassword*': (value) => typeof value === 'string' && passwordCharacterLength(value) <= 128, 'newPassword*': v.password }, query: {},
}), changeDealerPasswordController);
