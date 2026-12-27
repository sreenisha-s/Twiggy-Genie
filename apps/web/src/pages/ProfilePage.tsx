import React, { useState } from 'react';
import { CITIES, DIET_TYPES, KNOWN_ALLERGENS } from '@twiggy/shared';
import { Save } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { ApiError } from '../services/api';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.profile?.fullName ?? '');
  const [city, setCity] = useState(user?.profile?.city ?? 'Bengaluru');
  const [address, setAddress] = useState(user?.profile?.address ?? '');
  const [diet, setDiet] = useState<'veg' | 'eggetarian' | 'nonveg' | 'jain'>(
    user?.profile?.diet ?? 'veg'
  );
  const [allergens, setAllergens] = useState<string[]>(user?.profile?.allergens ?? []);
  const [defaultBudget, setDefaultBudget] = useState<string>(
    user?.profile?.defaultBudget ? String(user.profile.defaultBudget) : ''
  );
  const [saving, setSaving] = useState(false);

  const toggleAllergen = (a: string) => {
    setAllergens((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        fullName,
        city,
        address,
        diet,
        allergens,
        defaultBudget: defaultBudget ? Number(defaultBudget) : null,
        theme,
      });
      showToast('Profile settings updated.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">Profile & Settings</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage your delivery address, dietary restrictions, allergens, and theme.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-5 sm:p-6 space-y-5"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">City</label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Delivery Address</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Diet</label>
            <select
              value={diet}
              onChange={(e) => setDiet(e.target.value as typeof diet)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3 py-2 text-sm"
            >
              {DIET_TYPES.map((d) => (
                <option key={d} value={d}>
                  {d.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Default Budget (₹)</label>
            <input
              type="number"
              value={defaultBudget}
              onChange={(e) => setDefaultBudget(e.target.value)}
              placeholder="e.g. 400"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-2">Allergens</label>
          <div className="flex flex-wrap gap-2">
            {KNOWN_ALLERGENS.map((a) => {
              const active = allergens.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggleAllergen(a)}
                  className={`px-3 py-1.5 rounded-full border text-xs font-medium capitalize ${
                    active
                      ? 'border-[#E05252] bg-[#E05252]/15 text-[#E05252]'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {a.replace('_', ' ')}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-2">Appearance</label>
          <div className="grid grid-cols-2 gap-2 max-w-xs">
            {(['light', 'dark'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className={`py-2 rounded-xl border text-xs font-semibold capitalize ${
                  theme === t
                    ? 'border-[#16B8A6] bg-[#16B8A6]/15 text-[#16B8A6]'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {t} Mode
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-[#16B8A6] hover:bg-[#139f8f] text-white text-sm font-semibold flex items-center gap-2 transition disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
