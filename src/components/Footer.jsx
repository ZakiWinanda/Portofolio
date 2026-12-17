import { ArrowUp } from '@phosphor-icons/react';
import { usePortfolioData } from '../context/usePortfolioData';

export function Footer({ onBackToTop }) {
  const { data } = usePortfolioData();

  return (
    <footer className="bg-[var(--accent)] text-[#000000]/75 px-5 md:px-12 py-10 -mt-px">
      <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs font-medium">
        <span className="font-[family-name:var(--font-display)] font-extrabold text-sm text-[#000000]">
          {data.hero.brandName.toLowerCase()}
        </span>

        <span>Copyright 2026 {data.hero.brandName}. All rights reserved.</span>

        <button
          type="button"
          onClick={onBackToTop}
          className="inline-flex items-center gap-2 text-[#000000] hover:opacity-65 transition-opacity cursor-pointer uppercase tracking-[0.1em] font-bold whitespace-nowrap"
        >
          <span>Back to top</span>
          <ArrowUp size={14} weight="bold" />
        </button>
      </div>
    </footer>
  );
}
