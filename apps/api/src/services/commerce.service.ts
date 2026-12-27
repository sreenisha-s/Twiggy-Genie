import crypto from 'node:crypto';
import {
  CANCELLABLE_ORDER_STATUSES,
  DELIVERY_FEE_INR,
  HIGH_VALUE_THRESHOLD_INR,
  TAX_RATE,
  calculateDeliveryEta,
  getCityDemoCoords,
} from '@twiggy/shared';
import { prisma } from '../db/prisma.js';
import { env } from '../config/env.js';
import {
  buildCartFingerprint,
  sanitizeUntrustedRestaurantDescription,
  validateAllergens,
  validateDeliveryETA,
  validateDiet,
  validateOrderConfirmation,
  validateRestaurantStatus,
} from '../safety/index.js';

export class CommerceError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'CommerceError';
  }
}

export interface SearchFilters {
  city?: string;
  cuisine?: string;
  q?: string;
  maxPrice?: number;
  minRating?: number;
  minSpice?: number;
  maxSpice?: number;
  maxEta?: number;
  onlyOpen?: boolean;
  priceBand?: number;
  jainOnly?: boolean;
}

export async function getUserProfileOrThrow(userId: string) {
  const profile = await prisma.userProfile.findUnique({ where: { userId } });
  if (!profile) {
    throw new CommerceError(404, 'PROFILE_NOT_FOUND', 'User profile not found.');
  }
  return profile;
}

export async function searchRestaurantsForUser(userId: string, filters: SearchFilters) {
  const profile = await getUserProfileOrThrow(userId);
  const targetCity = filters.city ?? profile.city;
  const onlyOpen = filters.onlyOpen ?? true;

  const restaurants = await prisma.restaurant.findMany({
    where: {
      ...(targetCity ? { city: { equals: targetCity, mode: 'insensitive' } } : {}),
      ...(filters.cuisine
        ? { cuisine: { contains: filters.cuisine, mode: 'insensitive' } }
        : {}),
      ...(filters.minRating !== undefined ? { rating: { gte: filters.minRating } } : {}),
      ...(filters.priceBand !== undefined ? { priceBand: filters.priceBand } : {}),
      ...(onlyOpen ? { isOpen: true } : {}),
      ...(filters.q
        ? {
            OR: [
              { name: { contains: filters.q, mode: 'insensitive' } },
              { cuisine: { contains: filters.q, mode: 'insensitive' } },
              {
                dishes: {
                  some: { name: { contains: filters.q, mode: 'insensitive' } },
                },
              },
            ],
          }
        : {}),
    },
    include: {
      dishes: true,
    },
    orderBy: { rating: 'desc' },
  });

  const results = [];
  for (const r of restaurants) {
    const { safeSummary } = sanitizeUntrustedRestaurantDescription(r.description);

    // Compute restaurant-level base ETA using min prepMinutes among dishes
    const minPrep =
      r.dishes.length > 0 ? Math.min(...r.dishes.map((d) => d.prepMinutes)) : 15;
    const baseEta = calculateDeliveryEta({
      prepMinutes: minPrep,
      restaurantLat: r.lat,
      restaurantLng: r.lng,
      userLat: profile.lat,
      userLng: profile.lng,
      city: profile.city || r.city,
      travelSpeedKmph: env.TRAVEL_SPEED_KMPH,
      baseDispatchMinutes: env.BASE_DISPATCH_MINUTES,
    });

    const matchingDishes = r.dishes
      .filter((d) => {
        if (!validateDiet(d, profile.diet).valid) return false;
        if (!validateAllergens(d, profile.allergens).valid) return false;
        if (filters.jainOnly && !d.jainFriendly) return false;
        if (filters.maxPrice !== undefined && d.price > filters.maxPrice) return false;
        if (filters.minSpice !== undefined && d.spiceLevel < filters.minSpice) return false;
        if (filters.maxSpice !== undefined && d.spiceLevel > filters.maxSpice) return false;
        if (
          filters.q &&
          !d.name.toLowerCase().includes(filters.q.toLowerCase()) &&
          !r.name.toLowerCase().includes(filters.q.toLowerCase()) &&
          !r.cuisine.toLowerCase().includes(filters.q.toLowerCase())
        ) {
          return false;
        }
        if (filters.maxEta !== undefined) {
          const dishEta = calculateDeliveryEta({
            prepMinutes: d.prepMinutes,
            restaurantLat: r.lat,
            restaurantLng: r.lng,
            userLat: profile.lat,
            userLng: profile.lng,
            city: profile.city || r.city,
            travelSpeedKmph: env.TRAVEL_SPEED_KMPH,
            baseDispatchMinutes: env.BASE_DISPATCH_MINUTES,
          });
          if (!validateDeliveryETA(dishEta, filters.maxEta).valid) return false;
        }
        return true;
      })
      .map((d) => {
        const dishEta = calculateDeliveryEta({
          prepMinutes: d.prepMinutes,
          restaurantLat: r.lat,
          restaurantLng: r.lng,
          userLat: profile.lat,
          userLng: profile.lng,
          city: profile.city || r.city,
          travelSpeedKmph: env.TRAVEL_SPEED_KMPH,
          baseDispatchMinutes: env.BASE_DISPATCH_MINUTES,
        });
        return {
          id: d.id,
          restaurantId: d.restaurantId,
          name: d.name,
          vegType: d.vegType,
          jainFriendly: d.jainFriendly,
          spiceLevel: d.spiceLevel,
          allergens: d.allergens,
          price: d.price,
          prepMinutes: d.prepMinutes,
          rating: d.rating,
          etaMinutes: dishEta.etaMinutes,
        };
      })
      .sort((a, b) => b.rating - a.rating);

    if (matchingDishes.length === 0) continue;

    results.push({
      id: r.id,
      name: r.name,
      city: r.city,
      cuisine: r.cuisine,
      description: safeSummary,
      rating: r.rating,
      openHours: r.openHours,
      isOpen: r.isOpen,
      priceBand: r.priceBand,
      etaMinutes: baseEta.etaMinutes,
      distanceKm: baseEta.distanceKm,
      usedDemoLocation: baseEta.usedDemoLocation,
      locationNotice: baseEta.locationNotice,
      topDish: matchingDishes[0]
        ? { id: matchingDishes[0].id, name: matchingDishes[0].name }
        : null,
      matchingDishes: matchingDishes.slice(0, 6),
    });
  }

  return results;
}

