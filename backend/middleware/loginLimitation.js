import rateLimit from 'express-rate-limit';

const limiterMessage = (message) => ({ success: false, message });

export const authAttemptLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: limiterMessage('Too many authentication attempts. Please try again later.'),
    standardHeaders: true,
    legacyHeaders: false,
});

export const otpAttemptLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: limiterMessage('Too many verification attempts. Please try again later.'),
    standardHeaders: true,
    legacyHeaders: false,
});

export const otpResendLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: limiterMessage('Too many verification code requests. Please try again later.'),
    standardHeaders: true,
    legacyHeaders: false,
});

export const passwordResetRequestLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: limiterMessage('Too many password reset requests. Please try again later.'),
    standardHeaders: true,
    legacyHeaders: false,
});

export const passwordResetVerifyLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    message: limiterMessage('Too many code verification attempts. Please try again later.'),
    standardHeaders: true,
    legacyHeaders: false,
});

export const registrationLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: limiterMessage('Too many registration attempts. Please try again later.'),
    standardHeaders: true,
    legacyHeaders: false,
});

const limiter = (minutes, max, message, options = {}) => rateLimit({
    windowMs: minutes * 60 * 1000,
    max,
    message: limiterMessage(message),
    standardHeaders: true,
    legacyHeaders: false,
    ...options,
});

// Each of these has its own count, so using one never blocks another.
export const shopRequestLimiter = limiter(50, 5, 'Too many shop applications. Please try again in 50 minutes.');
export const passwordResetCompleteLimiter = limiter(50, 5, 'Too many password reset attempts. Please try again in 50 minutes.');
export const passwordChangeLimiter = limiter(50, 5, 'Too many password change attempts. Please try again in 50 minutes.');

export const adminCodeLimiter = limiter(15, 15, 'Too many sign-in code attempts. Please try again in 15 minutes.');

// A wide limit that only stops floods. Phone networks put many customers behind
// one address, so it must stay well above normal shopping.
export const generalLimiter = limiter(5, 1500, 'Too many requests. Please slow down and try again shortly.');

// Used after verifyToken and counted per account, not per address.
const perAccount = { keyGenerator: (req) => `account:${req.user.id}` };
export const cartLimiter = limiter(1, 120, 'Too many cart changes. Please wait a moment.', perAccount);
export const orderLimiter = limiter(15, 10, 'Too many orders. Please try again in 15 minutes.', perAccount);
export const locationLimiter = limiter(15, 20, 'Too many location lookups. Please type your address instead.', perAccount);
export const paymentStartLimiter = limiter(15, 20, 'Too many payment attempts. Please try again in 15 minutes.', perAccount);
export const paymentCheckLimiter = limiter(15, 60, 'Too many payment checks. Please try again in 15 minutes.', perAccount);
export const uploadLimiter = limiter(15, 100, 'Too many uploads. Please try again in 15 minutes.', perAccount);
