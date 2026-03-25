import { Request, Response } from 'express';

import Order from '../models/Order';
import Product from '../models/Product';
import AppError from '../utils/AppError';
import asyncHandler from '../utils/asyncHandler';

export const createOrder = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication is required');
  }

  const { items, shippingAddress, paymentMethod } = req.body as {
    items: Array<{ productId: string; quantity: number }>;
    shippingAddress: Record<string, string>;
    paymentMethod?: 'cod' | 'card' | 'upi';
  };

  const productIds = items.map((item) => item.productId);
  const products = await Product.find({
    _id: { $in: productIds },
  });

  if (products.length !== productIds.length) {
    throw new AppError(400, 'One or more ordered products were not found');
  }

  const productMap = new Map(products.map((product) => [product.id, product]));
  let totalAmount = 0;

  const orderItems = items.map((item) => {
    const product = productMap.get(item.productId);

    if (!product) {
      throw new AppError(400, 'A selected product is no longer available');
    }

    if (product.stock < item.quantity) {
      throw new AppError(400, `Insufficient stock for product: ${product.name}`);
    }

    totalAmount += product.price * item.quantity;

    return {
      product: product._id,
      name: product.name,
      price: product.price,
      quantity: item.quantity,
      image: product.images[0] ?? '',
    };
  });

  await Product.bulkWrite(
    items.map((item) => ({
      updateOne: {
        filter: { _id: item.productId },
        update: { $inc: { stock: -item.quantity } },
      },
    }))
  );

  const order = await Order.create({
    user: req.user.id,
    items: orderItems,
    shippingAddress,
    paymentMethod: paymentMethod ?? 'cod',
    totalAmount,
  });

  res.status(201).json({
    message: 'Order created successfully',
    order,
  });
});

export const getMyOrders = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication is required');
  }

  const orders = await Order.find({ user: req.user.id })
    .sort({ createdAt: -1 })
    .populate('items.product', 'name price category images');

  res.status(200).json({
    count: orders.length,
    orders,
  });
});

export const getAllOrders = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;

  const filters = status ? { status } : {};
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find(filters)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'name email role')
      .populate('items.product', 'name price'),
    Order.countDocuments(filters),
  ]);

  res.status(200).json({
    count: orders.length,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
    orders,
  });
});

export const getOrderById = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, 'Authentication is required');
  }

  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new AppError(404, 'Order not found');
  }

  if (req.user.role !== 'admin' && order.user.toString() !== req.user.id) {
    throw new AppError(403, 'You are not allowed to view this order');
  }

  await order.populate('items.product', 'name price category images');
  await order.populate('user', 'name email role');

  res.status(200).json({
    order,
  });
});

export const updateOrderStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const { status } = req.body as {
      status: 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';
    };

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { returnDocument: 'after', runValidators: true }
    ).populate('user', 'name email role');

    if (!order) {
      throw new AppError(404, 'Order not found');
    }

    res.status(200).json({
      message: 'Order status updated successfully',
      order,
    });
  }
);
