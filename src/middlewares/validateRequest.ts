import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

const overwriteMutableRecord = (
  target: Record<string, unknown>,
  source: Record<string, unknown>
) => {
  Object.keys(target).forEach((key) => {
    delete target[key];
  });

  Object.assign(target, source);
};

export const validateRequest =
  (
    schema: z.ZodType<{
      body?: unknown;
      params?: unknown;
      query?: unknown;
    }>
  ) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query,
    });

    if (!result.success) {
      next(result.error);
      return;
    }

    if (result.data.body !== undefined) {
      req.body = result.data.body;
    }

    if (result.data.params !== undefined) {
      req.params = result.data.params as Request['params'];
    }

    if (result.data.query !== undefined) {
      overwriteMutableRecord(
        req.query as Record<string, unknown>,
        result.data.query as Record<string, unknown>
      );
    }

    next();
  };
