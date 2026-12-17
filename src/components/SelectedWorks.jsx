import { useEffect, useState } from 'react';
import { ArrowRight, X } from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Z_INDEX } from '../constants/zIndex';
import { usePortfolioData } from '../context/usePortfolioData';
import { ProjectCard } from './ProjectCard';
import { SplitWordHeading } from './SplitWordHeading';

export function SelectedWorks({ onNavigate }) {
  const { data } = usePortfolioData();
  const [selectedProject, setSelectedProject] = useState(null);
  const [activeFilter, setActiveFilter] = useState('All');
  const reduceMotion = useReducedMotion();

  const categories = ['All', ...Array.from(new Set(data.projects.map((p) => p.category)))];
  const filteredProjects =
    activeFilter === 'All'
      ? data.projects
      : data.projects.filter((p) => p.category === activeFilter);

  useEffect(() => {
    if (!selectedProject) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProject]);

  return (
    <section
      id="work"
      className={`relative z-10 bg-[var(--bg-dark)] text-[var(--ink-light)] pt-20 pb-20 md:pt-28 md:pb-36 px-5 md:px-10 ${
        reduceMotion ? '-mt-px' : '-mt-px md:-mt-[100vh]'
      }`}
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="mb-12 md:mb-16 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <span className="block font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.2em] text-[var(--accent)] mb-4">
              Selected Works
            </span>
            <SplitWordHeading
              text="Fullstack web builds, interface design, and photography."
              highlightWord="design"
              className="font-[family-name:var(--font-display)] text-3xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.035em] leading-[1.06]"
            />
          </div>

          {/* Interactive Motion Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const isActive = activeFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveFilter(cat)}
                  className={`relative px-4 py-2 rounded-full text-xs font-medium uppercase tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'text-[var(--accent-ink)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-light)]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="work-filter-pill"
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-[var(--accent)]"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-x-8 gap-y-16 md:gap-y-20">
          {filteredProjects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              onSelect={setSelectedProject}
            />
          ))}
        </div>
      </div>

      {/* Case Study Quick View Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProject(null)}
            className="fixed inset-0 bg-[#000000]/85 backdrop-blur-md flex items-center justify-center p-4 md:p-8"
            style={{ zIndex: Z_INDEX.modal }}
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.97 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="project-modal-title"
              className="relative w-full max-w-3xl max-h-[90dvh] overflow-y-auto bg-[var(--bg-dark)] border border-[var(--border-dark)] rounded-[4px] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project preview"
                className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-[#000000]/85 border border-white/15 flex items-center justify-center text-[var(--ink-light)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] transition-colors cursor-pointer"
              >
                <X size={18} weight="bold" />
              </button>

              <div className="aspect-[16/9] w-full overflow-hidden bg-black/30">
                <img
                  src={selectedProject.image}
                  alt={selectedProject.alt}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-[family-name:var(--font-mono)] text-[var(--ink-muted)]">
                  <span>{selectedProject.subtitle || selectedProject.category}</span>
                  <span>{selectedProject.year}</span>
                </div>

                <h3
                  id="project-modal-title"
                  className="mt-2 font-[family-name:var(--font-display)] text-2xl md:text-3xl font-bold tracking-[-0.02em] text-[var(--ink-light)]"
                >
                  {selectedProject.title}
                </h3>

                <p className="mt-3 text-sm md:text-base text-[var(--ink-muted)] leading-relaxed max-w-[60ch]">
                  {selectedProject.summary}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[var(--border-dark)]">
                  <div className="flex flex-wrap gap-2">
                    {selectedProject.deliverables.map((item) => (
                      <span
                        key={item}
                        className="px-3 py-1 rounded-[4px] bg-white/5 border border-white/10 text-xs text-[var(--ink-light)]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedProject.liveUrl || '#gallery';
                      setSelectedProject(null);
                      onNavigate?.(target);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>Explore archive</span>
                    <ArrowRight size={14} weight="bold" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
