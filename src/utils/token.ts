import crypto from 'crypto';

import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';

import { UserDocument } from '../models/User';
import env from '../config/env';
import {
  AccessTokenPayload,
  AuthenticatedUser,
  RefreshTokenPayload,
} from '../types/auth';
import AppError from './AppError';

const asExpiresIn = (value: string) => value as SignOptions['expiresIn'];

export const parseDurationToMs = (value: string): number => {
  const match = value.trim().match(/^(\d+)([smhd])$/i);

  if (!match) {
    throw new Error(
      `Invalid duration format "${value}". Use values like 15m, 12h, or 7d.`
    );
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multiplierMap: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return amount * multiplierMap[unit];
};

export const hashToken = (value: string) =>
  crypto.createHash('sha256').update(value).digest('hex');

export const buildAuthUser = (user: UserDocument): AuthenticatedUser => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
});

export const sanitizeUser = (user: UserDocument) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  address: user.address,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const generateAccessToken = (user: AuthenticatedUser) =>
  jwt.sign(
    {
      sub: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      tokenType: 'access',
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: asExpiresIn(env.ACCESS_TOKEN_EXPIRES_IN) }
  );

export const generateRefreshToken = (userId: string) =>
  jwt.sign(
    {
      sub: userId,
      tokenType: 'refresh',
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: asExpiresIn(env.REFRESH_TOKEN_EXPIRES_IN) }
  );

const extractJwtPayload = <T extends JwtPayload>(decoded: string | JwtPayload): T => {
  if (typeof decoded === 'string') {
    throw new AppError(401, 'Token payload is malformed');
  }

  return decoded as T;
};

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  const payload = extractJwtPayload<AccessTokenPayload>(
    jwt.verify(token, env.JWT_ACCESS_SECRET)
  );

  if (payload.tokenType !== 'access') {
    throw new AppError(401, 'Invalid access token');
  }

  return payload;
};

export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
  const payload = extractJwtPayload<RefreshTokenPayload>(
    jwt.verify(token, env.JWT_REFRESH_SECRET)
  );

  if (payload.tokenType !== 'refresh') {
    throw new AppError(401, 'Invalid refresh token');
  }

  return payload;
};
