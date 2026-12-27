export const CITIES = [
  'Bengaluru',
  'Mumbai',
  'Delhi',
  'Hyderabad',
  'Chennai',
  'Pune',
] as const;

export type City = (typeof CITIES)[number];

export const CITY_DEMO_COORDS: Record<City, { lat: number; lng: number }> = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Delhi: { lat: 28.6139, lng: 77.209 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Pune: { lat: 18.5204, lng: 73.8567 },
};

export const DIET_TYPES = ['veg', 'eggetarian', 'nonveg', 'jain'] as const;
export type DietType = (typeof DIET_TYPES)[number];

export const VEG_TYPES = ['veg', 'egg', 'nonveg'] as const;
export type VegType = (typeof VEG_TYPES)[number];

export const KNOWN_ALLERGENS = [
  'peanut',
  'tree_nut',
  'dairy',
  'gluten',
  'soy',
  'egg',
  'shellfish',
] as const;

export const CUISINES = [
  'South Indian',
  'Chinese',
  'Biryani',
  'Street Food',
  'Healthy',
  'Desserts',
  'North Indian',
  'Seafood',
] as const;

export const ORDER_STATUSES = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const CANCELLABLE_ORDER_STATUSES: readonly OrderStatus[] = [
  'PLACED',
  'ACCEPTED',
];

export const HIGH_VALUE_THRESHOLD_INR = 2000;
export const DEFAULT_TRAVEL_SPEED_KMPH = 24;
export const DEFAULT_BASE_DISPATCH_MINUTES = 4;
export const DEFAULT_CONFIRMATION_TTL_SECONDS = 300;
export const DELIVERY_FEE_INR = 25;
export const TAX_RATE = 0.05;

export function getCityDemoCoords(city?: string | null): { lat: number; lng: number } | null {
  if (!city) return null;
  const matched = CITIES.find((c) => c.toLowerCase() === city.trim().toLowerCase());
  return matched ? CITY_DEMO_COORDS[matched] : null;
}
