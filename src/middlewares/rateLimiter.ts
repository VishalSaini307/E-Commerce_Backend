import rateLimit from 'express-rate-limit';

import env from '../config/env';

const buildLimiter = (windowMinutes: number, maxRequests: number) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max: maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests, please try again later.',
    },
  });

export const apiLimiter = buildLimiter(
  env.API_RATE_LIMIT_WINDOW_MINUTES,
  env.API_RATE_LIMIT_MAX
);

export const authLimiter = buildLimiter(
  env.AUTH_RATE_LIMIT_WINDOW_MINUTES,
  env.AUTH_RATE_LIMIT_MAX
);
