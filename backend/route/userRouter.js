import express from "express"
import { performance } from 'node:perf_hooks';
export const userRouter = express.Router()
import { verifyToken } from "../middleware/verifyToken.js";
import { refreshToken } from "../middleware/refreshToken.js";
import { cartLimiter, locationLimiter, orderLimiter, shopRequestLimiter, uploadLimiter } from "../middleware/loginLimitation.js";
import isDellaer from "../middleware/isDellaer.js";

// User & Cart Controllers
import { addToCartController } from "../controllers/userController/addToCartController.js";
import { getCartController } from "../controllers/userController/catController.js";
import { updateCartQuantityController } from "../controllers/userController/updateCartQuantityController.js";
import { removeCartItemController } from "../controllers/userController/removeFromCartController.js";
import { createOrderController } from "../controllers/userController/createOrderController.js";
import { reverseGeocodeController } from "../controllers/userController/reverseGeocodeController.js";
import { getUserOrdersController } from "../controllers/userController/getUserOrdersController.js";
import { addProductDealerController } from "../controllers/dellarController/dellaerAddProduct.js";
import { createShopRequest } from "../controllers/dellarController/createShopeController.js";
import { getAllProducts } from "../controllers/adminControllers/getAllProductsController.js";
import { CATEGORY_SORTS, getCategoryProductsController, SHOWROOM_FIELDS } from "../controllers/userController/getCategoryProductsController.js";
import { getProductController } from "../controllers/userController/getProductController.js";
import { certificate } from "../middleware/certificatStorage.js";
import { upload } from "../middleware/upload.js";
import { validatePdfs } from "../middleware/validateUploadedFiles.js";
import { validateImages } from "../middleware/validateUploadedFiles.js";
import { validatePaginationQuery, validateRequest, validators as v } from "../middleware/requestValidation.js";
import { validateDeliveryAddress } from "../middleware/validateDeliveryAddress.js";
import { cacheJsonResponse, CACHE_NAMESPACES } from "../utils/responseCache.js";

export const paginationQueryFields = {
  page: (value) => typeof value === 'string' && /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 10_000_000,
  limit: (value) => typeof value === 'string' && /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 100,
};

export const productListQueryFields = {
  ...paginationQueryFields,
  summary: (value) => value === 'true' || value === 'false',
  newArrival: (value) => value === 'true',
};

const logProductListPerformance = (req, res, next) => {
  const startedAt = performance.now();
  let logged = false;
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode === 422 && Array.isArray(body?.errors)) {
      req.productValidationFields = body.errors
        .map((error) => error?.field)
        .filter((field) => typeof field === 'string');
    }
    return originalJson(body);
  };
  const logResponseTime = () => {
    if (logged) return;
    logged = true;
    console.info('[performance] products_http', JSON.stringify({
      totalMs: Number((performance.now() - startedAt).toFixed(1)),
      dbMs: req.productListDbMs ?? null,
      resultCount: req.productListResultCount ?? null,
      paginated: req.productListPaginated ?? null,
      statusCode: res.statusCode,
      ...(req.productValidationFields ? { validationFields: req.productValidationFields } : {}),
    }));
  };
  res.once('finish', logResponseTime);
  res.once('close', logResponseTime);
  next();
};

userRouter.get("/cart", verifyToken, refreshToken, validateRequest({ query: {}, body: {} }), getCartController);
userRouter.post("/add-to-cart", verifyToken, refreshToken, cartLimiter, validateRequest({ body: { "productId*": v.objectId, quantity: v.quantity }, query: {} }), addToCartController);
userRouter.put("/update/:productId",verifyToken,refreshToken,cartLimiter,validateRequest({ params: { "productId*": v.objectId }, body: { "quantity*": v.cartQuantity }, query: {} }),updateCartQuantityController);
userRouter.delete("/remove/:productId",verifyToken,refreshToken,validateRequest({ params: { "productId*": v.objectId }, query: {}, body: {} }),removeCartItemController);
userRouter.post("/create-order", verifyToken, refreshToken, orderLimiter, validateRequest({ body: { "shippingAddress*": v.address, paymentMethod: v.paymentMethod }, query: {} }), validateDeliveryAddress, createOrderController);
const coordinate = (max) => (value) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= max;
// POST keeps the customer's location out of URLs and access logs.
userRouter.post("/reverse-geocode", verifyToken, refreshToken, locationLimiter, validateRequest({ body: { "latitude*": coordinate(90), "longitude*": coordinate(180) }, query: {} }), reverseGeocodeController);
userRouter.get("/my-orders", verifyToken, refreshToken, validatePaginationQuery, validateRequest({ query: { ...paginationQueryFields, paymentStatus: (value) => typeof value === 'string' && ['PENDING', 'PAID', 'FAILED', 'ABANDONED', 'REVERSED'].includes(value.toUpperCase()) }, body: {} }), cacheJsonResponse({ namespace: CACHE_NAMESPACES.userOrders, privateScope: 'user' }), getUserOrdersController);
userRouter.get("/get-All-product", logProductListPerformance, validatePaginationQuery, validateRequest({ query: { ...productListQueryFields, category: (value) => typeof value === 'string' && value.length <= 100, search: (value) => typeof value === 'string' && value.length <= 100, brandSort: (value) => ['none', 'asc', 'desc'].includes(value) }, body: {} }), cacheJsonResponse({ namespace: CACHE_NAMESPACES.products }), getAllProducts)
// Typed searches and custom prices have endless variations, so caching them would
// only fill Redis. Every other category page is cached.
const cacheProducts = cacheJsonResponse({ namespace: CACHE_NAMESPACES.products });
const cacheCategoryPage = (req, res, next) => {
  const { search, minPrice, maxPrice } = req.query;
  return search || minPrice || maxPrice ? next() : cacheProducts(req, res, next);
};
userRouter.get("/products/category/:category", validatePaginationQuery, validateRequest({
  params: { "category*": (value) => typeof value === 'string' && value.length <= 100 },
  query: {
    ...paginationQueryFields,
    search: (value) => typeof value === 'string' && value.length <= 100,
    sort: (value) => typeof value === 'string' && Object.hasOwn(CATEGORY_SORTS, value),
    showroom: (value) => typeof value === 'string' && Object.hasOwn(SHOWROOM_FIELDS, value),
    minPrice: v.price,
    maxPrice: v.price,
    discounted: (value) => value === 'true',
  },
  body: {},
}), cacheCategoryPage, getCategoryProductsController);
userRouter.get("/products/:id", validateRequest({ params: { "id*": v.objectId }, query: {}, body: {} }), cacheJsonResponse({ namespace: CACHE_NAMESPACES.products }), getProductController);
userRouter.post("/create-shop",shopRequestLimiter,certificate.array("files", 3),validatePdfs,validateRequest({ body: { "shopName*": v.shortText, "description*": v.longText, "category*": v.shortText, "email*": v.email, "number*": v.phone, "password*": v.password }, query: {} }),createShopRequest);
userRouter.post("/dellaer-add-product",verifyToken,refreshToken,isDellaer,uploadLimiter,upload.array("images", 5),validateImages,validateRequest({ body: { "name*": v.shortText, "description*": v.longText, "price*": v.price, "category*": v.shortText, "stock*": v.stock, "brand*": v.shortText, rating: v.rating }, query: {} }),addProductDealerController);
