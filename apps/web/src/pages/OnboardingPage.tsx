import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CITIES, DIET_TYPES, KNOWN_ALLERGENS } from '@twiggy/shared';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ApiError } from '../services/api';

const DIET_LABELS: Record<string, string> = {
  veg: 'Vegetarian',
  eggetarian: 'Eggetarian',
  nonveg: 'Non-Vegetarian',
  jain: 'Jain',
};

export function OnboardingPage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.profile?.fullName ?? '');
  const [phone, setPhone] = useState(user?.profile?.phone ?? '');
  const [city, setCity] = useState(user?.profile?.city ?? 'Bengaluru');
  const [address, setAddress] = useState(user?.profile?.address ?? '');
  const [diet, setDiet] = useState<'veg' | 'eggetarian' | 'nonveg' | 'jain'>(
    user?.profile?.diet ?? 'veg'
  );
  const [allergens, setAllergens] = useState<string[]>(user?.profile?.allergens ?? []);
  const [defaultBudget, setDefaultBudget] = useState<string>(
    user?.profile?.defaultBudget ? String(user.profile.defaultBudget) : '400'
  );
  const [saving, setSaving] = useState(false);

  const toggleAllergen = (item: string) => {
    setAllergens((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        fullName,
        phone,
        city,
        address,
        diet,
        allergens,
        defaultBudget: defaultBudget ? Number(defaultBudget) : null,
      });
      showToast('Preferences saved! Genie is ready.', 'success');
      navigate('/genie');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to save profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] dark:bg-[#101827] flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-6 sm:p-8 shadow-xl space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#16B8A6]/15 text-[#16B8A6] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold">Personalize Your Safety Profile</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Twiggy Genie enforces these dietary and allergen rules on every order.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Phone Number</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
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
          <div>
            <label className="block text-xs font-medium mb-1">Default Budget (₹)</label>
            <input
              type="number"
              min={100}
              max={10000}
              value={defaultBudget}
              onChange={(e) => setDefaultBudget(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Delivery Address</label>
          <input
            type="text"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="100 Feet Road, Indiranagar"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-2">Dietary Preference</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {DIET_TYPES.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDiet(d)}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                  diet === d
                    ? 'border-[#16B8A6] bg-[#16B8A6]/15 text-[#16B8A6]'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {DIET_LABELS[d]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-2">Allergens to Exclude</label>
          <div className="flex flex-wrap gap-2">
            {KNOWN_ALLERGENS.map((a) => {
              const selected = allergens.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggleAllergen(a)}
                  className={`px-3 py-1.5 rounded-full border text-xs font-medium capitalize transition ${
                    selected
                      ? 'border-[#E05252] bg-[#E05252]/15 text-[#E05252]'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {a.replace('_', ' ')}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-[#16B8A6] hover:bg-[#139f8f] text-white font-semibold py-2.5 text-sm transition disabled:opacity-50"
        >
          {saving ? 'Saving Preferences...' : 'Save & Launch Genie'}
        </button>
      </form>
    </div>
  );
}
