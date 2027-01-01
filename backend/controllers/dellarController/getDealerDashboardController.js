import mongoose from 'mongoose';
import { Product } from '../../modules/productSchema.js';
import { Orders } from '../../modules/orderSchema.js';

const UNPAID_OR_CLOSED = ['CANCELLED', 'EXPIRED', 'REFUNDED'];
const LOW_STOCK_THRESHOLD = 5;
const ALLOWED_RANGES = [7, 30, 90];
const DEFAULT_RANGE = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
const toDateKey = (date) => date.toISOString().slice(0, 10);
const toCounts = (rows = []) => Object.fromEntries(rows.map((row) => [row._id ?? 'PENDING', row.count]));

// An order can hold items from several shops, so a dealer's figures only ever
// count the items that belong to that dealer.
export const dealerOrderFields = (dealerId) => ({
  $set: {
    items: { $filter: { input: '$items', as: 'item', cond: { $eq: ['$$item.dealerId', dealerId] } } },
  },
});
export const dealerTotalField = {
  $set: {
    dealerTotal: { $sum: { $map: { input: '$items', as: 'item', in: { $multiply: ['$$item.price', '$$item.quantity'] } } } },
  },
};

// GET /dealer/dashboard-stats?days=7|30|90
export const getDealerDashboardController = async (req, res, next) => {
  try {
    const dealerId = new mongoose.Types.ObjectId(req.user.id);
    const requestedDays = Number(req.query.days);
    const days = ALLOWED_RANGES.includes(requestedDays) ? requestedDays : DEFAULT_RANGE;
    const now = new Date();
    const periodStart = new Date(startOfDay(now).getTime() - (days - 1) * DAY_MS);
    const previousStart = new Date(periodStart.getTime() - days * DAY_MS);
    const paidMatch = { paymentStatus: 'PAID', status: { $nin: UNPAID_OR_CLOSED } };

    const [[o = {}], [p = {}]] = await Promise.all([
      Orders.aggregate([
        { $match: { 'items.dealerId': dealerId } },
        dealerOrderFields(dealerId),
        dealerTotalField,
        { $facet: {
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          byPaymentStatus: [{ $group: { _id: '$paymentStatus', count: { $sum: 1 } } }],
          revenue: [{ $match: paidMatch }, { $group: { _id: null, total: { $sum: '$dealerTotal' }, count: { $sum: 1 } } }],
          daily: [
            { $match: { ...paidMatch, createdAt: { $gte: previousStart } } },
            { $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Africa/Accra' } },
              revenue: { $sum: '$dealerTotal' },
              orders: { $sum: 1 },
            } },
          ],
          topProducts: [
            { $match: paidMatch },
            { $unwind: '$items' },
            { $group: {
              _id: '$items.productId',
              name: { $first: '$items.name' },
              image: { $first: '$items.image' },
              unitsSold: { $sum: '$items.quantity' },
              revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
            } },
            { $sort: { unitsSold: -1, _id: 1 } },
            { $limit: 5 },
          ],
          recent: [
            { $sort: { createdAt: -1, _id: -1 } },
            { $limit: 8 },
            { $project: {
              orderNumber: 1, status: 1, paymentStatus: 1, createdAt: 1,
              customer: { $ifNull: ['$customerName', 'Customer'] },
              totalPrice: '$dealerTotal',
              itemCount: { $sum: '$items.quantity' },
            } },
          ],
        } },
      ]),
      Product.aggregate([
        { $match: { dealerId } },
        { $facet: {
          totals: [{ $group: { _id: null, count: { $sum: 1 }, inventoryValue: { $sum: { $multiply: ['$price', '$stock'] } } } }],
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          outOfStock: [{ $match: { stock: { $lte: 0 } } }, { $count: 'count' }],
          lowStock: [{ $match: { stock: { $gt: 0, $lte: LOW_STOCK_THRESHOLD } } }, { $count: 'count' }],
          byCategory: [{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }],
          lowStockItems: [
            { $match: { stock: { $lte: LOW_STOCK_THRESHOLD } } },
            { $sort: { stock: 1, _id: 1 } },
            { $limit: 5 },
            { $project: { name: 1, brand: 1, stock: 1, image: { $arrayElemAt: ['$images', 0] } } },
          ],
        } },
      ]),
    ]);

    // Days without sales are filled with 0.
    const daily = new Map((o.daily || []).map((row) => [row._id, row]));
    const readDays = (from) => Array.from({ length: days }, (_, index) => {
      const date = toDateKey(new Date(from.getTime() + index * DAY_MS));
      return { date, revenue: daily.get(date)?.revenue || 0, orders: daily.get(date)?.orders || 0 };
    });
    const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);
    const series = readDays(periodStart);
    const periodRevenue = sum(series, 'revenue');
    const previousRevenue = sum(readDays(previousStart), 'revenue');

    const byStatus = toCounts(o.byStatus);
    const totalRevenue = o.revenue?.[0]?.total || 0;
    const paidOrders = o.revenue?.[0]?.count || 0;
    const total = p.totals?.[0]?.count || 0;

    return res.status(200).json({
      success: true,
      range: { days, from: periodStart, to: now },
      stats: {
        summary: {
          totalRevenue,
          paidOrders,
          totalOrders: Object.values(byStatus).reduce((count, value) => count + value, 0),
          pendingOrders: byStatus.PENDING || 0,
          averageOrderValue: paidOrders ? Math.round((totalRevenue / paidOrders) * 100) / 100 : 0,
          totalProducts: total,
        },
        revenue: {
          periodRevenue,
          periodOrders: sum(series, 'orders'),
          previousPeriodRevenue: previousRevenue,
          growthPercent: previousRevenue > 0 ? Math.round(((periodRevenue - previousRevenue) / previousRevenue) * 1000) / 10 : null,
          series,
        },
        orders: { byStatus, byPaymentStatus: toCounts(o.byPaymentStatus), recent: o.recent || [] },
        products: {
          total,
          byStatus: toCounts(p.byStatus),
          outOfStock: p.outOfStock?.[0]?.count || 0,
          lowStock: p.lowStock?.[0]?.count || 0,
          lowStockThreshold: LOW_STOCK_THRESHOLD,
          inventoryValue: p.totals?.[0]?.inventoryValue || 0,
          byCategory: (p.byCategory || []).map((row) => ({ category: row._id || 'Uncategorised', count: row.count })),
          topSelling: (o.topProducts || []).map(({ _id, ...row }) => ({ productId: _id, ...row })),
          lowStockItems: p.lowStockItems || [],
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};
