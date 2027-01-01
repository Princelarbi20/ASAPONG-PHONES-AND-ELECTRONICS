import { CATEGORY_COLLATION, Product } from "../../modules/productSchema.js";
import { getPagination, paginationResult } from "../../utils/pagination.js";
import { escapeRegex, PRODUCT_SUMMARY_FIELDS } from "../adminControllers/getAllProductsController.js";

export const CATEGORY_SORTS = Object.freeze({
  newest: { createdAt: -1, _id: -1 },
  "price-low": { price: 1, _id: 1 },
  "price-high": { price: -1, _id: -1 },
  "brand-asc": { brand: 1, _id: 1 },
  "brand-desc": { brand: -1, _id: -1 },
});

export const SHOWROOM_FIELDS = Object.freeze({
  deals: "isDealOfTheWeek",
  speed: "isSpeedShopping",
  best: "isBestSelling",
});

// One page of approved products from one category. Filtering, sorting and paging
// all happen in MongoDB, so the browser only receives the cards it will show.
export const getCategoryProductsController = async (req, res, next) => {
  try {
    const { search = "", sort = "newest", minPrice, maxPrice, discounted, showroom } = req.query;
    const filter = { category: req.params.category.trim(), status: "APPROVED" };

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {
        ...(minPrice !== undefined ? { $gte: Number(minPrice) } : {}),
        ...(maxPrice !== undefined ? { $lte: Number(maxPrice) } : {}),
      };
    }
    if (discounted === "true") filter.oldPrice = { $gt: 0 };
    if (showroom) filter[SHOWROOM_FIELDS[showroom]] = true;
    if (search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ name: searchRegex }, { brand: searchRegex }];
    }

    const options = { collation: CATEGORY_COLLATION };
    const { page, limit, skip } = getPagination(req.query, { defaultLimit: 12, maxLimit: 48 });
    const [products, total] = await Promise.all([
      Product.find(filter, null, options)
        .select(PRODUCT_SUMMARY_FIELDS)
        .sort(CATEGORY_SORTS[sort])
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter, options),
    ]);

    return res.status(200).json({
      success: true,
      count: total,
      products,
      pagination: paginationResult(page, limit, total),
    });
  } catch (error) {
    return next(error);
  }
};
