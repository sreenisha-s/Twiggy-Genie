import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CITIES, CUISINES } from '@twiggy/shared';
import { Clock, MapPin, Search, Star } from 'lucide-react';
import { apiFetch } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { getDishFallbackSvg, getDishImageUrl, getRestaurantImageUrl } from '../utils/foodVisuals';

interface RestaurantCard {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  rating: number;
  openHours: string;
  isOpen: boolean;
  priceBand: number;
  etaMinutes: number | null;
  topDish?: { id: string; name: string } | null;
  matchingDishes?: Array<{ id: string; name: string }>;
}

export function ExplorePage() {
  const { user } = useAuth();
  const [city, setCity] = useState(user?.profile?.city ?? '');
  const [cuisine, setCuisine] = useState('');
  const [q, setQ] = useState('');
  const [minRating, setMinRating] = useState('');
  const [priceBand, setPriceBand] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);

  const params = new URLSearchParams();
  if (city) params.set('city', city);
  if (cuisine) params.set('cuisine', cuisine);
  if (q) params.set('q', q);
  if (minRating) params.set('minRating', minRating);
  if (priceBand) params.set('priceBand', priceBand);
  if (onlyOpen) params.set('onlyOpen', 'true');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['restaurants', city, cuisine, q, minRating, priceBand, onlyOpen],
    queryFn: () =>
      apiFetch<{ restaurants: RestaurantCard[]; count: number }>(
        `/restaurants?${params.toString()}`
      ),
  });

  const restaurants = data?.restaurants ?? [];

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">Explore Restaurants</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Browse verified restaurants across 6 cities with real-time ETA and open status.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search restaurants or dishes..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:border-[#16B8A6]"
          />
        </div>

        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm"
        >
          <option value="">All Cities</option>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={cuisine}
          onChange={(e) => setCuisine(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm"
        >
          <option value="">All Cuisines</option>
          {CUISINES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={priceBand}
          onChange={(e) => setPriceBand(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm"
        >
          <option value="">Any Price</option>
          <option value="1">₹ Budget</option>
          <option value="2">₹₹ Moderate</option>
          <option value="3">₹₹₹ Premium</option>
          <option value="4">₹₹₹₹ Fine Dining</option>
        </select>

        <div className="flex items-center justify-between gap-2">
          <select
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-2.5 py-2 text-sm flex-1"
          >
            <option value="">Any Rating</option>
            <option value="4.0">4.0+</option>
            <option value="4.5">4.5+</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={onlyOpen}
              onChange={(e) => setOnlyOpen(e.target.checked)}
              className="accent-[#16B8A6]"
            />
            Open
          </label>
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-[#E05252]/40 bg-[#E05252]/10 p-6 text-center text-sm text-[#E05252]">
          Failed to load restaurants. Please ensure the API server is running.
        </div>
      ) : restaurants.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-10 text-center text-sm text-slate-500">
          No restaurants matched your filters. Try clearing a filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {restaurants.map((r) => (
            <Link
              key={r.id}
              to={`/restaurants/${r.id}`}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] overflow-hidden hover:border-[#16B8A6] transition flex flex-col justify-between"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                <img
                  src={
                    r.topDish?.name || r.matchingDishes?.[0]?.name
                      ? getDishImageUrl(
                          r.topDish?.name ?? r.matchingDishes![0].name,
                          r.cuisine,
                          r.topDish?.id ?? r.matchingDishes?.[0]?.id
                        )
                      : getRestaurantImageUrl(r.cuisine, r.id)
                  }
                  alt={r.name}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src = getDishFallbackSvg(r.name);
                  }}
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display font-semibold text-base">{r.name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {r.cuisine} • {'₹'.repeat(r.priceBand)}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        r.isOpen
                          ? 'bg-[#16A36A]/15 text-[#16A36A]'
                          : 'bg-[#E05252]/15 text-[#E05252]'
                      }`}
                    >
                      {r.isOpen ? 'Open' : 'Closed'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 line-clamp-2">
                    {r.description}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#16B8A6]" />
                    {r.city}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#16B8A6]" />
                    {r.etaMinutes ? `${r.etaMinutes} min` : r.openHours}
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-[#E9A23B]">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {r.rating}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
