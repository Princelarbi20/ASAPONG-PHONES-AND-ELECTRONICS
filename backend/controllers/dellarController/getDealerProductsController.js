import { CATEGORY_COLLATION, Product } from '../../modules/productSchema.js';
import { getPagination, paginationResult } from '../../utils/pagination.js';
import { escapeRegex } from '../adminControllers/getAllProductsController.js';

// GET /dealer/products - only the signed-in dealer's own products.
export const getDealerProductsController = async (req, res, next) => {
  try {
    const { category, status, search = '' } = req.query;
    const filter = { dealerId: req.user.id };
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (search.trim()) {
      const term = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: term }, { brand: term }];
    }
    const options = category ? { collation: CATEGORY_COLLATION } : {};
    const { page, limit, skip } = getPagination(req.query, { defaultLimit: 12, maxLimit: 100 });
    const [products, total] = await Promise.all([
      Product.find(filter, null, options).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
      Product.countDocuments(filter, options),
    ]);
    return res.status(200).json({ success: true, products, pagination: paginationResult(page, limit, total) });
  } catch (error) {
    return next(error);
  }
};
