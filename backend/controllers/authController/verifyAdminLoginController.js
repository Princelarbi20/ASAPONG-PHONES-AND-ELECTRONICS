import bcrypt from 'bcrypt';
import { Register } from '../../modules/userRegister.js';
import { hashAdminChallenge, MAX_ADMIN_CODE_ATTEMPTS } from '../../utils/adminLoginCode.js';
import { issueAuthTokens } from '../../utils/issueAuthTokens.js';
import { isSuperAdmin } from '../../utils/superAdmin.js';
import { isTemporarilyLocked, recordFailedLogin, resetLoginState, writeLoginAudit } from './userloginController.js';

const startAgain = (res) => res.status(400).json({
  success: false,
  restartLogin: true,
  message: 'This sign-in code has expired or can no longer be used. Please sign in again.',
});

export const verifyAdminLoginController = async (req, res, next) => {
  try {
    const challengeHash = hashAdminChallenge(req.body.challenge);
    const user = await Register.findOne({ 'adminLogin.challengeHash': challengeHash }).select('+adminLogin.codeHash +adminLogin.expiresAt');
    const now = new Date();
    if (!user?.adminLogin?.codeHash || user.role !== 'ADMIN' || user.isSuspended || !user.isVerified
      || isTemporarilyLocked(user) || !(user.adminLogin.expiresAt > now)) return startAgain(res);

    // Use up one attempt first, so many guesses sent together cannot pass the limit.
    const current = { _id: user._id, 'adminLogin.challengeHash': challengeHash };
    const attempt = await Register.updateOne(
      { ...current, 'adminLogin.attempts': { $lt: MAX_ADMIN_CODE_ATTEMPTS } },
      { $inc: { 'adminLogin.attempts': 1 } },
    );
    if (attempt.modifiedCount !== 1) return startAgain(res);

    if (!await bcrypt.compare(req.body.code, user.adminLogin.codeHash)) {
      // Wrong codes count towards the same account lock as wrong passwords.
      const updated = await recordFailedLogin(Register, user._id);
      const locked = isTemporarilyLocked(updated || user);
      await writeLoginAudit(req, { account: updated || user, accountType: 'USER', event: locked ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED' });
      return res.status(400).json({ success: false, message: 'That code is not correct. Please check it and try again.' });
    }

    // Removing the code is what allows the sign-in, so it can only ever work once.
    const used = await Register.updateOne(current, { $unset: { adminLogin: 1 } });
    if (used.modifiedCount !== 1 || !await resetLoginState(Register, user)) return startAgain(res);

    issueAuthTokens(res, user, 'USER');
    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      accountType: 'USER',
      user: {
        id: user._id,
        userName: user.userName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isSuperAdmin: isSuperAdmin(user),
        isVerified: user.isVerified,
        isSuspended: user.isSuspended,
        cart: user.cart,
      },
    });
  } catch (error) {
    return next(error);
  }
};
