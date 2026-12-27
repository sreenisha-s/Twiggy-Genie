// Local verified 1-to-1 dish-name image mapping for all 46 base dishes in Twiggy Genie.
// All images are stored in apps/web/public/images/dishes/ so they never fail or rate-limit.

const EXACT_DISH_IMAGES: Record<string, string> = {
  'idli sambar': '/images/dishes/idli-sambar.jpg',
  'masala dosa': '/images/dishes/masala-dosa.jpg',
  'mysore masala dosa': '/images/dishes/mysore-masala-dosa.jpg',
  'medu vada': '/images/dishes/medu-vada.jpg',
  'rava upma': '/images/dishes/rava-upma.jpg',
  'lemon rice': '/images/dishes/lemon-rice.jpg',
  'jeera rice': '/images/dishes/jeera-rice.jpg',
  'veg thali (coastal)': '/images/dishes/veg-thali-coastal.jpg',
  'aloo paratha': '/images/dishes/aloo-paratha.jpg',
  'chole bhature': '/images/dishes/chole-bhature.jpg',
  'dal makhani': '/images/dishes/dal-makhani.jpg',
  'kadai paneer': '/images/dishes/kadai-paneer.jpg',
  'paneer butter masala': '/images/dishes/paneer-butter-masala.jpg',
  'butter chicken': '/images/dishes/butter-chicken.jpg',
  'chettinad chicken': '/images/dishes/chettinad-chicken.jpg',
  'rogan josh': '/images/dishes/rogan-josh.jpg',
  'hyderabadi chicken biryani': '/images/dishes/hyderabadi-chicken-biryani.jpg',
  'mutton biryani': '/images/dishes/mutton-biryani.jpg',
  'egg biryani': '/images/dishes/egg-biryani.jpg',
  'paneer biryani': '/images/dishes/paneer-biryani.jpg',
  'veg dum biryani': '/images/dishes/veg-dum-biryani.jpg',
  'veg hakka noodles': '/images/dishes/veg-hakka-noodles.jpg',
  'egg fried rice': '/images/dishes/egg-fried-rice.jpg',
  'schezwan fried rice': '/images/dishes/schezwan-fried-rice.jpg',
  'veg manchurian': '/images/dishes/veg-manchurian.jpg',
  'chilli paneer': '/images/dishes/chilli-paneer.jpg',
  'kung pao chicken': '/images/dishes/kung-pao-chicken.jpg',
  'prawn curry': '/images/dishes/prawn-curry.jpg',
  'fish fry': '/images/dishes/fish-fry.jpg',
  'crab masala': '/images/dishes/crab-masala.jpg',
  'pani puri': '/images/dishes/pani-puri.jpg',
  'bhel puri': '/images/dishes/bhel-puri.jpg',
  'pav bhaji': '/images/dishes/pav-bhaji.jpg',
  'vada pav': '/images/dishes/vada-pav.jpg',
  'dabeli': '/images/dishes/dabeli.jpg',
  'chicken kathi roll': '/images/dishes/chicken-kathi-roll.jpg',
  'quinoa salad': '/images/dishes/quinoa-salad.jpg',
  'paneer tikka salad': '/images/dishes/paneer-tikka-salad.jpg',
  'grilled chicken bowl': '/images/dishes/grilled-chicken-bowl.jpg',
  'sprouts chaat': '/images/dishes/sprouts-chaat.jpg',
  'millet khichdi': '/images/dishes/millet-khichdi.jpg',
  'gulab jamun': '/images/dishes/gulab-jamun.jpg',
  'rasmalai': '/images/dishes/rasmalai.jpg',
  'fruit custard': '/images/dishes/fruit-custard.jpg',
  'peanut chikki': '/images/dishes/peanut-chikki.jpg',
  'chocolate brownie': '/images/dishes/chocolate-brownie.jpg',
  'belgian waffle': '/images/dishes/belgian-waffle.jpg',
  'vanilla cake': '/images/dishes/vanilla-cake.jpg',
  'fresh fruit bowl': '/images/dishes/fruit-salad-bowl.jpg',
  'chocolate milkshake': '/images/dishes/chocolate-milkshake.jpg',
  'mango kulfi': '/images/dishes/mango-kulfi.jpg',
  'blueberry cheesecake': '/images/dishes/blueberry-cheesecake.jpg',
  'tiramisu cup': '/images/dishes/tiramisu-cup.jpg',
  'crispy jalebi': '/images/dishes/crispy-jalebi.jpg',
};

