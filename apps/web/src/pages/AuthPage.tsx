import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CITIES } from '@twiggy/shared';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ApiError } from '../services/api';

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [submitting, setSubmitting] = useState(false);

  const { login, signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login(email, password);
        showToast('Welcome back to Twiggy Genie!', 'success');
        navigate(user.profile?.onboardingComplete ? '/genie' : '/onboarding');
      } else {
        await signup({ email, password, fullName, city });
        showToast('Account created! Let’s set your dietary preferences.', 'success');
        navigate('/onboarding');
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Authentication failed.';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] dark:bg-[#101827] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <BrandLogo />
          <h1 className="font-display text-2xl font-bold text-[#101827] dark:text-white pt-2">
            {mode === 'login' ? 'Sign in to your account' : 'Create your Genie account'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Personalized dietary safety and conversational food ordering
          </p>
        </div>

        <div className="grid grid-cols-2 rounded-xl bg-slate-100 dark:bg-[#101827] p-1">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-2 rounded-lg text-xs font-semibold transition ${
              mode === 'login'
                ? 'bg-white dark:bg-[#172334] text-[#101827] dark:text-white shadow-xs'
                : 'text-slate-500'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`py-2 rounded-lg text-xs font-semibold transition ${
              mode === 'signup'
                ? 'bg-white dark:bg-[#172334] text-[#101827] dark:text-white shadow-xs'
                : 'text-slate-500'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#16B8A6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101827] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#16B8A6]"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#16B8A6]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#16B8A6]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#16B8A6] hover:bg-[#139f8f] text-white font-semibold py-2.5 text-sm transition disabled:opacity-50"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
