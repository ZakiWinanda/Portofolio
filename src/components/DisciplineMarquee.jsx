import { usePortfolioData } from '../context/usePortfolioData';

export function DisciplineMarquee() {
  const { data } = usePortfolioData();
  const repeated = [...data.disciplines, ...data.disciplines];

  return (
    <div className="marquee-shell overflow-hidden bg-[var(--bg-dark)] py-8 select-none -mt-px">
      <div className="marquee-runner flex items-center gap-12">
        {repeated.map((label, idx) => (
          <div key={`${label}-${idx}`} className="flex items-center gap-12 shrink-0">
            <span className="font-[family-name:var(--font-display)] text-base md:text-xl font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)] whitespace-nowrap">
              {label}
            </span>
            <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--accent)]" aria-hidden="true">
              /
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
