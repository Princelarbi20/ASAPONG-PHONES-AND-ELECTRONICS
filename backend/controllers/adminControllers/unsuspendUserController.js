import { Register } from "../../modules/userRegister.js";
import { refuseUnlessSuperAdmin } from "../../utils/superAdmin.js";
import { CACHE_NAMESPACES, invalidateCacheNamespace } from "../../utils/responseCache.js";
export const unsuspendUserController = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    const user = await Register.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.role === 'ADMIN' && refuseUnlessSuperAdmin(req, res)) return;

    user.isSuspended = false;

    await user.save();
    await invalidateCacheNamespace(CACHE_NAMESPACES.adminUsers);

    res.status(200).json({
      success: true,
      message: "User unsuspended successfully",
      user: { _id: user._id, userName: user.userName, email: user.email, role: user.role, isSuspended: user.isSuspended },
    });
  } catch (err) {
    next(err);
  }
};