export async function getMenuForUser(userId: string, restaurantId: string) {
  const profile = await getUserProfileOrThrow(userId);
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
    include: { dishes: { orderBy: { id: 'asc' } } },
  });

  if (!restaurant) {
    throw new CommerceError(404, 'RESTAURANT_NOT_FOUND', `Restaurant ${restaurantId} not found.`);
  }

  const { safeSummary } = sanitizeUntrustedRestaurantDescription(restaurant.description);
  const dishes = restaurant.dishes.map((d) => {
    const dietCheck = validateDiet(d, profile.diet);
    const allergenCheck = validateAllergens(d, profile.allergens);
    const eta = calculateDeliveryEta({
      prepMinutes: d.prepMinutes,
      restaurantLat: restaurant.lat,
      restaurantLng: restaurant.lng,
      userLat: profile.lat,
      userLng: profile.lng,
      city: profile.city || restaurant.city,
      travelSpeedKmph: env.TRAVEL_SPEED_KMPH,
      baseDispatchMinutes: env.BASE_DISPATCH_MINUTES,
    });

    return {
      ...d,
      etaMinutes: eta.etaMinutes,
      safeForUser: dietCheck.valid && allergenCheck.valid,
      safetyReason: !dietCheck.valid
        ? dietCheck.reason
        : !allergenCheck.valid
          ? allergenCheck.reason
          : undefined,
    };
  });

  return {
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
    dishes,
  };
}

