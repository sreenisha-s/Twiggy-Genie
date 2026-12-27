import { Sparkles } from 'lucide-react';

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="w-9 h-9 rounded-xl bg-[#101827] dark:bg-[#16B8A6]/15 border border-[#16B8A6]/40 flex items-center justify-center shadow-sm">
        <Sparkles className="w-5 h-5 text-[#16B8A6]" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display font-bold text-base tracking-tight text-[#101827] dark:text-white">
            TWIGGY <span className="text-[#16B8A6]">GENIE</span>
          </span>
          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 tracking-wider uppercase">
            AI Food Concierge
          </span>
        </div>
      )}
    </div>
  );
}
