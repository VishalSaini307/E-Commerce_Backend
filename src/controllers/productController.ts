import { Request, Response } from 'express';

import env from '../config/env';
import Product from '../models/Product';
import AppError from '../utils/AppError';
import asyncHandler from '../utils/asyncHandler';

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildSortValue = (sort: string | undefined) => {
  const allowedFields = new Set(['price', 'createdAt', 'name']);

  if (!sort) {
    return '-createdAt';
  }

  const parts = sort
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .filter((entry) => allowedFields.has(entry.replace('-', '')));

  return parts.length > 0 ? parts.join(' ') : '-createdAt';
};

const clampLimit = (limit: number) => Math.min(limit, env.MAX_PAGE_SIZE);

const recalculateRatings = (product: {
  ratings: Array<{ rating: number }>;
  reviewCount: number;
  averageRating: number;
}) => {
  product.reviewCount = product.ratings.length;
  product.averageRating =
    product.ratings.length === 0
      ? 0
      : Number(
          (
            product.ratings.reduce((sum, rating) => sum + rating.rating, 0) /
            product.ratings.length
          ).toFixed(1)
        );
};

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.create(req.body);

  res.status(201).json({
    message: 'Product created successfully',
    product,
  });
});

export const getProducts = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page ?? 1);
  const rawLimit = Number(req.query.limit ?? 10);
  const limit = clampLimit(rawLimit);
  const skip = (page - 1) * limit;

  const category =
    typeof req.query.category === 'string' && req.query.category.trim()
      ? req.query.category
          .split(',')
          .map((entry) => entry.trim())
          .filter(Boolean)
      : undefined;
  const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
  const search =
    typeof req.query.search === 'string' ? req.query.search.trim() : undefined;
  const sort = typeof req.query.sort === 'string' ? req.query.sort : undefined;

  const filters: Record<string, unknown> = {};

  if (category && category.length > 0) {
    filters.category = { $in: category };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filters.price = {};

    if (minPrice !== undefined) {
      (filters.price as Record<string, number>).$gte = minPrice;
    }

    if (maxPrice !== undefined) {
      (filters.price as Record<string, number>).$lte = maxPrice;
    }
  }

  if (search) {
    const safeSearch = new RegExp(escapeRegex(search), 'i');
    filters.$or = [{ name: safeSearch }, { description: safeSearch }];
  }

  const [products, total] = await Promise.all([
    Product.find(filters)
      .sort(buildSortValue(sort))
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filters),
  ]);

  res.status(200).json({
    count: products.length,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      hasNextPage: skip + products.length < total,
      hasPreviousPage: page > 1,
    },
    filters: {
      category: category ?? [],
      minPrice,
      maxPrice,
      search: search ?? null,
      sort: sort ?? '-createdAt',
    },
    products,
  });
});

export const getProductById = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.findById(req.params.id).populate(
    'ratings.user',
    'name email'
  );

  if (!product) {
    throw new AppError(404, 'Product not found');
  }

  res.status(200).json({
    product,
  });
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    returnDocument: 'after',
    runValidators: true,
  });

  if (!product) {
    throw new AppError(404, 'Product not found');
  }

  res.status(200).json({
    message: 'Product updated successfully',
    product,
  });
});

export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.findByIdAndDelete(req.params.id);

  if (!product) {
    throw new AppError(404, 'Product not found');
  }

  res.status(200).json({
    message: 'Product deleted successfully',
  });
});

export const addOrUpdateReview = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError(401, 'Authentication is required');
    }

    const { rating, comment } = req.body as { rating: number; comment?: string };
    const product = await Product.findById(req.params.id);

    if (!product) {
      throw new AppError(404, 'Product not found');
    }

    const existingReview = product.ratings.find(
      (review) => review.user.toString() === req.user?.id
    );

    if (existingReview) {
      existingReview.rating = rating;
      existingReview.comment = comment ?? '';
      existingReview.name = req.user.name;
    } else {
      product.ratings.push({
        user: req.user.id,
        name: req.user.name,
        rating,
        comment: comment ?? '',
      });
    }

    recalculateRatings(product);
    await product.save();

    res.status(200).json({
      message: 'Review saved successfully',
      product,
    });
  }
);
