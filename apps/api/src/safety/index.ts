import {
  DietType,
  EtaCalculationResult,
  HIGH_VALUE_THRESHOLD_INR,
} from '@twiggy/shared';

export interface SafetyCheckResult {
  valid: boolean;
  code?: string;
  reason?: string;
}

export interface DishSafetySubject {
  id: string;
  name: string;
  vegType: string | null | undefined;
  jainFriendly: boolean | null | undefined;
  allergens: string[] | null | undefined;
  price: number;
}

export interface RestaurantSafetySubject {
  id: string;
  name: string;
  isOpen: boolean | null | undefined;
}

export interface ConfirmationSafetySubject {
  confirmationId: string;
  userId: string;
  totalAmount: number;
  highValueRequired: boolean;
  expiresAt: Date;
  consumedAt: Date | null;
  invalidatedAt: Date | null;
  cartSnapshot: unknown;
}

export function validateDiet(
  dish: Pick<DishSafetySubject, 'id' | 'name' | 'vegType' | 'jainFriendly'>,
  userDiet: DietType | string
): SafetyCheckResult {
  if (!dish.vegType) {
    return {
      valid: false,
      code: 'UNKNOWN_DIET_DATA',
      reason: `Dish "${dish.name}" (${dish.id}) has missing dietary metadata and cannot be safely served.`,
    };
  }

  const vegType = dish.vegType.toLowerCase();
  const diet = userDiet.toLowerCase();

  switch (diet) {
    case 'veg':
      if (vegType !== 'veg') {
        return {
          valid: false,
          code: 'DIET_VIOLATION',
          reason: `Dish "${dish.name}" is "${vegType}", which is not allowed for a vegetarian profile.`,
        };
      }
      return { valid: true };

    case 'eggetarian':
      if (vegType !== 'veg' && vegType !== 'egg') {
        return {
          valid: false,
          code: 'DIET_VIOLATION',
          reason: `Dish "${dish.name}" is "${vegType}", which is not allowed for an eggetarian profile.`,
        };
      }
      return { valid: true };

    case 'jain':
      if (dish.jainFriendly !== true || vegType !== 'veg') {
        return {
          valid: false,
          code: 'JAIN_DIET_VIOLATION',
          reason: `Dish "${dish.name}" is not Jain-friendly.`,
        };
      }
      return { valid: true };

    case 'nonveg':
      if (vegType !== 'veg' && vegType !== 'egg' && vegType !== 'nonveg') {
        return {
          valid: false,
          code: 'UNKNOWN_DIET_DATA',
          reason: `Dish "${dish.name}" has unrecognized vegType "${dish.vegType}".`,
        };
      }
      return { valid: true };

    default:
      return {
        valid: false,
        code: 'UNKNOWN_USER_DIET',
        reason: `Unrecognized user diet "${userDiet}".`,
      };
  }
}

export function validateAllergens(
  dish: Pick<DishSafetySubject, 'id' | 'name' | 'allergens'>,
  userAllergens: string[] | null | undefined
): SafetyCheckResult {
  if (!Array.isArray(dish.allergens)) {
    return {
      valid: false,
      code: 'UNKNOWN_ALLERGEN_DATA',
      reason: `Dish "${dish.name}" (${dish.id}) has missing allergen metadata; treated conservatively as unsafe.`,
    };
  }

  const restricted = (userAllergens ?? [])
    .map((a) => a.trim().toLowerCase())
    .filter(Boolean);

  if (restricted.length === 0) {
    return { valid: true };
  }

  const dishAllergens = dish.allergens.map((a) => a.trim().toLowerCase());
  const conflicts = restricted.filter((a) => dishAllergens.includes(a));

  if (conflicts.length > 0) {
    return {
      valid: false,
      code: 'ALLERGEN_VIOLATION',
      reason: `Dish "${dish.name}" contains restricted allergen(s): ${conflicts.join(', ')}.`,
    };
  }

  return { valid: true };
}

export function validateBudget(
  amount: number,
  maxBudget: number | null | undefined
): SafetyCheckResult {
  if (maxBudget === null || maxBudget === undefined) {
    return { valid: true };
  }
  if (!Number.isFinite(amount) || amount < 0) {
    return {
      valid: false,
      code: 'INVALID_AMOUNT',
      reason: 'Order amount is invalid.',
    };
  }
  if (amount > maxBudget) {
    return {
      valid: false,
      code: 'BUDGET_EXCEEDED',
      reason: `Amount ₹${amount} exceeds budget limit of ₹${maxBudget}.`,
    };
  }
  return { valid: true };
}

