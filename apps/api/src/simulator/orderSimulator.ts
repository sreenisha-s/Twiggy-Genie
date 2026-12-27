import { EventEmitter } from 'node:events';
import { prisma } from '../db/prisma.js';
import { env } from '../config/env.js';

const LIFECYCLE_STAGES = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
] as const;

const STAGE_NOTES: Record<string, string> = {
  ACCEPTED: 'Restaurant accepted your order.',
  PREPARING: 'Chef is freshly preparing your dishes.',
  OUT_FOR_DELIVERY: 'Delivery partner picked up your order and is on the way.',
  DELIVERED: 'Order delivered! Enjoy your meal.',
};

export const orderEvents = new EventEmitter();
orderEvents.setMaxListeners(100);

const activeTimers = new Map<string, NodeJS.Timeout>();

export function startOrderSimulation(orderId: string): void {
  if (activeTimers.has(orderId)) return;

  const tick = async () => {
    try {
      const order = await prisma.order.findUnique({ where: { id: orderId } });
      if (!order || order.status === 'CANCELLED' || order.status === 'DELIVERED') {
        stopOrderSimulation(orderId);
        return;
      }

      const currentIdx = LIFECYCLE_STAGES.indexOf(
        order.status as (typeof LIFECYCLE_STAGES)[number]
      );
      if (currentIdx === -1 || currentIdx >= LIFECYCLE_STAGES.length - 1) {
        stopOrderSimulation(orderId);
        return;
      }

      const nextStatus = LIFECYCLE_STAGES[currentIdx + 1];
      const updated = await prisma.$transaction(async (tx) => {
        const u = await tx.order.update({
          where: { id: orderId },
          data: { status: nextStatus },
          include: {
            restaurant: { select: { id: true, name: true, city: true, cuisine: true } },
            items: true,
            statusHistory: { orderBy: { createdAt: 'asc' } },
          },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId,
            status: nextStatus,
            note: STAGE_NOTES[nextStatus] ?? `Status updated to ${nextStatus}`,
          },
        });
        return u;
      });

      const fullOrder = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          restaurant: { select: { id: true, name: true, city: true, cuisine: true } },
          items: true,
          statusHistory: { orderBy: { createdAt: 'asc' } },
        },
      });

      orderEvents.emit(`order:${orderId}`, fullOrder ?? updated);
      orderEvents.emit(`user:${order.userId}`, fullOrder ?? updated);

      if (nextStatus === 'DELIVERED') {
        stopOrderSimulation(orderId);
      } else {
        const timer = setTimeout(tick, env.ORDER_SIMULATOR_INTERVAL_MS);
        activeTimers.set(orderId, timer);
      }
    } catch (err) {
      console.error(`[simulator] Error advancing order ${orderId}:`, err);
      stopOrderSimulation(orderId);
    }
  };

  const timer = setTimeout(tick, env.ORDER_SIMULATOR_INTERVAL_MS);
  activeTimers.set(orderId, timer);
}

export function stopOrderSimulation(orderId: string): void {
  const timer = activeTimers.get(orderId);
  if (timer) {
    clearTimeout(timer);
    activeTimers.delete(orderId);
  }
}
