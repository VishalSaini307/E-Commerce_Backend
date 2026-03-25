import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid resource id');

const imageSchema = z.string().trim().min(1).max(300);

const baseProductSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(2000),
  price: z.number().nonnegative(),
  category: z.string().trim().min(2).max(80),
  stock: z.number().int().nonnegative(),
  images: z.array(imageSchema).max(10).optional(),
});

export const createProductSchema = z.object({
  body: baseProductSchema,
});

export const updateProductSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: baseProductSchema.partial().refine(
    (value) => Object.keys(value).length > 0,
    'At least one product field must be provided'
  ),
});

export const getProductsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().optional(),
    category: z.string().trim().optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    sort: z.string().trim().optional(),
    search: z.string().trim().max(120).optional(),
  }),
});

export const getProductByIdSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
});

export const reviewSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().max(1000).optional(),
  }),
});
