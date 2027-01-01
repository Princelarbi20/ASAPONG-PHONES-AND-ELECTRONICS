import { createHash, randomBytes, randomInt } from 'node:crypto';
import bcrypt from 'bcrypt';
import { isProductionDeployment } from '../config/deploymentEnvironment.js';
import { Register } from '../modules/userRegister.js';
import sendEmail from './emailTransport.js';
import { buildAdminLoginEmail } from './otpEmail.js';

export const ADMIN_CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_ADMIN_CODE_ATTEMPTS = 5;

// On for the live site, off while developing. ADMIN_LOGIN_CODE=on or off overrides
// this; "off" is the way back in if the shop's email stops working.
export const adminLoginCodeRequired = () => {
  const setting = (process.env.ADMIN_LOGIN_CODE || '').trim().toLowerCase();
  if (setting === 'on') return true;
  if (setting === 'off') return false;
  return isProductionDeployment();
};

export const hashAdminChallenge = (challenge) => createHash('sha256').update(challenge).digest('hex');

// Emails a code and returns the challenge that ties it to this one browser, or null
// when the email could not be sent.
export const startAdminLoginCode = async (account) => {
  const code = randomInt(100000, 1000000).toString();
  const challenge = randomBytes(32).toString('base64url');
  await Register.updateOne({ _id: account._id }, { $set: { adminLogin: {
    challengeHash: hashAdminChallenge(challenge),
    codeHash: await bcrypt.hash(code, 10),
    expiresAt: new Date(Date.now() + ADMIN_CODE_TTL_MS),
    attempts: 0,
  } } });
  const sent = await sendEmail({
    to: account.email,
    ...buildAdminLoginEmail({ userName: account.userName, code, expiresMinutes: ADMIN_CODE_TTL_MS / 60000 }),
  });
  return sent.success ? challenge : null;
};
