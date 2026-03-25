import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid resource id');

const shippingAddressSchema = z.object({
  line1: z.string().trim().min(1).max(120),
  line2: z.string().trim().max(120).optional(),
  city: z.string().trim().min(1).max(80),
  state: z.string().trim().max(80).optional(),
  postalCode: z.string().trim().min(1).max(20),
  country: z.string().trim().min(1).max(80),
});

export const createOrderSchema = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          productId: objectIdSchema,
          quantity: z.number().int().positive(),
        })
      )
      .min(1),
    shippingAddress: shippingAddressSchema,
    paymentMethod: z.enum(['cod', 'card', 'upi']).optional(),
  }),
});

export const orderIdSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
});

export const updateOrderStatusSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    status: z.enum(['pending', 'paid', 'shipped', 'delivered', 'cancelled']),
  }),
});

export const getAllOrdersSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().optional(),
    status: z
      .enum(['pending', 'paid', 'shipped', 'delivered', 'cancelled'])
      .optional(),
  }),
});
