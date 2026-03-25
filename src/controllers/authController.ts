import crypto from 'crypto';

import { Request, Response } from 'express';

import env from '../config/env';
import User from '../models/User';
import AppError from '../utils/AppError';
import asyncHandler from '../utils/asyncHandler';
import {
  buildAuthUser,
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  parseDurationToMs,
  sanitizeUser,
  verifyRefreshToken,
} from '../utils/token';

const refreshTokenDurationMs = parseDurationToMs(env.REFRESH_TOKEN_EXPIRES_IN);

const issueTokensAndPersistRefresh = async (userId: string) => {
  const user = await User.findById(userId).select(
    '+refreshTokenHash +refreshTokenExpiresAt'
  );

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  const authUser = buildAuthUser(user);
  const accessToken = generateAccessToken(authUser);
  const refreshToken = generateRefreshToken(authUser.id);

  user.refreshTokenHash = hashToken(refreshToken);
  user.refreshTokenExpiresAt = new Date(Date.now() + refreshTokenDurationMs);
  await user.save();

  return {
    accessToken,
    refreshToken,
    user: sanitizeUser(user),
  };
};

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, address, role, adminSecret } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError(409, 'An account with this email already exists');
  }

  let assignedRole: 'customer' | 'admin' = 'customer';

  if (role === 'admin') {
    if (adminSecret !== env.ADMIN_REGISTRATION_SECRET) {
      throw new AppError(403, 'Invalid admin registration secret');
    }

    assignedRole = 'admin';
  }

  const user = await User.create({
    name,
    email,
    password,
    address,
    role: assignedRole,
  });

  const tokens = await issueTokensAndPersistRefresh(String(user._id));

  res.status(201).json({
    message: 'User registered successfully',
    ...tokens,
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select(
    '+password +refreshTokenHash +refreshTokenExpiresAt'
  );

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError(401, 'Invalid email or password');
  }

  const tokens = await issueTokensAndPersistRefresh(String(user._id));

  res.status(200).json({
    message: 'Login successful',
    ...tokens,
  });
});

export const refreshAccessToken = asyncHandler(
  async (req: Request, res: Response) => {
    const { refreshToken } = req.body as { refreshToken: string };
    const payload = verifyRefreshToken(refreshToken);

    const user = await User.findById(payload.sub).select(
      '+refreshTokenHash +refreshTokenExpiresAt'
    );

    if (!user || !user.refreshTokenHash || !user.refreshTokenExpiresAt) {
      throw new AppError(401, 'Refresh token is invalid');
    }

    if (user.refreshTokenExpiresAt.getTime() < Date.now()) {
      throw new AppError(401, 'Refresh token has expired');
    }

    if (user.refreshTokenHash !== hashToken(refreshToken)) {
      throw new AppError(401, 'Refresh token does not match the latest session');
    }

    const tokens = await issueTokensAndPersistRefresh(String(user._id));

    res.status(200).json({
      message: 'Token refreshed successfully',
      ...tokens,
    });
  }
);

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body as { email: string };

  const user = await User.findOne({ email }).select(
    '+passwordResetTokenHash +passwordResetExpiresAt'
  );

  if (!user) {
    res.status(200).json({
      message:
        'If an account with that email exists, a password reset message has been prepared.',
    });
    return;
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetTokenHash = hashToken(resetToken);
  user.passwordResetExpiresAt = new Date(
    Date.now() + env.RESET_TOKEN_EXPIRES_IN_MINUTES * 60 * 1000
  );
  await user.save();

  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${resetToken}`;

  res.status(200).json({
    message: 'Password reset email simulated successfully',
    simulatedEmail: {
      to: user.email,
      subject: 'Reset your password',
      resetToken,
      resetUrl,
      expiresAt: user.passwordResetExpiresAt.toISOString(),
    },
  });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token, newPassword } = req.body as {
    token: string;
    newPassword: string;
  };

  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpiresAt: { $gt: new Date() },
  }).select(
    '+password +passwordResetTokenHash +passwordResetExpiresAt +refreshTokenHash +refreshTokenExpiresAt'
  );

  if (!user) {
    throw new AppError(400, 'Reset token is invalid or has expired');
  }

  user.password = newPassword;
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  user.refreshTokenHash = undefined;
  user.refreshTokenExpiresAt = undefined;
  await user.save();

  const tokens = await issueTokensAndPersistRefresh(String(user._id));

  res.status(200).json({
    message: 'Password reset successfully',
    ...tokens,
  });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication is required');
  }

  await User.findByIdAndUpdate(req.user.id, {
    $unset: {
      refreshTokenHash: 1,
      refreshTokenExpiresAt: 1,
    },
  });

  res.status(200).json({
    message: 'Logout successful',
  });
});

export const getCurrentUser = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication is required');
  }

  const user = await User.findById(req.user.id);

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  res.status(200).json({
    user: sanitizeUser(user),
  });
});
