import { Product } from "../../modules/productSchema.js";
import { CACHE_NAMESPACES, invalidateCacheNamespace } from "../../utils/responseCache.js";

// Approve a product so customers can see it, or hide it from the shop.
export const updateProductStatusController = async (req, res, next) => {
  try {
    const { status } = req.body;
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { returnDocument: "after", runValidators: true },
    );
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    await invalidateCacheNamespace(CACHE_NAMESPACES.products);

    return res.status(200).json({
      success: true,
      message: status === "APPROVED" ? "Product approved. Customers can now see it." : "Product rejected. It is hidden from the shop.",
      product,
    });
  } catch (error) {
    return next(error);
  }
};
