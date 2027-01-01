import { Orders } from '../../modules/orderSchema.js';
import { Product } from '../../modules/productSchema.js';
import { deleteProductController } from '../adminControllers/deleteProductController.js';

const CLOSED_STATUSES = ['DELIVERED', 'CANCELLED', 'EXPIRED', 'RETURNED', 'REFUNDED'];

// DELETE /dealer/products/:id
export const deleteDealerProductController = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!await Product.exists({ _id: id, dealerId: req.user.id })) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    // Cancelling an order puts its stock back, which fails if the product is gone.
    if (await Orders.exists({ 'items.productId': id, status: { $nin: CLOSED_STATUSES } })) {
      return res.status(409).json({
        success: false,
        message: 'This product is in an open order, so it cannot be deleted yet. Set its stock to 0 to stop new sales.',
      });
    }
    return await deleteProductController(req, res, next);
  } catch (error) {
    return next(error);
  }
};