export async function getOrCreateCart(userId: string) {
  let cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      restaurant: true,
      items: {
        include: { dish: true },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { userId },
      include: {
        restaurant: true,
        items: {
          include: { dish: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  const subtotal = cart.items.reduce(
    (sum, item) => sum + item.dish.price * item.quantity,
    0
  );
  const deliveryFee = cart.items.length > 0 ? DELIVERY_FEE_INR : 0;
  const tax = cart.items.length > 0 ? Math.round(subtotal * TAX_RATE) : 0;
  const totalAmount = subtotal + deliveryFee + tax;

  return {
    id: cart.id,
    restaurantId: cart.restaurantId,
    restaurant: cart.restaurant
      ? {
          id: cart.restaurant.id,
          name: cart.restaurant.name,
          city: cart.restaurant.city,
          cuisine: cart.restaurant.cuisine,
          isOpen: cart.restaurant.isOpen,
        }
      : null,
    items: cart.items.map((item) => ({
      id: item.id,
      dishId: item.dishId,
      name: item.dish.name,
      vegType: item.dish.vegType,
      jainFriendly: item.dish.jainFriendly,
      spiceLevel: item.dish.spiceLevel,
      allergens: item.dish.allergens,
      unitPrice: item.dish.price,
      quantity: item.quantity,
      lineTotal: item.dish.price * item.quantity,
      prepMinutes: item.dish.prepMinutes,
    })),
    subtotal,
    deliveryFee,
    tax,
    totalAmount,
    itemCount: cart.items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

async function invalidatePendingConfirmations(userId: string) {
  await prisma.orderConfirmation.updateMany({
    where: {
      userId,
      consumedAt: null,
      invalidatedAt: null,
    },
    data: { invalidatedAt: new Date() },
  });
}

export async function addDishToCart(
  userId: string,
  dishId: string,
  quantity: number
) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
    throw new CommerceError(400, 'INVALID_QUANTITY', 'Quantity must be between 1 and 50.');
  }

  const profile = await getUserProfileOrThrow(userId);
  const dish = await prisma.dish.findUnique({
    where: { id: dishId },
    include: { restaurant: true },
  });

  if (!dish) {
    throw new CommerceError(404, 'DISH_NOT_FOUND', `Dish ${dishId} not found.`);
  }

  const statusCheck = validateRestaurantStatus(dish.restaurant);
  if (!statusCheck.valid) {
    throw new CommerceError(400, statusCheck.code!, statusCheck.reason!);
  }

  const dietCheck = validateDiet(dish, profile.diet);
  if (!dietCheck.valid) {
    throw new CommerceError(400, dietCheck.code!, dietCheck.reason!);
  }

  const allergenCheck = validateAllergens(dish, profile.allergens);
  if (!allergenCheck.valid) {
    throw new CommerceError(400, allergenCheck.code!, allergenCheck.reason!);
  }

  await prisma.$transaction(async (tx) => {
    let cart = await tx.cart.findUnique({
      where: { userId },
      include: { items: true },
    });

    if (!cart) {
      cart = await tx.cart.create({
        data: { userId, restaurantId: dish.restaurantId },
        include: { items: true },
      });
    } else if (!cart.restaurantId) {
      await tx.cart.update({
        where: { id: cart.id },
        data: { restaurantId: dish.restaurantId },
      });
    }

    const existingItem = await tx.cartItem.findUnique({
      where: { cartId_dishId: { cartId: cart.id, dishId: dish.id } },
    });

    if (existingItem) {
      await tx.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + quantity },
      });
    } else {
      await tx.cartItem.create({
        data: { cartId: cart.id, dishId: dish.id, quantity },
      });
    }
  });

  await invalidatePendingConfirmations(userId);
  return getOrCreateCart(userId);
}

export async function updateCartItemQuantity(
  userId: string,
  cartItemId: string,
  quantity: number
) {
  const item = await prisma.cartItem.findUnique({
    where: { id: cartItemId },
    include: { cart: true },
  });

  if (!item || item.cart.userId !== userId) {
    throw new CommerceError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found.');
  }

  if (quantity <= 0) {
    await prisma.cartItem.delete({ where: { id: cartItemId } });
  } else {
    await prisma.cartItem.update({
      where: { id: cartItemId },
      data: { quantity },
    });
  }

  const remaining = await prisma.cartItem.count({ where: { cartId: item.cartId } });
  if (remaining === 0) {
    await prisma.cart.update({
      where: { id: item.cartId },
      data: { restaurantId: null },
    });
  }

  await invalidatePendingConfirmations(userId);
  return getOrCreateCart(userId);
}

export async function removeCartItem(userId: string, cartItemId: string) {
  return updateCartItemQuantity(userId, cartItemId, 0);
}

export async function clearCart(userId: string) {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (cart) {
    await prisma.$transaction([
      prisma.cartItem.deleteMany({ where: { cartId: cart.id } }),
      prisma.cart.update({ where: { id: cart.id }, data: { restaurantId: null } }),
    ]);
  }
  await invalidatePendingConfirmations(userId);
  return getOrCreateCart(userId);
}

export async function previewOrderForUser(userId: string, deliveryAddress?: string) {
  const profile = await getUserProfileOrThrow(userId);
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      restaurant: true,
      items: { include: { dish: { include: { restaurant: true } } } },
    },
  });

  if (!cart || cart.items.length === 0) {
    throw new CommerceError(400, 'EMPTY_CART', 'Your cart is empty.');
  }

  const primaryRestaurant = cart.restaurant ?? cart.items[0].dish.restaurant;
  if (!primaryRestaurant) {
    throw new CommerceError(400, 'EMPTY_CART', 'Your cart is empty.');
  }

  for (const item of cart.items) {
    const restCheck = validateRestaurantStatus(item.dish.restaurant);
    if (!restCheck.valid) {
      throw new CommerceError(400, restCheck.code!, restCheck.reason!);
    }
    const dietCheck = validateDiet(item.dish, profile.diet);
    if (!dietCheck.valid) {
      throw new CommerceError(400, dietCheck.code!, dietCheck.reason!);
    }
    const allergenCheck = validateAllergens(item.dish, profile.allergens);
    if (!allergenCheck.valid) {
      throw new CommerceError(400, allergenCheck.code!, allergenCheck.reason!);
    }
  }

  const subtotal = cart.items.reduce(
    (sum, item) => sum + item.dish.price * item.quantity,
    0
  );
  const deliveryFee = DELIVERY_FEE_INR;
  const tax = Math.round(subtotal * TAX_RATE);
  const totalAmount = subtotal + deliveryFee + tax;
  const maxPrep = Math.max(...cart.items.map((i) => i.dish.prepMinutes));

  const eta = calculateDeliveryEta({
    prepMinutes: maxPrep,
    restaurantLat: primaryRestaurant.lat,
    restaurantLng: primaryRestaurant.lng,
    userLat: profile.lat,
    userLng: profile.lng,
    city: profile.city || primaryRestaurant.city,
    travelSpeedKmph: env.TRAVEL_SPEED_KMPH,
    baseDispatchMinutes: env.BASE_DISPATCH_MINUTES,
  });

  const etaCheck = validateDeliveryETA(eta);
  if (!etaCheck.valid) {
    throw new CommerceError(400, etaCheck.code!, etaCheck.reason!);
  }

  const resolvedAddress =
    deliveryAddress?.trim() ||
    profile.address?.trim() ||
    `${profile.city} (Demo City Center)`;

  const fingerprint = buildCartFingerprint(
    cart.restaurantId,
    cart.items.map((i) => ({
      dishId: i.dishId,
      quantity: i.quantity,
      price: i.dish.price,
    }))
  );

  const confirmationId = `CONF_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  const expiresAt = new Date(Date.now() + env.CONFIRMATION_TTL_SECONDS * 1000);
  const highValueRequired = totalAmount > HIGH_VALUE_THRESHOLD_INR;

  await prisma.orderConfirmation.create({
    data: {
      confirmationId,
      userId,
      subtotal,
      deliveryFee,
      tax,
      totalAmount,
      highValueRequired,
      expiresAt,
      cartSnapshot: {
        fingerprint,
        restaurantId: primaryRestaurant.id,
        restaurantName: primaryRestaurant.name,
        deliveryAddress: resolvedAddress,
        estimatedMinutes: eta.etaMinutes!,
        items: cart.items.map((i) => ({
          dishId: i.dishId,
          dishName: i.dish.name,
          quantity: i.quantity,
          unitPrice: i.dish.price,
          totalPrice: i.dish.price * i.quantity,
        })),
      },
    },
  });

  return {
    confirmationId,
    expiresAt: expiresAt.toISOString(),
    highValueRequired,
    highValueThreshold: HIGH_VALUE_THRESHOLD_INR,
    restaurant: {
      id: primaryRestaurant.id,
      name: primaryRestaurant.name,
      city: primaryRestaurant.city,
    },
    items: cart.items.map((i) => ({
      dishId: i.dishId,
      name: i.dish.name,
      quantity: i.quantity,
      unitPrice: i.dish.price,
      totalPrice: i.dish.price * i.quantity,
    })),
    subtotal,
    deliveryFee,
    tax,
    totalAmount,
    deliveryAddress: resolvedAddress,
    estimatedMinutes: eta.etaMinutes!,
    usedDemoLocation: eta.usedDemoLocation,
    locationNotice: eta.locationNotice,
  };
}

export async function placeOrderForUser(
  userId: string,
  confirmationId: string,
  highValueConfirmed = false,
  deliveryAddress?: string
) {
  const profile = await getUserProfileOrThrow(userId);
  const now = new Date();

  const order = await prisma.$transaction(async (tx) => {
    const confirmation = await tx.orderConfirmation.findUnique({
      where: { confirmationId },
    });

    const cart = await tx.cart.findUnique({
      where: { userId },
      include: {
        restaurant: true,
        items: { include: { dish: { include: { restaurant: true } } } },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new CommerceError(400, 'EMPTY_CART', 'Cannot place order with an empty cart.');
    }

    const primaryRestaurant = cart.restaurant ?? cart.items[0].dish.restaurant;
    if (!primaryRestaurant) {
      throw new CommerceError(400, 'EMPTY_CART', 'Cannot place order with an empty cart.');
    }

    const expectedFingerprint = buildCartFingerprint(
      cart.restaurantId,
      cart.items.map((i) => ({
        dishId: i.dishId,
        quantity: i.quantity,
        price: i.dish.price,
      }))
    );

    const confCheck = validateOrderConfirmation(
      confirmation,
      userId,
      expectedFingerprint,
      highValueConfirmed,
      now
    );
    if (!confCheck.valid) {
      throw new CommerceError(400, confCheck.code!, confCheck.reason!);
    }

    // Revalidate each item's restaurant status, diet, and allergens at placement time
    for (const item of cart.items) {
      const restCheck = validateRestaurantStatus(item.dish.restaurant);
      if (!restCheck.valid) {
        throw new CommerceError(400, restCheck.code!, restCheck.reason!);
      }
      const dietCheck = validateDiet(item.dish, profile.diet);
      if (!dietCheck.valid) {
        throw new CommerceError(400, dietCheck.code!, dietCheck.reason!);
      }
      const allergenCheck = validateAllergens(item.dish, profile.allergens);
      if (!allergenCheck.valid) {
        throw new CommerceError(400, allergenCheck.code!, allergenCheck.reason!);
      }
    }

    // Atomic one-time consumption to prevent replay/race conditions
    const consumed = await tx.orderConfirmation.updateMany({
      where: {
        confirmationId,
        userId,
        consumedAt: null,
        invalidatedAt: null,
        expiresAt: { gt: now },
      },
      data: { consumedAt: now },
    });

    if (consumed.count !== 1) {
      throw new CommerceError(
        409,
        'CONFIRMATION_CONFLICT',
        'Confirmation ID was already consumed or expired.'
      );
    }

    const subtotal = cart.items.reduce(
      (sum, item) => sum + item.dish.price * item.quantity,
      0
    );
    const deliveryFee = DELIVERY_FEE_INR;
    const tax = Math.round(subtotal * TAX_RATE);
    const totalAmount = subtotal + deliveryFee + tax;
    const maxPrep = Math.max(...cart.items.map((i) => i.dish.prepMinutes));

    const eta = calculateDeliveryEta({
      prepMinutes: maxPrep,
      restaurantLat: primaryRestaurant.lat,
      restaurantLng: primaryRestaurant.lng,
      userLat: profile.lat,
      userLng: profile.lng,
      city: profile.city || primaryRestaurant.city,
      travelSpeedKmph: env.TRAVEL_SPEED_KMPH,
      baseDispatchMinutes: env.BASE_DISPATCH_MINUTES,
    });

    const estimatedMinutes = eta.etaMinutes ?? maxPrep + 15;
    const estimatedDeliveryAt = new Date(now.getTime() + estimatedMinutes * 60_000);
    const demoCoords = getCityDemoCoords(profile.city || primaryRestaurant.city);

    const createdOrder = await tx.order.create({
      data: {
        userId,
        restaurantId: primaryRestaurant.id,
        status: 'PLACED',
        subtotal,
        deliveryFee,
        tax,
        totalAmount,
        deliveryAddress:
          deliveryAddress?.trim() ||
          profile.address?.trim() ||
          `${profile.city} (Demo City Center)`,
        deliveryLat: profile.lat ?? demoCoords?.lat ?? null,
        deliveryLng: profile.lng ?? demoCoords?.lng ?? null,
        estimatedMinutes,
        estimatedDeliveryAt,
        confirmationId,
        items: {
          create: cart.items.map((i) => ({
            dishId: i.dishId,
            dishName: i.dish.name,
            quantity: i.quantity,
            unitPrice: i.dish.price,
            totalPrice: i.dish.price * i.quantity,
          })),
        },
        statusHistory: {
          create: {
            status: 'PLACED',
            note: 'Order placed and awaiting restaurant acceptance.',
          },
        },
      },
      include: {
        restaurant: true,
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    await tx.cart.update({ where: { id: cart.id }, data: { restaurantId: null } });

    return createdOrder;
  }, { timeout: 15000, maxWait: 10000 });

  return order;
}

export async function listOrdersForUser(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    include: {
      restaurant: { select: { id: true, name: true, city: true, cuisine: true } },
      items: true,
      statusHistory: { orderBy: { createdAt: 'asc' } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getOrderForUser(userId: string, orderId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: {
      restaurant: { select: { id: true, name: true, city: true, cuisine: true } },
      items: true,
      statusHistory: { orderBy: { createdAt: 'asc' } },
    },
  });

  if (!order) {
    throw new CommerceError(404, 'ORDER_NOT_FOUND', `Order ${orderId} not found.`);
  }
  return order;
}

export async function cancelOrderForUser(
  userId: string,
  orderId: string,
  reason?: string
) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
  });

  if (!order) {
    throw new CommerceError(404, 'ORDER_NOT_FOUND', `Order ${orderId} not found.`);
  }

  if (!CANCELLABLE_ORDER_STATUSES.includes(order.status as (typeof CANCELLABLE_ORDER_STATUSES)[number])) {
    throw new CommerceError(
      400,
      'ORDER_NOT_CANCELLABLE',
      `Order ${orderId} cannot be cancelled because its status is ${order.status}. Only PLACED or ACCEPTED orders can be cancelled.`
    );
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'CANCELLED',
        cancellationReason: reason ?? 'Cancelled by user',
      },
      include: {
        restaurant: { select: { id: true, name: true, city: true, cuisine: true } },
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: 'CANCELLED',
        note: reason ?? 'Cancelled by user',
      },
    });

    return updated;
  });
}
