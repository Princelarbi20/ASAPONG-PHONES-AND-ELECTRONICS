
import { Product } from "../../modules/productSchema.js";
import {
  getPagination,
  paginationResult
} from "../../utils/pagination.js";
import { performance } from "node:perf_hooks";

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getString = (value) =>
  typeof value === "string" ? value.trim() : "";

const getPrice = (value) => {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed >= 0
    ? parsed
    : null;
};

export const getAllProducts = async (req, res) => {
  try {
    // Pagination: 12 by default, maximum 100.
    const pageOptions = getPagination(req.query, {
      defaultLimit: 12,
      maxLimit: 100
    });

    const filter = {};

    const category = getString(req.query.category);
    const search = getString(req.query.search).slice(0, 100);

    // Category filter
    if (category && category.toLowerCase() !== "all") {
      filter.category = new RegExp(
        `^${escapeRegex(category)}$`,
        "i"
      );
    }

    // Product name and brand search
    if (search) {
      const searchRegex = new RegExp(
        escapeRegex(search),
        "i"
      );

      filter.$or = [
        { name: searchRegex },
        { brand: searchRegex }
      ];
    }

    // Price range
    const minPrice = getPrice(req.query.minPrice);
    const maxPrice = getPrice(req.query.maxPrice);

    if (
      minPrice !== null &&
      maxPrice !== null &&
      minPrice > maxPrice
    ) {
      return res.status(400).json({
        success: false,
        message: "Minimum price cannot exceed maximum price."
      });
    }

    if (minPrice !== null || maxPrice !== null) {
      filter.price = {};

      if (minPrice !== null) {
        filter.price.$gte = minPrice;
      }

      if (maxPrice !== null) {
        filter.price.$lte = maxPrice;
      }
    }

    // Discount filter
    if (req.query.discountedOnly === "true") {
      filter.oldPrice = { $gt: 0 };
    }

    // Special product collections
    const showroom = getString(req.query.showroom);

    const showroomFilters = {
      "Deals of the week": "isDealOfTheWeek",
      "Speed Shopping": "isSpeedShopping",
      "Best selling": "isBestSelling"
    };

    if (showroomFilters[showroom]) {
      filter[showroomFilters[showroom]] = true;
    }

    // Sorting
    const sortOrder = getString(req.query.sortOrder);
    const brandSort = getString(req.query.brandSort);

    let sort = {
      createdAt: -1,
      _id: -1
    };

    if (sortOrder === "asc" || brandSort === "asc") {
      sort = {
        brand: 1,
        createdAt: -1,
        _id: -1
      };
    } else if (sortOrder === "desc" || brandSort === "desc") {
      sort = {
        brand: -1,
        createdAt: -1,
        _id: -1
      };
    } else if (sortOrder === "price-low") {
      sort = {
        price: 1,
        _id: 1
      };
    } else if (sortOrder === "price-high") {
      sort = {
        price: -1,
        _id: -1
      };
    }

    // Lightweight product response for catalog cards
    const summaryProjection = [
      "name",
      "price",
      "oldPrice",
      "images",
      "stock",
      "brand",
      "category",
      "subcategory",
      "newArrival",
      "status",
      "isBestSelling",
      "isDealOfTheWeek",
      "isSpeedShopping"
    ].join(" ");

    let productsQuery = Product.find(filter);

    if (req.query.summary === "true") {
      productsQuery = productsQuery.select(summaryProjection);
    }

    productsQuery = productsQuery
      .sort(sort)
      .skip(pageOptions.skip)
      .limit(pageOptions.limit)
      .lean();

    // Execute data and count queries concurrently
    const queryStartedAt = performance.now();

    const [products, total] = await Promise.all([
      productsQuery,
      Product.countDocuments(filter)
    ]);

    const dbMs = Number(
      (performance.now() - queryStartedAt).toFixed(1)
    );

    // Performance monitoring
    req.productListDbMs = dbMs;
    req.productListResultCount = products.length;
    req.productListPaginated = true;

    console.info(
      "[performance] products_db_query",
      JSON.stringify({
        dbMs,
        resultCount: products.length,
        totalProducts: total,
        page: pageOptions.page,
        limit: pageOptions.limit,
        category: category || "all",
        showroom: showroom || "all",
        paginated: true
      })
    );

    const pagination = paginationResult(
      pageOptions.page,
      pageOptions.limit,
      total
    );

    return res.status(200).json({
      success: true,
      count: total,
      products,
      pagination
    });

  } catch (error) {
    console.error(
      "Error fetching products:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Server Error: Unable to fetch inventory data.",
      error: error.message
    });
  }
};
