import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Compass,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Package,
  ShoppingBag,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { BrandLogo } from '../components/BrandLogo';
import { CartData, CartPanel } from '../components/CartPanel';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { apiFetch } from '../services/api';

const NAV_ITEMS = [
  { to: '/genie', label: 'Home', icon: Sparkles },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/orders', label: 'Orders', icon: Package },
  { to: '/profile', label: 'Profile', icon: User },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const { data: cartRes } = useQuery({
    queryKey: ['cart'],
    queryFn: () => apiFetch<{ cart: CartData }>('/cart'),
    enabled: Boolean(user),
  });

  const itemCount = cartRes?.cart?.itemCount ?? 0;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] dark:bg-[#101827] text-[#101827] dark:text-white">
      {/* Top Header */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#172334]/95 backdrop-blur-md px-3 sm:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {/* Tablet hamburger (hidden on mobile & desktop) */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="hidden md:inline-flex lg:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <NavLink to="/genie" className="shrink-0">
            <BrandLogo />
          </NavLink>
        </div>

        {/* Center/Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {user?.profile?.city && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#C9F7EA]/60 dark:bg-[#16B8A6]/15 text-xs font-medium text-[#101827] dark:text-[#C9F7EA]">
              <MapPin className="w-3.5 h-3.5 text-[#16B8A6] shrink-0" />
              <span className="truncate max-w-[100px] sm:max-w-[160px]">
                {user.profile.city}
              </span>
            </div>
          )}

          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#E9A23B]" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>

          {/* Tablet & Mobile Cart Drawer Trigger */}
          <button
            onClick={() => setCartDrawerOpen(true)}
            className="lg:hidden relative p-2 rounded-xl bg-[#16B8A6] text-white font-medium flex items-center gap-1.5"
            aria-label="Open cart"
          >
            <ShoppingBag className="w-4 h-4" />
            {itemCount > 0 && (
              <span className="text-xs font-bold bg-[#101827] text-white px-1.5 py-0.5 rounded-full leading-none">
                {itemCount}
              </span>
            )}
          </button>

          <NavLink
            to="/profile"
            className="hidden sm:flex items-center gap-2 pl-2 pr-3 py-1 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium"
          >
            <div className="w-6 h-6 rounded-full bg-[#16B8A6]/20 text-[#16B8A6] flex items-center justify-center font-bold">
              {(user?.profile?.fullName?.[0] ?? user?.email?.[0] ?? 'G').toUpperCase()}
            </div>
            <span className="max-w-[110px] truncate">
              {user?.profile?.fullName || user?.email?.split('@')[0] || 'Profile'}
            </span>
          </NavLink>
        </div>
      </header>

      {/* Main 3-Column Responsive Workspace */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Desktop Left Sidebar (250px) */}
        <aside className="hidden lg:flex w-[250px] shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-4 justify-between">
          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                      isActive
                        ? 'bg-[#16B8A6]/15 text-[#16B8A6]'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label === 'Home' ? 'Genie Chat' : item.label}</span>
                </NavLink>
              );
            })}
            <NavLink
              to="/cart"
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#16B8A6]/15 text-[#16B8A6]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <ShoppingBag className="w-4 h-4" />
                <span>Cart</span>
              </span>
              {itemCount > 0 && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#16B8A6] text-white">
                  {itemCount}
                </span>
              )}
            </NavLink>
          </nav>

          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            {user?.profile && (
              <div className="rounded-xl bg-[#F6F8FA] dark:bg-[#101827] p-3 text-xs space-y-1">
                <p className="font-semibold text-[#101827] dark:text-white">
                  Safety Profile Active
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Diet: <span className="font-medium text-[#16B8A6] uppercase">{user.profile.diet}</span>
                </p>
                <p className="text-slate-500 dark:text-slate-400 truncate">
                  Allergens:{' '}
                  {user.profile.allergens.length > 0
                    ? user.profile.allergens.join(', ')
                    : 'None'}
                </p>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-red-500/10 hover:text-[#E05252] transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 pb-20 md:pb-4">
          <Outlet />
        </main>

        {/* Desktop Right Cart Panel (320px) */}
        <aside className="hidden lg:flex w-[320px] shrink-0 flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] h-[calc(100vh-3.5rem)] sticky top-14">
          <CartPanel />
        </aside>
      </div>

      {/* Tablet Collapsible Sidebar Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative w-[260px] bg-white dark:bg-[#172334] h-full p-4 flex flex-col justify-between z-10 shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <BrandLogo />
                  <button
                    onClick={() => setSidebarOpen(false)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label="Close menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="space-y-1.5">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                            isActive
                              ? 'bg-[#16B8A6]/15 text-[#16B8A6]'
                              : 'text-slate-600 dark:text-slate-300'
                          }`
                        }
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </nav>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#E05252]"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Sheet / Tablet Cart Drawer */}
      <AnimatePresence>
        {cartDrawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex items-end md:items-stretch md:justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCartDrawerOpen(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%', x: 0 }}
              animate={{ y: 0, x: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              className="relative z-10 w-full md:w-[380px] max-h-[85vh] md:max-h-full md:h-full bg-white dark:bg-[#172334] rounded-t-3xl md:rounded-none shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <span className="font-display font-semibold text-sm">Cart & Checkout</span>
                <button
                  onClick={() => setCartDrawerOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Close cart"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto pb-safe">
                <CartPanel onClose={() => setCartDrawerOpen(false)} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation (< 768px) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#172334]/95 backdrop-blur-md pb-safe">
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
                    isActive
                      ? 'text-[#16B8A6]'
                      : 'text-slate-500 dark:text-slate-400'
                  }`
                }
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
