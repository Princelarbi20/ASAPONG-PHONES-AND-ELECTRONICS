import mongoose from 'mongoose';
import { Orders } from '../../modules/orderSchema.js';
import { getPagination, paginationResult } from '../../utils/pagination.js';
import { escapeRegex } from '../adminControllers/getAllProductsController.js';
import { dealerOrderFields, dealerTotalField } from './getDealerDashboardController.js';

// GET /dealer/orders - orders holding this dealer's products. Other shops' items,
// the full order total, and the customer's contact and payment details stay private.
export const getDealerOrdersController = async (req, res, next) => {
  try {
    const dealerId = new mongoose.Types.ObjectId(req.user.id);
    const { search = '', status, paymentStatus } = req.query;
    const filter = { 'items.dealerId': dealerId };
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    const term = search.trim().replace(/^#/, '');
    if (term) {
      filter.$or = [
        { items: { $elemMatch: { dealerId, name: new RegExp(escapeRegex(term), 'i') } } },
        ...(/^\d+$/.test(term) ? [{ orderNumber: Number(term) }] : []),
      ];
    }
    const { page, limit, skip } = getPagination(req.query, { defaultLimit: 20, maxLimit: 100 });
    const [orders, total] = await Promise.all([
      Orders.aggregate([
        { $match: filter },
        { $sort: { createdAt: -1, _id: -1 } },
        { $skip: skip },
        { $limit: limit },
        dealerOrderFields(dealerId),
        dealerTotalField,
        { $project: {
          orderNumber: 1, status: 1, paymentStatus: 1, paymentMethod: 1, createdAt: 1, updatedAt: 1, dealerTotal: 1,
          customerName: 1,
          city: '$shippingAddress.city',
          region: '$shippingAddress.state',
          'items.productId': 1, 'items.name': 1, 'items.image': 1, 'items.price': 1, 'items.quantity': 1,
        } },
      ]),
      Orders.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, orders, pagination: paginationResult(page, limit, total) });
  } catch (error) {
    return next(error);
  }
};