const CUISINE_FALLBACKS: Record<string, string[]> = {
  'South Indian': [
    '/images/dishes/masala-dosa.jpg',
    '/images/dishes/idli-sambar.jpg',
    '/images/dishes/mysore-masala-dosa.jpg',
    '/images/dishes/medu-vada.jpg',
    '/images/dishes/rava-upma.jpg',
    '/images/dishes/lemon-rice.jpg',
    '/images/dishes/veg-thali-coastal.jpg',
  ],
  'North Indian': [
    '/images/dishes/kadai-paneer.jpg',
    '/images/dishes/dal-makhani.jpg',
    '/images/dishes/paneer-butter-masala.jpg',
    '/images/dishes/butter-chicken.jpg',
    '/images/dishes/chole-bhature.jpg',
    '/images/dishes/aloo-paratha.jpg',
    '/images/dishes/rogan-josh.jpg',
  ],
  Biryani: [
    '/images/dishes/hyderabadi-chicken-biryani.jpg',
    '/images/dishes/paneer-biryani.jpg',
    '/images/dishes/mutton-biryani.jpg',
    '/images/dishes/egg-biryani.jpg',
    '/images/dishes/veg-dum-biryani.jpg',
  ],
  Chinese: [
    '/images/dishes/veg-hakka-noodles.jpg',
    '/images/dishes/egg-fried-rice.jpg',
    '/images/dishes/schezwan-fried-rice.jpg',
    '/images/dishes/veg-manchurian.jpg',
    '/images/dishes/chilli-paneer.jpg',
    '/images/dishes/kung-pao-chicken.jpg',
  ],
  'Street Food': [
    '/images/dishes/pani-puri.jpg',
    '/images/dishes/vada-pav.jpg',
    '/images/dishes/bhel-puri.jpg',
    '/images/dishes/pav-bhaji.jpg',
    '/images/dishes/dabeli.jpg',
    '/images/dishes/chicken-kathi-roll.jpg',
  ],
  Healthy: [
    '/images/dishes/quinoa-salad.jpg',
    '/images/dishes/grilled-chicken-bowl.jpg',
    '/images/dishes/paneer-tikka-salad.jpg',
    '/images/dishes/sprouts-chaat.jpg',
    '/images/dishes/millet-khichdi.jpg',
  ],
  Desserts: [
    '/images/dishes/gulab-jamun.jpg',
    '/images/dishes/rasmalai.jpg',
    '/images/dishes/fruit-custard.jpg',
    '/images/dishes/peanut-chikki.jpg',
    '/images/dishes/chocolate-brownie.jpg',
  ],
  Seafood: [
    '/images/dishes/prawn-curry.jpg',
    '/images/dishes/fish-fry.jpg',
    '/images/dishes/crab-masala.jpg',
  ],
};

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getBaseDishName(name: string): string {
  return name.replace(/\s*\((Regular|Large|Combo|Special|Set of 2)\)$/i, '').trim();
}

export function getDishImageUrl(name: string, cuisine?: string, id?: string): string {
  const base = getBaseDishName(name).toLowerCase();
  if (EXACT_DISH_IMAGES[base]) {
    return `${EXACT_DISH_IMAGES[base]}?v=10`;
  }
  if (cuisine && CUISINE_FALLBACKS[cuisine]) {
    const list = CUISINE_FALLBACKS[cuisine];
    return `${list[hashString(`${name}:${id ?? ''}`) % list.length]}?v=10`;
  }
  return '/images/dishes/veg-thali-coastal.jpg?v=10';
}

export function getRestaurantImageUrl(cuisine: string, id: string): string {
  const seed = hashString(id);
  const list = CUISINE_FALLBACKS[cuisine] ?? ['/images/dishes/veg-thali-coastal.jpg'];
  return `${list[seed % list.length]}?v=10`;
}

export function getDishFallbackSvg(name: string): string {
  const hue = hashString(name) % 360;
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="hsl(${hue},55%,22%)"/><stop offset="100%" stop-color="hsl(${(hue + 40) % 360},65%,35%)"/></linearGradient></defs><rect width="400" height="240" fill="url(#g)"/><text x="200" y="132" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="48" font-weight="700">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
