import { Product } from '../../modules/productSchema.js';
import { CACHE_NAMESPACES, invalidateCacheNamespace } from '../../utils/responseCache.js';

// PATCH /dealer/products/:id/stock - restocking does not need a new approval.
export const updateDealerStockController = async (req, res, next) => {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, dealerId: req.user.id },
      { $set: { stock: Number(req.body.stock) } },
      { returnDocument: 'after', runValidators: true },
    );
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });
    await invalidateCacheNamespace(CACHE_NAMESPACES.products);
    return res.status(200).json({ success: true, message: 'Stock updated.', product });
  } catch (error) {
    return next(error);
  }
};
