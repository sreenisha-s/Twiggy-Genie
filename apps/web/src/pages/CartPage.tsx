import { CartPanel } from '../components/CartPanel';

export function CartPage() {
  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto">
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] overflow-hidden shadow-sm">
        <CartPanel />
      </div>
    </div>
  );
}
