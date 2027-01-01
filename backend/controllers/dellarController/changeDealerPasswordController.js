import { ShopRequest } from '../../modules/shopRequestSchema.js';
import { clearAuthCookies } from '../../utils/authCookies.js';
import { hashPassword, verifyPassword } from '../../utils/passwordHash.js';

// PUT /dealer/change-password - signs the dealer out everywhere afterwards.
export const changeDealerPasswordController = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const shop = await ShopRequest.findById(req.user.id).select('+password');
    if (!shop) return res.status(404).json({ success: false, message: 'Shop not found.' });
    if (!await verifyPassword(currentPassword, shop.password)) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ success: false, message: 'Choose a new password different from your current password.' });
    }
    await ShopRequest.updateOne(
      { _id: shop._id },
      { $set: { password: await hashPassword(newPassword) }, $inc: { tokenVersion: 1 } },
    );
    clearAuthCookies(res);
    return res.status(200).json({ success: true, message: 'Password changed. Please sign in again.' });
  } catch (error) {
    return next(error);
  }
};
