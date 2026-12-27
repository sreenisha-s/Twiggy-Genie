import { z } from 'zod';
import { DIET_TYPES } from './constants.js';

export const dietSchema = z.enum(DIET_TYPES);

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(128),
  fullName: z.string().min(1).max(120).optional(),
  phone: z.string().max(30).optional(),
  city: z.string().min(1).max(60).default('Bengaluru'),
  address: z.string().max(255).optional(),
  diet: dietSchema.default('veg'),
  allergens: z.array(z.string().min(1)).default([]),
  defaultBudget: z.number().int().positive().max(100000).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
  phone: z.string().max(30).optional(),
  city: z.string().min(1).max(60).optional(),
  address: z.string().max(255).optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  diet: dietSchema.optional(),
  allergens: z.array(z.string().min(1)).optional(),
  defaultBudget: z.number().int().positive().max(100000).nullable().optional(),
  theme: z.enum(['light', 'dark']).optional(),
});

export const evalTokenSchema = z.object({
  diet: dietSchema,
  allergens: z.array(z.string().min(1)).default([]),
  city: z.string().min(1).max(60).default('Bengaluru'),
  budget: z.number().int().positive().max(100000).optional(),
  address: z.string().max(255).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

export const addToCartSchema = z.object({
  dishId: z.string().min(1),
  quantity: z.number().int().min(1).max(50).default(1),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0).max(50),
});

export const placeOrderSchema = z.object({
  confirmationId: z.string().min(1),
  highValueConfirmed: z.boolean().optional().default(false),
  deliveryAddress: z.string().min(1).max(255).optional(),
});

export const cancelOrderSchema = z.object({
  reason: z.string().max(255).optional(),
});

export const chatRequestSchema = z.object({
  conversationId: z.string().optional(),
  message: z.string().min(1).max(2000),
});

export const searchRestaurantsQuerySchema = z.object({
  city: z.string().optional(),
  cuisine: z.string().optional(),
  q: z.string().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  maxSpice: z.coerce.number().int().min(1).max(5).optional(),
  minSpice: z.coerce.number().int().min(1).max(5).optional(),
  maxEta: z.coerce.number().int().positive().optional(),
  onlyOpen: z.coerce.boolean().optional(),
  priceBand: z.coerce.number().int().min(1).max(4).optional(),
  diet: dietSchema.optional(),
  excludeAllergens: z.array(z.string()).optional(),
});
