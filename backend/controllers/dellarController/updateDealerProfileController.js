import { ShopRequest } from '../../modules/shopRequestSchema.js';
import { toDealerProfile } from './getDealerProfileController.js';

// PUT /dealer/profile - the shop name and email were checked at approval, so they stay fixed.
export const updateDealerProfileController = async (req, res, next) => {
  try {
    const { description, category } = req.body;
    const number = req.body.number.replace(/[\s()-]/g, '');
    const shop = await ShopRequest.findByIdAndUpdate(
      req.user.id,
      { $set: { description, category, number } },
      { returnDocument: 'after', runValidators: true },
    );
    if (!shop) return res.status(404).json({ success: false, message: 'Shop not found.' });
    return res.status(200).json({ success: true, message: 'Shop details saved.', profile: toDealerProfile(shop) });
  } catch (error) {
    return next(error);
  }
};
