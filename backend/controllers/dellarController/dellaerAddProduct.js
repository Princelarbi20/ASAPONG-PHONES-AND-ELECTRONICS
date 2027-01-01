import { ShopRequest } from "../../modules/shopRequestSchema.js";
import { Product } from "../../modules/productSchema.js";
import { commitUploadedFiles } from "../../utils/uploadCleanup.js";
import { getCloudinaryUploadMeta } from "../../utils/cloudinaryHelpers.js";
import { normalizeUploadedImagePaths } from "../../utils/normalizeImagePaths.js";
import { CACHE_NAMESPACES, invalidateCacheNamespace } from "../../utils/responseCache.js";
export const addProductDealerController = async (req, res, next) => {
  try {
    const { name, description, price, category, stock, brand, rating, specifications } = req.body;

    const userShop = await ShopRequest.findById(req.user?.id); 
    if (!userShop) {
      return res.status(403).json({
        success: false,
        message: "Action forbidden. You must be associated with a registered shop to add products.",
      });
    }
      if (userShop.status!=="APPROVED") {
      return res.status(403).json({
        success: false,
        message: "Your account is on pending try again after some time",
      });
    }

    // 1. Bring this validation back! It helps catch empty fields BEFORE Mongoose crashes
    if (!name || !description || price === undefined || price === null || price === "" || !category || stock === undefined || stock === null || stock === "" || !brand) {
      return res.status(400).json({
        success: false,
        message: "All product details (name, description, price, category, stock, brand) are required.",
      });
    }
    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || !Number.isInteger(numericPrice) || numericPrice < 0) {
      return res.status(400).json({ success: false, message: "Product price must be a whole number greater than or equal to zero." });
    }

    const images = normalizeUploadedImagePaths(req.files);
    const imagePublicIds = req.files?.map((file) => getCloudinaryUploadMeta(file)?.public_id).filter(Boolean) || [];

    const existingProduct = await Product.findOne({ name });
    if (existingProduct) {
      return res.status(400).json({
        success: false,
        message: "Product already exists",
      });
    }

    // 2. Safe parsing implementation
    const product = await Product.create({
      name,
      description,
      price: numericPrice,
      category,             // Will definitely exist now because of the validation block above
      stock: Number(stock) || 0,
      brand,
      rating: Number(rating) || 1,
      images,
      imagePublicIds,
      shop: userShop.shopName, 
      dealerId: userShop._id,
      ...(specifications ? { specifications: JSON.parse(specifications) } : {}),
      status: "PENDING" 
    });
    await invalidateCacheNamespace(CACHE_NAMESPACES.products);

    commitUploadedFiles(req);
    return res.status(201).json({
      success: true,
      message: "Product submitted successfully. Awaiting admin approval.",
      product,
    });
  } catch (err) {
    next(err);
  }
};
