import { Product } from '../../modules/productSchema.js';
import { commitUploadedFiles } from '../../utils/uploadCleanup.js';
import { destroyCloudinaryAssetByPublicId, getCloudinaryPublicId, getCloudinaryUploadMeta } from '../../utils/cloudinaryHelpers.js';
import { normalizeUploadedImagePaths } from '../../utils/normalizeImagePaths.js';
import { CACHE_NAMESPACES, invalidateCacheNamespace } from '../../utils/responseCache.js';

const MAX_IMAGES = 16;
// Thrown, not sent directly, so the error handler also removes the new uploads.
const fail = (statusCode, message) => { throw Object.assign(new Error(message), { statusCode }); };

// PUT /dealer/products/:id - the changed details go back to an admin for approval.
export const updateDealerProductController = async (req, res, next) => {
  try {
    const { name, description, category, brand, existingImages, specifications } = req.body;
    const price = Number(req.body.price);
    const own = { _id: req.params.id, dealerId: req.user.id };
    const current = await Product.findOne(own);
    if (!current) fail(404, 'Product not found.');

    const saved = current.images || [];
    const requested = existingImages === undefined ? saved : JSON.parse(existingImages);
    // Only images this product already has can be kept; new ones must be uploaded.
    const kept = saved.filter((image) => requested.includes(image));
    const images = [...kept, ...normalizeUploadedImagePaths(req.files)];
    if (!images.length) fail(400, 'A product needs at least one image.');
    if (images.length > MAX_IMAGES) fail(400, `A product can have at most ${MAX_IMAGES} images.`);

    const keptIds = kept.map(getCloudinaryPublicId).filter(Boolean);
    const newIds = (req.files || []).map((file) => getCloudinaryUploadMeta(file)?.public_id).filter(Boolean);
    const removedIds = saved.filter((image) => !kept.includes(image)).map(getCloudinaryPublicId).filter(Boolean);

    const update = {
      $set: {
        name, description, category, brand, price,
        stock: Number(req.body.stock),
        images,
        imagePublicIds: [...keptIds, ...newIds],
        status: 'PENDING',
        ...(specifications === undefined ? {} : { specifications: JSON.parse(specifications) }),
      },
      // A discount set by an admin stops making sense once the price reaches it.
      ...(current.oldPrice && current.oldPrice <= price ? { $unset: { oldPrice: 1 } } : {}),
    };
    const product = await Product.findOneAndUpdate(own, update, { returnDocument: 'after', runValidators: true });
    if (!product) fail(404, 'Product not found.');

    commitUploadedFiles(req);
    await invalidateCacheNamespace(CACHE_NAMESPACES.products);
    await Promise.all(removedIds.map((id) => destroyCloudinaryAssetByPublicId(id).catch((error) => {
      console.error('Failed to remove replaced product image:', error.message);
    })));
    return res.status(200).json({ success: true, message: 'Product updated. It will be back in the shop once an admin approves it.', product });
  } catch (error) {
    return next(error);
  }
};
