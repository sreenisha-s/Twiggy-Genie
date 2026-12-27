import {
  DEFAULT_BASE_DISPATCH_MINUTES,
  DEFAULT_TRAVEL_SPEED_KMPH,
  getCityDemoCoords,
} from './constants.js';

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

export interface EtaCalculationInput {
  prepMinutes: number;
  restaurantLat: number;
  restaurantLng: number;
  userLat?: number | null;
  userLng?: number | null;
  city?: string | null;
  travelSpeedKmph?: number;
  baseDispatchMinutes?: number;
}

export interface EtaCalculationResult {
  etaMinutes: number | null;
  prepMinutes: number;
  travelTimeMinutes: number | null;
  distanceKm: number | null;
  usedDemoLocation: boolean;
  locationNotice?: string;
}

export function calculateDeliveryEta(input: EtaCalculationInput): EtaCalculationResult {
  const speed = input.travelSpeedKmph && input.travelSpeedKmph > 0
    ? input.travelSpeedKmph
    : DEFAULT_TRAVEL_SPEED_KMPH;
  const dispatch = input.baseDispatchMinutes ?? DEFAULT_BASE_DISPATCH_MINUTES;

  let targetLat = input.userLat ?? null;
  let targetLng = input.userLng ?? null;
  let usedDemoLocation = false;
  let locationNotice: string | undefined;

  if (targetLat === null || targetLng === null) {
    const demo = getCityDemoCoords(input.city);
    if (!demo) {
      return {
        etaMinutes: null,
        prepMinutes: input.prepMinutes,
        travelTimeMinutes: null,
        distanceKm: null,
        usedDemoLocation: false,
        locationNotice: 'Delivery coordinates unavailable; please provide a delivery address or city.',
      };
    }
    targetLat = demo.lat;
    targetLng = demo.lng;
    usedDemoLocation = true;
    locationNotice = `Estimated using ${input.city} city-center demo coordinates.`;
  }

  const distanceKm = haversineDistanceKm(
    input.restaurantLat,
    input.restaurantLng,
    targetLat,
    targetLng
  );
  const travelTimeMinutes = Math.max(
    4,
    Math.ceil((distanceKm / speed) * 60) + dispatch
  );
  const etaMinutes = input.prepMinutes + travelTimeMinutes;

  return {
    etaMinutes,
    prepMinutes: input.prepMinutes,
    travelTimeMinutes,
    distanceKm,
    usedDemoLocation,
    locationNotice,
  };
}
