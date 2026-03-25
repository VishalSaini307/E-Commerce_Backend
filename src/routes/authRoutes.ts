import { Router } from 'express';

import {
  forgotPassword,
  getCurrentUser,
  login,
  logout,
  refreshAccessToken,
  register,
  resetPassword,
} from '../controllers/authController';
import { protect } from '../middlewares/authMiddleware';
import { authLimiter } from '../middlewares/rateLimiter';
import { validateRequest } from '../middlewares/validateRequest';
import {
  forgotPasswordSchema,
  loginSchema,
  refreshTokenSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/authValidators';

const router = Router();

router.post('/register', authLimiter, validateRequest(registerSchema), register);
router.post('/login', authLimiter, validateRequest(loginSchema), login);
router.post(
  '/refresh-token',
  authLimiter,
  validateRequest(refreshTokenSchema),
  refreshAccessToken
);
router.post(
  '/forgot-password',
  authLimiter,
  validateRequest(forgotPasswordSchema),
  forgotPassword
);
router.post(
  '/reset-password',
  authLimiter,
  validateRequest(resetPasswordSchema),
  resetPassword
);
router.get('/me', protect, getCurrentUser);
router.post('/logout', protect, logout);

export default router;
