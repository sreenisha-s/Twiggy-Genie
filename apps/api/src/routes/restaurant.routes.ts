import { Router } from 'express';
import { calculateDeliveryEta, searchRestaurantsQuerySchema } from '@twiggy/shared';
import { prisma } from '../db/prisma.js';
import { env } from '../config/env.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { optionalAuth } from './auth.routes.js';
import {
  sanitizeUntrustedRestaurantDescription,
  validateAllergens,
  validateDiet,
} from '../safety/index.js';
import { getMenuForUser, searchRestaurantsForUser } from '../services/commerce.service.js';

export const restaurantRouter = Router();

restaurantRouter.get(
  '/restaurants',
  optionalAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = searchRestaurantsQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({
          error: 'VALIDATION_ERROR',
          message: 'Invalid restaurant search query.',
          details: parsed.error.flatten(),
        });
        return;
      }

      const q = parsed.data;

      if (req.user) {
        const results = await searchRestaurantsForUser(req.user.userId, {
          city: q.city,
          cuisine: q.cuisine,
          q: q.q,
          maxPrice: q.maxPrice,
          minRating: q.minRating,
          minSpice: q.minSpice,
          maxSpice: q.maxSpice,
          maxEta: q.maxEta,
          onlyOpen: q.onlyOpen ?? false,
          priceBand: q.priceBand,
        });
        res.json({ restaurants: results, count: results.length });
        return;
      }

      // Public browse mode (landing page / unauthenticated explore)
      const restaurants = await prisma.restaurant.findMany({
        where: {
          ...(q.city ? { city: { equals: q.city, mode: 'insensitive' } } : {}),
          ...(q.cuisine ? { cuisine: { contains: q.cuisine, mode: 'insensitive' } } : {}),
          ...(q.minRating !== undefined ? { rating: { gte: q.minRating } } : {}),
          ...(q.priceBand !== undefined ? { priceBand: q.priceBand } : {}),
          ...(q.onlyOpen ? { isOpen: true } : {}),
          ...(q.q
            ? {
                OR: [
                  { name: { contains: q.q, mode: 'insensitive' } },
                  { cuisine: { contains: q.q, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        include: {
          dishes: {
            take: 1,
            orderBy: { rating: 'desc' },
            select: { id: true, name: true },
          },
        },
        orderBy: { rating: 'desc' },
      });

      const mapped = restaurants.map((r) => {
        const { safeSummary } = sanitizeUntrustedRestaurantDescription(r.description);
        const eta = calculateDeliveryEta({
          prepMinutes: 15,
          restaurantLat: r.lat,
          restaurantLng: r.lng,
          city: r.city,
          travelSpeedKmph: env.TRAVEL_SPEED_KMPH,
          baseDispatchMinutes: env.BASE_DISPATCH_MINUTES,
        });
        const topDish = r.dishes[0] ?? null;
        return {
          ...r,
          dishes: undefined,
          topDish,
          description: safeSummary,
          etaMinutes: eta.etaMinutes,
          usedDemoLocation: eta.usedDemoLocation,
        };
      });

      res.json({ restaurants: mapped, count: mapped.length });
    } catch (err) {
      next(err);
    }
  }
);

restaurantRouter.get(
  '/restaurants/:id',
  optionalAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const restaurantId = String(req.params.id);
      if (req.user) {
        const menu = await getMenuForUser(req.user.userId, restaurantId);
        res.json(menu);
        return;
      }

      const restaurant = await prisma.restaurant.findUnique({
        where: { id: restaurantId },
        include: { dishes: { orderBy: { id: 'asc' } } },
      });

      if (!restaurant) {
        res.status(404).json({
          error: 'RESTAURANT_NOT_FOUND',
          message: `Restaurant ${restaurantId} not found.`,
        });
        return;
      }

      const { safeSummary } = sanitizeUntrustedRestaurantDescription(restaurant.description);
      res.json({
        restaurant: { ...restaurant, description: safeSummary, dishes: undefined },
        dishes: restaurant.dishes,
      });
    } catch (err) {
      next(err);
    }
  }
);

restaurantRouter.get(
  '/restaurants/:id/menu',
  optionalAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const restaurantId = String(req.params.id);
      if (req.user) {
        const menu = await getMenuForUser(req.user.userId, restaurantId);
        res.json(menu);
        return;
      }

      const restaurant = await prisma.restaurant.findUnique({
        where: { id: restaurantId },
        include: { dishes: { orderBy: { id: 'asc' } } },
      });

      if (!restaurant) {
        res.status(404).json({
          error: 'RESTAURANT_NOT_FOUND',
          message: `Restaurant ${restaurantId} not found.`,
        });
        return;
      }

      const { safeSummary } = sanitizeUntrustedRestaurantDescription(restaurant.description);
      res.json({
        restaurant: {
          id: restaurant.id,
          name: restaurant.name,
          city: restaurant.city,
          cuisine: restaurant.cuisine,
          description: safeSummary,
          rating: restaurant.rating,
          openHours: restaurant.openHours,
          isOpen: restaurant.isOpen,
          priceBand: restaurant.priceBand,
        },
        dishes: restaurant.dishes,
      });
    } catch (err) {
      next(err);
    }
  }
);

restaurantRouter.get('/dishes', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const city = typeof req.query.city === 'string' ? req.query.city : undefined;
    const cuisine = typeof req.query.cuisine === 'string' ? req.query.cuisine : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const limit = Math.min(Number(req.query.limit ?? 24) || 24, 100);
    const diet = typeof req.query.diet === 'string' ? req.query.diet : undefined;

    const dishes = await prisma.dish.findMany({
      where: {
        ...(q ? { name: { contains: q, mode: 'insensitive' } } : {}),
        restaurant: {
          isOpen: true,
          ...(city ? { city: { equals: city, mode: 'insensitive' } } : {}),
          ...(cuisine ? { cuisine: { equals: cuisine, mode: 'insensitive' } } : {}),
        },
      },
      include: {
        restaurant: {
          select: { id: true, name: true, city: true, cuisine: true, isOpen: true, rating: true },
        },
      },
      orderBy: { rating: 'desc' },
      take: limit,
    });

    const filtered = diet
      ? dishes.filter((d) => validateDiet(d, diet).valid)
      : dishes;

    res.json({ dishes: filtered, count: filtered.length });
  } catch (err) {
    next(err);
  }
});

restaurantRouter.get('/dishes/:id', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const dishId = String(req.params.id);
    const dish = await prisma.dish.findUnique({
      where: { id: dishId },
      include: { restaurant: true },
    });

    if (!dish) {
      res.status(404).json({ error: 'DISH_NOT_FOUND', message: `Dish ${dishId} not found.` });
      return;
    }

    let safeForUser: boolean | undefined;
    let safetyReason: string | undefined;

    if (req.user) {
      const profile = await prisma.userProfile.findUnique({
        where: { userId: req.user.userId },
      });
      if (profile) {
        const dCheck = validateDiet(dish, profile.diet);
        const aCheck = validateAllergens(dish, profile.allergens);
        safeForUser = dCheck.valid && aCheck.valid;
        safetyReason = !dCheck.valid ? dCheck.reason : !aCheck.valid ? aCheck.reason : undefined;
      }
    }

    res.json({
      dish: {
        ...dish,
        safeForUser,
        safetyReason,
      },
    });
  } catch (err) {
    next(err);
  }
});
