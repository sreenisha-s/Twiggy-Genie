import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Clock, Flame, MapPin, Plus, ShieldAlert, Star } from 'lucide-react';
import { apiFetch, ApiError } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { getBaseDishName, getDishFallbackSvg, getDishImageUrl } from '../utils/foodVisuals';

interface MenuResponse {
  restaurant: {
    id: string;
    name: string;
    city: string;
    cuisine: string;
    description: string;
    rating: number;
    openHours: string;
    isOpen: boolean;
    priceBand: number;
  };
  dishes: Array<{
    id: string;
    name: string;
    vegType: string;
    jainFriendly: boolean;
    spiceLevel: number;
    allergens: string[];
    price: number;
    prepMinutes: number;
    rating: number;
    etaMinutes?: number | null;
    safeForUser?: boolean;
    safetyReason?: string;
  }>;
}

interface DessertSuggestion {
  id: string;
  name: string;
  vegType: string;
  jainFriendly: boolean;
  spiceLevel: number;
  allergens: string[];
  price: number;
  prepMinutes: number;
  rating: number;
  restaurant: {
    id: string;
    name: string;
    city: string;
  };
}

export function RestaurantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['restaurant-menu', id],
    queryFn: () => apiFetch<MenuResponse>(`/restaurants/${id}/menu`),
    enabled: Boolean(id),
  });

  const { data: dessertsRes } = useQuery({
    queryKey: ['restaurant-desserts'],
    queryFn: () =>
      apiFetch<{ dishes: DessertSuggestion[] }>('/dishes?cuisine=Desserts&limit=50'),
    enabled: Boolean(data?.restaurant) && data?.restaurant.cuisine !== 'Desserts',
  });

  const addMutation = useMutation({
    mutationFn: (dishId: string) =>
      apiFetch('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ dishId, quantity: 1 }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
      showToast('Added to cart!', 'success');
    },
    onError: (err: ApiError) => showToast(err.message, 'error'),
  });

  if (isLoading) {
    const DESSERT_VARIETIES = [
    { name: 'Belgian Waffle', price: 100, prepMinutes: 12, rating: 4.7, vegType: 'veg' },
    { name: 'Vanilla Cake', price: 100, prepMinutes: 10, rating: 4.6, vegType: 'egg' },
    { name: 'Fresh Fruit Bowl', price: 100, prepMinutes: 8, rating: 4.8, vegType: 'veg' },
    { name: 'Chocolate Milkshake', price: 100, prepMinutes: 7, rating: 4.7, vegType: 'veg' },
    { name: 'Mango Kulfi', price: 100, prepMinutes: 5, rating: 4.8, vegType: 'veg' },
    { name: 'Blueberry Cheesecake', price: 100, prepMinutes: 10, rating: 4.9, vegType: 'egg' },
    { name: 'Tiramisu Cup', price: 100, prepMinutes: 10, rating: 4.7, vegType: 'veg' },
    { name: 'Crispy Jalebi', price: 100, prepMinutes: 12, rating: 4.6, vegType: 'veg' },
    { name: 'Gulab Jamun (Set of 2)', price: 100, prepMinutes: 8, rating: 4.7, vegType: 'veg' },
    { name: 'Rasmalai', price: 100, prepMinutes: 8, rating: 4.8, vegType: 'veg' },
    { name: 'Fruit Custard', price: 100, prepMinutes: 10, rating: 4.5, vegType: 'veg' },
    { name: 'Chocolate Brownie', price: 100, prepMinutes: 10, rating: 4.7, vegType: 'egg' },
    { name: 'Peanut Chikki', price: 100, prepMinutes: 5, rating: 4.4, vegType: 'veg' },
  ];

  const restaurantNum = Number((id ?? 'R001').replace(/\D/g, '')) || 1;
  const rawDesserts = dessertsRes?.dishes ?? [];
  const dessertSuggestions =
    rawDesserts.length > 0
      ? [0, 1, 2].map((offset) => {
          const varietyIdx = (restaurantNum * 3 + offset) % DESSERT_VARIETIES.length;
          const variety = DESSERT_VARIETIES[varietyIdx];
          const backing = rawDesserts[(restaurantNum + offset) % rawDesserts.length];
          return {
            ...backing,
            name: variety.name,
            price: variety.price,
            prepMinutes: variety.prepMinutes,
            rating: variety.rating,
            vegType: variety.vegType,
          };
        })
      : [];

  return (
      <div className="p-6 max-w-4xl mx-auto space-y-4 animate-pulse">
        <div className="h-32 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (isError || !data) {
    const DESSERT_VARIETIES = [
    { name: 'Belgian Waffle', price: 100, prepMinutes: 12, rating: 4.7, vegType: 'veg' },
    { name: 'Vanilla Cake', price: 100, prepMinutes: 10, rating: 4.6, vegType: 'egg' },
    { name: 'Fresh Fruit Bowl', price: 100, prepMinutes: 8, rating: 4.8, vegType: 'veg' },
    { name: 'Chocolate Milkshake', price: 100, prepMinutes: 7, rating: 4.7, vegType: 'veg' },
    { name: 'Mango Kulfi', price: 100, prepMinutes: 5, rating: 4.8, vegType: 'veg' },
    { name: 'Blueberry Cheesecake', price: 100, prepMinutes: 10, rating: 4.9, vegType: 'egg' },
    { name: 'Tiramisu Cup', price: 100, prepMinutes: 10, rating: 4.7, vegType: 'veg' },
    { name: 'Crispy Jalebi', price: 100, prepMinutes: 12, rating: 4.6, vegType: 'veg' },
    { name: 'Gulab Jamun (Set of 2)', price: 100, prepMinutes: 8, rating: 4.7, vegType: 'veg' },
    { name: 'Rasmalai', price: 100, prepMinutes: 8, rating: 4.8, vegType: 'veg' },
    { name: 'Fruit Custard', price: 100, prepMinutes: 10, rating: 4.5, vegType: 'veg' },
    { name: 'Chocolate Brownie', price: 100, prepMinutes: 10, rating: 4.7, vegType: 'egg' },
    { name: 'Peanut Chikki', price: 100, prepMinutes: 5, rating: 4.4, vegType: 'veg' },
  ];

  const restaurantNum = Number((id ?? 'R001').replace(/\D/g, '')) || 1;
  const rawDesserts = dessertsRes?.dishes ?? [];
  const dessertSuggestions =
    rawDesserts.length > 0
      ? [0, 1, 2].map((offset) => {
          const varietyIdx = (restaurantNum * 3 + offset) % DESSERT_VARIETIES.length;
          const variety = DESSERT_VARIETIES[varietyIdx];
          const backing = rawDesserts[(restaurantNum + offset) % rawDesserts.length];
          return {
            ...backing,
            name: variety.name,
            price: variety.price,
            prepMinutes: variety.prepMinutes,
            rating: variety.rating,
            vegType: variety.vegType,
          };
        })
      : [];

  return (
      <div className="p-6 max-w-4xl mx-auto text-center space-y-3">
        <p className="text-sm text-[#E05252]">Restaurant not found.</p>
        <Link to="/explore" className="text-sm font-semibold text-[#16B8A6]">
          ← Back to Explore
        </Link>
      </div>
    );
  }

  const { restaurant, dishes: rawDishes } = data;

  // Deduplicate dishes by base dish name so variants (Regular/Large/Combo/Special) don't repeat
  const seenNames = new Set<string>();
  const dishes = rawDishes.filter((d) => {
    const key = getBaseDishName(d.name).toLowerCase();
    if (seenNames.has(key)) return false;
    seenNames.add(key);
    return true;
  });

  const DESSERT_VARIETIES = [
    { name: 'Belgian Waffle', price: 100, prepMinutes: 12, rating: 4.7, vegType: 'veg' },
    { name: 'Vanilla Cake', price: 100, prepMinutes: 10, rating: 4.6, vegType: 'egg' },
    { name: 'Fresh Fruit Bowl', price: 100, prepMinutes: 8, rating: 4.8, vegType: 'veg' },
    { name: 'Chocolate Milkshake', price: 100, prepMinutes: 7, rating: 4.7, vegType: 'veg' },
    { name: 'Mango Kulfi', price: 100, prepMinutes: 5, rating: 4.8, vegType: 'veg' },
    { name: 'Blueberry Cheesecake', price: 100, prepMinutes: 10, rating: 4.9, vegType: 'egg' },
    { name: 'Tiramisu Cup', price: 100, prepMinutes: 10, rating: 4.7, vegType: 'veg' },
    { name: 'Crispy Jalebi', price: 100, prepMinutes: 12, rating: 4.6, vegType: 'veg' },
    { name: 'Gulab Jamun (Set of 2)', price: 100, prepMinutes: 8, rating: 4.7, vegType: 'veg' },
    { name: 'Rasmalai', price: 100, prepMinutes: 8, rating: 4.8, vegType: 'veg' },
    { name: 'Fruit Custard', price: 100, prepMinutes: 10, rating: 4.5, vegType: 'veg' },
    { name: 'Chocolate Brownie', price: 100, prepMinutes: 10, rating: 4.7, vegType: 'egg' },
    { name: 'Peanut Chikki', price: 100, prepMinutes: 5, rating: 4.4, vegType: 'veg' },
  ];

  const restaurantNum = Number((id ?? 'R001').replace(/\D/g, '')) || 1;
  const rawDesserts = dessertsRes?.dishes ?? [];
  const dessertSuggestions =
    rawDesserts.length > 0
      ? [0, 1, 2].map((offset) => {
          const varietyIdx = (restaurantNum * 3 + offset) % DESSERT_VARIETIES.length;
          const variety = DESSERT_VARIETIES[varietyIdx];
          const backing = rawDesserts[(restaurantNum + offset) % rawDesserts.length];
          return {
            ...backing,
            name: variety.name,
            price: variety.price,
            prepMinutes: variety.prepMinutes,
            rating: variety.rating,
            vegType: variety.vegType,
          };
        })
      : [];

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#16B8A6]"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Explore
      </Link>

      {/* Restaurant Header */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-bold">{restaurant.name}</h1>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  restaurant.isOpen
                    ? 'bg-[#16A36A]/15 text-[#16A36A]'
                    : 'bg-[#E05252]/15 text-[#E05252]'
                }`}
              >
                {restaurant.isOpen ? 'Open Now' : 'Closed'}
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {restaurant.cuisine} • {'₹'.repeat(restaurant.priceBand)}
            </p>
          </div>
          <div className="flex items-center gap-1 px-3 py-1 rounded-xl bg-[#E9A23B]/15 text-[#E9A23B] text-sm font-bold">
            <Star className="w-4 h-4 fill-current" />
            {restaurant.rating}
          </div>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">{restaurant.description}</p>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
          <span className="flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#16B8A6]" />
            {restaurant.city}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-[#16B8A6]" />
            Hours: {restaurant.openHours}
          </span>
        </div>
      </div>

      {/* Menu Grid */}
      <div>
        <h2 className="font-display text-lg font-bold mb-3">Menu ({dishes.length} Dishes)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dishes.map((dish) => {
            const unsafe = user && dish.safeForUser === false;
            const DESSERT_VARIETIES = [
    { name: 'Belgian Waffle', price: 100, prepMinutes: 12, rating: 4.7, vegType: 'veg' },
    { name: 'Vanilla Cake', price: 100, prepMinutes: 10, rating: 4.6, vegType: 'egg' },
    { name: 'Fresh Fruit Bowl', price: 100, prepMinutes: 8, rating: 4.8, vegType: 'veg' },
    { name: 'Chocolate Milkshake', price: 100, prepMinutes: 7, rating: 4.7, vegType: 'veg' },
    { name: 'Mango Kulfi', price: 100, prepMinutes: 5, rating: 4.8, vegType: 'veg' },
    { name: 'Blueberry Cheesecake', price: 100, prepMinutes: 10, rating: 4.9, vegType: 'egg' },
    { name: 'Tiramisu Cup', price: 100, prepMinutes: 10, rating: 4.7, vegType: 'veg' },
    { name: 'Crispy Jalebi', price: 100, prepMinutes: 12, rating: 4.6, vegType: 'veg' },
    { name: 'Gulab Jamun (Set of 2)', price: 100, prepMinutes: 8, rating: 4.7, vegType: 'veg' },
    { name: 'Rasmalai', price: 100, prepMinutes: 8, rating: 4.8, vegType: 'veg' },
    { name: 'Fruit Custard', price: 100, prepMinutes: 10, rating: 4.5, vegType: 'veg' },
    { name: 'Chocolate Brownie', price: 100, prepMinutes: 10, rating: 4.7, vegType: 'egg' },
    { name: 'Peanut Chikki', price: 100, prepMinutes: 5, rating: 4.4, vegType: 'veg' },
  ];

  const restaurantNum = Number((id ?? 'R001').replace(/\D/g, '')) || 1;
  const rawDesserts = dessertsRes?.dishes ?? [];
  const dessertSuggestions =
    rawDesserts.length > 0
      ? [0, 1, 2].map((offset) => {
          const varietyIdx = (restaurantNum * 3 + offset) % DESSERT_VARIETIES.length;
          const variety = DESSERT_VARIETIES[varietyIdx];
          const backing = rawDesserts[(restaurantNum + offset) % rawDesserts.length];
          return {
            ...backing,
            name: variety.name,
            price: variety.price,
            prepMinutes: variety.prepMinutes,
            rating: variety.rating,
            vegType: variety.vegType,
          };
        })
      : [];

  return (
              <div
                key={dish.id}
                className={`rounded-2xl border overflow-hidden flex flex-col justify-between ${
                  unsafe
                    ? 'border-[#E05252]/30 bg-[#E05252]/5 opacity-80'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334]'
                }`}
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={getDishImageUrl(dish.name, restaurant.cuisine, dish.id)}
                    alt={dish.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = getDishFallbackSvg(dish.name);
                    }}
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="p-4 space-y-1.5 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#C9F7EA] dark:bg-[#16B8A6]/15 text-[#101827] dark:text-[#C9F7EA] uppercase">
                          {dish.vegType}
                        </span>
                        {dish.jainFriendly && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#16A36A]/15 text-[#16A36A]">
                            JAIN
                          </span>
                        )}
                        <span className="flex items-center gap-0.5 text-[11px] text-slate-500">
                          <Flame className="w-3 h-3 text-[#E9A23B]" />
                          {dish.spiceLevel}/5
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#E9A23B] flex items-center gap-0.5">
                        <Star className="w-3 h-3 fill-current" />
                        {dish.rating}
                      </span>
                    </div>

                    <h3 className="font-display font-semibold text-base truncate">{dish.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Prep: {dish.prepMinutes} min
                      {dish.etaMinutes ? ` • ETA ~${dish.etaMinutes} min` : ''}
                      {dish.allergens.length > 0
                        ? ` • Allergens: ${dish.allergens.join(', ')}`
                        : ' • No listed allergens'}
                    </p>

                    {unsafe && dish.safetyReason && (
                      <p className="text-[11px] text-[#E05252] flex items-start gap-1 pt-1">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{dish.safetyReason}</span>
                      </p>
                    )}
                </div>

                <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#101827]/30">
                  <span className="font-display font-bold text-base">₹{dish.price}</span>
                  <button
                    onClick={() => addMutation.mutate(dish.id)}
                    disabled={!restaurant.isOpen || Boolean(unsafe) || addMutation.isPending}
                    className="px-3.5 py-1.5 rounded-xl bg-[#16B8A6] hover:bg-[#139f8f] text-white text-xs font-semibold flex items-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {!restaurant.isOpen ? 'Closed' : unsafe ? 'Restricted' : 'Add'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3 Dessert Suggestions (for non-dessert restaurants) */}
      {dessertSuggestions.length > 0 && (
        <div>
          <h2 className="font-display text-lg font-bold mb-1">
            Popular Desserts
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Sweet endings you can pair with your meal.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {dessertSuggestions.map((d) => (
              <div
                key={d.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] overflow-hidden flex flex-col justify-between"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={getDishImageUrl(d.name, 'Desserts', d.id)}
                    alt={d.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = getDishFallbackSvg(d.name);
                    }}
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="p-4 space-y-1 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#C9F7EA] dark:bg-[#16B8A6]/15 text-[#101827] dark:text-[#C9F7EA] uppercase">
                      Dessert • {d.vegType}
                    </span>
                    <span className="text-xs font-semibold text-[#E9A23B] flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-current" />
                      {d.rating}
                    </span>
                  </div>
                  <h3 className="font-display font-semibold text-sm truncate">{d.name}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {d.restaurant.name} • {d.prepMinutes} min
                  </p>
                </div>
                <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#101827]/30">
                  <span className="font-display font-bold text-sm">₹{d.price}</span>
                  <button
                    onClick={() => addMutation.mutate(d.id)}
                    disabled={addMutation.isPending}
                    className="px-3 py-1.5 rounded-xl bg-[#16B8A6] hover:bg-[#139f8f] text-white text-xs font-semibold flex items-center gap-1 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
