import { ShopRequest } from '../../modules/shopRequestSchema.js';

export const toDealerProfile = (shop) => ({
  id: shop._id,
  shopName: shop.shopName,
  email: shop.email,
  number: shop.number,
  category: shop.category,
  description: shop.description,
  status: shop.status,
  certificates: (shop.shopCertificates || []).map((certificate) => certificate.filename || 'Certificate'),
  createdAt: shop.createdAt,
});

// GET /dealer/profile
export const getDealerProfileController = async (req, res, next) => {
  try {
    const shop = await ShopRequest.findById(req.user.id);
    if (!shop) return res.status(404).json({ success: false, message: 'Shop not found.' });
    return res.status(200).json({ success: true, profile: toDealerProfile(shop) });
  } catch (error) {
    return next(error);
  }
};
