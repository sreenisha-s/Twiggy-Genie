import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles, Star, Truck, Zap } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useTheme } from '../contexts/ThemeContext';
import { apiFetch } from '../services/api';
import { getBaseDishName, getDishFallbackSvg, getDishImageUrl } from '../utils/foodVisuals';

interface PopularDish {
  id: string;
  name: string;
  price: number;
  vegType: string;
  jainFriendly: boolean;
  spiceLevel: number;
  rating: number;
  prepMinutes: number;
  restaurant: {
    id: string;
    name: string;
    city: string;
    cuisine: string;
  };
}

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { data } = useQuery({
    queryKey: ['landing-popular-dishes'],
    queryFn: () => apiFetch<{ dishes: PopularDish[] }>('/dishes?limit=24'),
  });

  const { data: dessertsData } = useQuery({
    queryKey: ['landing-popular-desserts'],
    queryFn: () => apiFetch<{ dishes: PopularDish[] }>('/dishes?cuisine=Desserts&limit=24'),
  });

  const dedupeByName = (list: PopularDish[]) => {
    const seen = new Set<string>();
    return list.filter((d) => {
      const key = getBaseDishName(d.name).toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const popularDishes = dedupeByName(data?.dishes ?? []).slice(0, 6);
  const popularDesserts = dedupeByName(dessertsData?.dishes ?? []).slice(0, 6);

  return (
    <div className="min-h-screen bg-[#F6F8FA] dark:bg-[#101827] text-[#101827] dark:text-white flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-[#172334]/85 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <BrandLogo />
          <div className="flex items-center gap-3">
            <Link
              to="/explore"
              className="hidden sm:inline-block text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#16B8A6]"
            >
              Explore
            </Link>
            <button
              onClick={toggleTheme}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
            <Link
              to="/auth"
              className="px-4 py-2 rounded-xl bg-[#16B8A6] hover:bg-[#139f8f] text-white text-sm font-semibold transition"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 grid lg:grid-cols-2 gap-10 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C9F7EA] dark:bg-[#16B8A6]/15 text-[#101827] dark:text-[#C9F7EA] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-[#16B8A6]" />
            <span>MCP-Powered Conversational Commerce</span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.1]">
            Your cravings. Your AI. Your order.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
            Skip endless menu scrolling. Tell Twiggy Genie what you want—complete with
            dietary rules, allergen exclusions, spice level, and delivery ETA—and let our
            safety-verified AI handle the rest.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/auth"
              className="px-6 py-3 rounded-xl bg-[#16B8A6] hover:bg-[#139f8f] text-white font-semibold text-sm flex items-center gap-2 shadow-sm transition"
            >
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/explore"
              className="px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172334] font-semibold text-sm hover:border-[#16B8A6] transition"
            >
              Explore Restaurants
            </Link>
          </div>
        </div>

        {/* Example AI Conversation Preview Card */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <span className="text-xs font-semibold text-[#16B8A6] uppercase tracking-wider">
              Live Genie Workflow
            </span>
            <span className="text-[11px] text-slate-400">6 Cities • 120 Restaurants • 3,000 Dishes</span>
          </div>
          <div className="rounded-2xl bg-[#F6F8FA] dark:bg-[#101827] p-3.5 text-sm">
            “I want something spicy under ₹300 that arrives in 30 minutes, no peanuts, I'm vegetarian.”
          </div>
          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16A36A]" />
              <span>Verified vegetarian & peanut-free dishes</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16A36A]" />
              <span>Calculated Haversine delivery ETA ≤ 30 mins</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16A36A]" />
              <span>Generated one-time confirmation preview</span>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid sm:grid-cols-3 gap-5">
        {[
          {
            icon: ShieldCheck,
            title: 'Hard-Coded Safety Engine',
            desc: 'Backend validation enforces Jain, Veg, Eggetarian, and allergen rules—never trusting untrusted restaurant text.',
          },
          {
            icon: Zap,
            title: 'Official MCP Tools',
            desc: 'Every search, cart update, preview, and order runs through typed Model Context Protocol commerce tools.',
          },
          {
            icon: Truck,
            title: 'Live SSE Order Tracking',
            desc: 'Watch orders move from Placed to Delivered in real time with Haversine ETA calculations.',
          },
        ].map((f) => {
          const Icon = f.icon;
          return (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-5 space-y-2.5"
            >
              <div className="w-10 h-10 rounded-xl bg-[#16B8A6]/15 text-[#16B8A6] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-display font-semibold text-base">{f.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          );
        })}
      </section>

      {/* How It Works */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <h2 className="font-display text-2xl font-bold mb-6">How Twiggy Genie Works</h2>
        <div className="grid sm:grid-cols-4 gap-4">
          {[
            ['1. Set Profile', 'Choose your city, diet, and allergens once.'],
            ['2. Chat Naturally', 'Describe your craving, spice level, and budget.'],
            ['3. Review Preview', 'Inspect itemized totals, ETA, and confirmation ID.'],
            ['4. Track Live', 'Confirm explicitly and follow delivery via SSE.'],
          ].map(([title, body]) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-4"
            >
              <p className="font-display font-semibold text-sm text-[#16B8A6]">{title}</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Popular Dishes from DB */}
      {popularDishes.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 w-full">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-2xl font-bold">Popular Dishes</h2>
            <Link to="/explore" className="text-sm font-semibold text-[#16B8A6] hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {popularDishes.map((dish) => (
              <Link
                key={dish.id}
                to={`/restaurants/${dish.restaurant.id}`}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] overflow-hidden hover:border-[#16B8A6] transition flex flex-col justify-between"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={getDishImageUrl(dish.name, dish.restaurant.cuisine, dish.id)}
                    alt={dish.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = getDishFallbackSvg(dish.name);
                    }}
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#C9F7EA] dark:bg-[#16B8A6]/15 text-[#101827] dark:text-[#C9F7EA] uppercase">
                        {dish.vegType}
                      </span>
                      <span className="flex items-center gap-1 text-xs font-semibold text-[#E9A23B]">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {dish.rating}
                      </span>
                    </div>
                    <h3 className="font-display font-semibold text-base mt-2.5">{dish.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {dish.restaurant.name} • {dish.restaurant.city}
                    </p>
                  </div>
                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <span className="font-bold text-sm">₹{dish.price}</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {dish.prepMinutes} min prep
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Popular Desserts from DB */}
      {popularDesserts.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12 w-full">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-2xl font-bold">Popular Desserts</h2>
            <Link to="/explore" className="text-sm font-semibold text-[#16B8A6] hover:underline">
              Explore desserts →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {popularDesserts.map((dish) => (
              <Link
                key={dish.id}
                to={`/restaurants/${dish.restaurant.id}`}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] overflow-hidden hover:border-[#16B8A6] transition flex flex-col justify-between"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={getDishImageUrl(dish.name, 'Desserts', dish.id)}
                    alt={dish.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = getDishFallbackSvg(dish.name);
                    }}
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#C9F7EA] dark:bg-[#16B8A6]/15 text-[#101827] dark:text-[#C9F7EA] uppercase">
                        Dessert • {dish.vegType}
                      </span>
                      <span className="flex items-center gap-1 text-xs font-semibold text-[#E9A23B]">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {dish.rating}
                      </span>
                    </div>
                    <h3 className="font-display font-semibold text-base mt-2.5">{dish.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {dish.restaurant.name} • {dish.restaurant.city}
                    </p>
                  </div>
                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <span className="font-bold text-sm">₹{dish.price}</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {dish.prepMinutes} min prep
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
        Twiggy Genie — India AI Open Round 2 • Built with React, Express, Prisma, Gemini & MCP
      </footer>
    </div>
  );
}
