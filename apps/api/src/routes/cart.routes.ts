import { Router } from 'express';
import { addToCartSchema, updateCartItemSchema } from '@twiggy/shared';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import {
  addDishToCart,
  clearCart,
  getOrCreateCart,
  removeCartItem,
  updateCartItemQuantity,
} from '../services/commerce.service.js';

export const cartRouter = Router();

cartRouter.use(requireAuth);

cartRouter.get('/cart', async (req: AuthenticatedRequest, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user!.userId);
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

cartRouter.post('/cart/items', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = addToCartSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid cart item payload.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const cart = await addDishToCart(
      req.user!.userId,
      parsed.data.dishId,
      parsed.data.quantity
    );
    res.status(201).json({ cart });
  } catch (err) {
    next(err);
  }
});

cartRouter.put('/cart/items/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = updateCartItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid quantity payload.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const cart = await updateCartItemQuantity(
      req.user!.userId,
      String(req.params.id),
      parsed.data.quantity
    );
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

cartRouter.delete('/cart/items/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const cart = await removeCartItem(req.user!.userId, String(req.params.id));
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

cartRouter.delete('/cart', async (req: AuthenticatedRequest, res, next) => {
  try {
    const cart = await clearCart(req.user!.userId);
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});
