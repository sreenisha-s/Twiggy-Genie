import { Router } from 'express';
import { cancelOrderSchema, placeOrderSchema } from '@twiggy/shared';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import {
  cancelOrderForUser,
  getOrderForUser,
  listOrdersForUser,
  placeOrderForUser,
  previewOrderForUser,
} from '../services/commerce.service.js';
import {
  orderEvents,
  startOrderSimulation,
  stopOrderSimulation,
} from '../simulator/orderSimulator.js';

export const orderRouter = Router();

orderRouter.use(requireAuth);

orderRouter.post('/orders/preview', async (req: AuthenticatedRequest, res, next) => {
  try {
    const deliveryAddress =
      typeof req.body?.deliveryAddress === 'string' ? req.body.deliveryAddress : undefined;
    const preview = await previewOrderForUser(req.user!.userId, deliveryAddress);
    res.json({ preview });
  } catch (err) {
    next(err);
  }
});

orderRouter.post('/orders', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = placeOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid order placement payload.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const order = await placeOrderForUser(
      req.user!.userId,
      parsed.data.confirmationId,
      parsed.data.highValueConfirmed,
      parsed.data.deliveryAddress
    );

    startOrderSimulation(order.id);
    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

orderRouter.get('/orders', async (req: AuthenticatedRequest, res, next) => {
  try {
    const orders = await listOrdersForUser(req.user!.userId);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

orderRouter.get('/orders/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const order = await getOrderForUser(req.user!.userId, String(req.params.id));
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

orderRouter.get('/orders/:id/stream', async (req: AuthenticatedRequest, res, next) => {
  try {
    const orderId = String(req.params.id);
    const order = await getOrderForUser(req.user!.userId, orderId);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (payload: unknown) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    sendEvent({ type: 'snapshot', order });

    const onUpdate = (updatedOrder: unknown) => {
      sendEvent({ type: 'update', order: updatedOrder });
    };

    const channel = `order:${orderId}`;
    orderEvents.on(channel, onUpdate);

    const heartbeat = setInterval(() => {
      res.write(': heartbeat\n\n');
    }, 15000);

    req.on('close', () => {
      clearInterval(heartbeat);
      orderEvents.off(channel, onUpdate);
    });
  } catch (err) {
    next(err);
  }
});

orderRouter.post('/orders/:id/cancel', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = cancelOrderSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Invalid cancel payload.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const orderId = String(req.params.id);
    const order = await cancelOrderForUser(
      req.user!.userId,
      orderId,
      parsed.data.reason
    );
    stopOrderSimulation(orderId);
    orderEvents.emit(`order:${orderId}`, order);
    res.json({ order });
  } catch (err) {
    next(err);
  }
});
