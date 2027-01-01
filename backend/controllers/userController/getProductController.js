import { CATEGORY_COLLATION, Product } from "../../modules/productSchema.js";
import { PRODUCT_SUMMARY_FIELDS } from "../adminControllers/getAllProductsController.js";

const RELATED_LIMIT = 4;

// One full approved product plus a few card-sized suggestions from the same category.
export const getProductController = async (req, res, next) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, status: 'APPROVED' }).select("-imagePublicIds").lean();
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    const related = await Product.find(
      { status: 'APPROVED', category: product.category, _id: { $ne: product._id } },
      null,
      { collation: CATEGORY_COLLATION },
    )
      .select(PRODUCT_SUMMARY_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .limit(RELATED_LIMIT)
      .lean();

    return res.status(200).json({ success: true, product, related });
  } catch (error) {
    return next(error);
  }
};
