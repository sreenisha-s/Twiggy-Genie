import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

interface RawRestaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  lat: number;
  lng: number;
  rating: number;
  open_hours: string;
  is_open: boolean;
  price_band: number;
}

interface RawDish {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: string;
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  price: number;
  prep_minutes: number;
  rating: number;
}

export async function seedDatabase(): Promise<{
  restaurantsImported: number;
  dishesImported: number;
}> {
  const dataDir = path.resolve(process.cwd(), 'data', 'twiggy_genie_v1');
  const restaurantsPath = path.join(dataDir, 'restaurants.json');
  const dishesPath = path.join(dataDir, 'dishes.json');

  if (!fs.existsSync(restaurantsPath) || !fs.existsSync(dishesPath)) {
    throw new Error(
      `Dataset files not found in ${dataDir}. Please ensure twiggy_genie_v1.zip is extracted.`
    );
  }

  const restaurants: RawRestaurant[] = JSON.parse(
    fs.readFileSync(restaurantsPath, 'utf-8')
  );
  const dishes: RawDish[] = JSON.parse(fs.readFileSync(dishesPath, 'utf-8'));

  console.log(`Loaded ${restaurants.length} restaurants and ${dishes.length} dishes from JSON.`);

  const restaurantIds = new Set(restaurants.map((r) => r.id));
  for (const dish of dishes) {
    if (!restaurantIds.has(dish.restaurant_id)) {
      throw new Error(
        `Integrity error: Dish ${dish.id} references unknown restaurant ${dish.restaurant_id}`
      );
    }
  }

  // Idempotent bulk inserts in batches
  const BATCH_SIZE = 500;
  for (let i = 0; i < restaurants.length; i += BATCH_SIZE) {
    const batch = restaurants.slice(i, i + BATCH_SIZE);
    await prisma.restaurant.createMany({
      data: batch.map((r) => ({
        id: r.id,
        name: r.name,
        city: r.city,
        cuisine: r.cuisine,
        description: r.description,
        lat: r.lat,
        lng: r.lng,
        rating: r.rating,
        openHours: r.open_hours,
        isOpen: r.is_open,
        priceBand: r.price_band,
      })),
      skipDuplicates: true,
    });
  }

  for (let i = 0; i < dishes.length; i += BATCH_SIZE) {
    const batch = dishes.slice(i, i + BATCH_SIZE);
    await prisma.dish.createMany({
      data: batch.map((d) => ({
        id: d.id,
        restaurantId: d.restaurant_id,
        name: d.name,
        vegType: d.veg_type,
        jainFriendly: d.jain_friendly,
        spiceLevel: d.spice_level,
        allergens: Array.isArray(d.allergens) ? d.allergens : [],
        price: d.price,
        prepMinutes: d.prep_minutes,
        rating: d.rating,
      })),
      skipDuplicates: true,
    });
  }

  const restaurantCount = await prisma.restaurant.count();
  const dishCount = await prisma.dish.count();

  if (restaurantCount < restaurants.length || dishCount < dishes.length) {
    throw new Error(
      `Validation failed: Expected at least ${restaurants.length} restaurants and ${dishes.length} dishes, got ${restaurantCount} and ${dishCount}`
    );
  }

  console.log(
    `Seed complete & verified: ${restaurantCount} restaurants, ${dishCount} dishes in PostgreSQL.`
  );
  return { restaurantsImported: restaurantCount, dishesImported: dishCount };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('seed.ts')) {
  seedDatabase()
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
