import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { ZodError } from 'zod';

import env from '../config/env';
import AppError from '../utils/AppError';

const buildErrorResponse = (statusCode: number, message: string, errors?: unknown) => ({
  success: false,
  statusCode,
  message,
  ...(errors ? { errors } : {}),
});

export const notFoundHandler = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (error instanceof AppError) {
    res
      .status(error.statusCode)
      .json(buildErrorResponse(error.statusCode, error.message));
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json(
      buildErrorResponse(
        400,
        'Validation failed',
        error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        }))
      )
    );
    return;
  }

  if (error instanceof mongoose.Error.ValidationError) {
    res.status(400).json(
      buildErrorResponse(
        400,
        'Validation failed',
        Object.values(error.errors).map((validationError) => validationError.message)
      )
    );
    return;
  }

  if (error instanceof mongoose.Error.CastError) {
    res
      .status(400)
      .json(buildErrorResponse(400, `Invalid ${error.path}: ${error.value}`));
    return;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  ) {
    res.status(409).json(buildErrorResponse(409, 'Duplicate value detected'));
    return;
  }

  if (error instanceof JsonWebTokenError || error instanceof TokenExpiredError) {
    res.status(401).json(buildErrorResponse(401, error.message));
    return;
  }

  const unknownError =
    error instanceof Error ? error : new Error('An unexpected error occurred');

  if (env.NODE_ENV !== 'production') {
    console.error(unknownError);
  }

  res.status(500).json(
    buildErrorResponse(
      500,
      env.NODE_ENV === 'production'
        ? 'Internal server error'
        : unknownError.message
    )
  );
};
