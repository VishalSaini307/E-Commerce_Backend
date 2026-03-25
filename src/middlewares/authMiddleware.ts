import { NextFunction, Request, Response } from 'express';

import User from '../models/User';
import { UserRole } from '../types/auth';
import AppError from '../utils/AppError';
import asyncHandler from '../utils/asyncHandler';
import { buildAuthUser, verifyAccessToken } from '../utils/token';

export const protect = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      throw new AppError(401, 'Access token is required');
    }

    const token = authHeader.split(' ')[1];
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);

    if (!user) {
      throw new AppError(401, 'The user associated with this token no longer exists');
    }

    req.user = buildAuthUser(user);
    next();
  }
);

export const authorize =
  (...roles: UserRole[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new AppError(401, 'Authentication is required'));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new AppError(403, 'You do not have permission to access this resource'));
      return;
    }

    next();
  };