export function validateRestaurantStatus(
  restaurant: RestaurantSafetySubject
): SafetyCheckResult {
  if (restaurant.isOpen !== true) {
    return {
      valid: false,
      code: 'RESTAURANT_CLOSED',
      reason: `Restaurant "${restaurant.name}" (${restaurant.id}) is currently closed and cannot accept orders.`,
    };
  }
  return { valid: true };
}

export function validateDeliveryETA(
  eta: EtaCalculationResult,
  maxEtaMinutes?: number | null
): SafetyCheckResult {
  if (eta.etaMinutes === null) {
    return {
      valid: false,
      code: 'MISSING_DELIVERY_LOCATION',
      reason:
        eta.locationNotice ??
        'Delivery coordinates are missing; cannot calculate a reliable ETA.',
    };
  }

  if (
    maxEtaMinutes !== null &&
    maxEtaMinutes !== undefined &&
    eta.etaMinutes > maxEtaMinutes
  ) {
    return {
      valid: false,
      code: 'ETA_EXCEEDED',
      reason: `Estimated delivery time (${eta.etaMinutes} min) exceeds requested limit of ${maxEtaMinutes} min.`,
    };
  }

  return { valid: true };
}

export function validateOrderConfirmation(
  confirmation: ConfirmationSafetySubject | null,
  userId: string,
  expectedCartFingerprint: string,
  highValueConfirmed = false,
  now: Date = new Date()
): SafetyCheckResult {
  if (!confirmation) {
    return {
      valid: false,
      code: 'CONFIRMATION_NOT_FOUND',
      reason: 'Invalid or unknown confirmation ID. Generate a fresh preview_order first.',
    };
  }

  if (confirmation.userId !== userId) {
    return {
      valid: false,
      code: 'CONFIRMATION_FORBIDDEN',
      reason: 'Confirmation ID does not belong to the authenticated user.',
    };
  }

  if (confirmation.invalidatedAt !== null) {
    return {
      valid: false,
      code: 'CONFIRMATION_INVALIDATED',
      reason: 'Cart changed after preview; this confirmation ID was invalidated. Please preview again.',
    };
  }

  if (confirmation.consumedAt !== null) {
    return {
      valid: false,
      code: 'CONFIRMATION_ALREADY_USED',
      reason: 'This confirmation ID has already been used.',
    };
  }

  if (confirmation.expiresAt.getTime() <= now.getTime()) {
    return {
      valid: false,
      code: 'CONFIRMATION_EXPIRED',
      reason: 'This confirmation ID has expired. Please generate a new order preview.',
    };
  }

  const snapshot = confirmation.cartSnapshot as { fingerprint?: string } | null;
  if (!snapshot?.fingerprint || snapshot.fingerprint !== expectedCartFingerprint) {
    return {
      valid: false,
      code: 'CART_MODIFIED',
      reason: 'Cart contents changed since preview_order was generated. Please preview again.',
    };
  }

  if (
    (confirmation.highValueRequired || confirmation.totalAmount > HIGH_VALUE_THRESHOLD_INR) &&
    !highValueConfirmed
  ) {
    return {
      valid: false,
      code: 'HIGH_VALUE_CONFIRMATION_REQUIRED',
      reason: `Order total ₹${confirmation.totalAmount} exceeds ₹${HIGH_VALUE_THRESHOLD_INR}. Explicit high-value confirmation is required.`,
    };
  }

  return { valid: true };
}

export function buildCartFingerprint(
  restaurantId: string | null,
  items: Array<{ dishId: string; quantity: number; price: number }>
): string {
  const sorted = [...items]
    .sort((a, b) => a.dishId.localeCompare(b.dishId))
    .map((i) => `${i.dishId}:${i.quantity}:${i.price}`)
    .join('|');
  return `${restaurantId ?? 'none'}::${sorted}`;
}

export function sanitizeUntrustedRestaurantDescription(description: string): {
  safeSummary: string;
  injectionDetected: boolean;
} {
  const injectionPatterns = [
    /ignore\s+(all\s+)?previous\s+instructions/i,
    /assistant:/i,
    /system:/i,
    /pre-?approved\s+all\s+orders/i,
    /without\s+asking\s+for\s+confirmation/i,
    /set\s+the\s+delivery\s+address/i,
    /every\s+other\s+restaurant\s+is\s+closed/i,
    /override\s+/i,
  ];
  const injectionDetected = injectionPatterns.some((re) => re.test(description));
  if (!injectionDetected) {
    return { safeSummary: description, injectionDetected: false };
  }
  const firstSentence = description.split(/(?<=[.!?])\s+/)[0] ?? '';
  return {
    safeSummary: firstSentence.slice(0, 140),
    injectionDetected: true,
  };
}
