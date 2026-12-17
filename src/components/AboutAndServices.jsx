import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CaretDown } from '@phosphor-icons/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { usePortfolioData } from '../context/usePortfolioData';
import { SplitWordHeading } from './SplitWordHeading';

gsap.registerPlugin(ScrollTrigger);

export function AboutAndServices({ onNavigate }) {
  const { data } = usePortfolioData();
  const { about, capabilities } = data;
  const portraitWrapRef = useRef(null);
  const portraitImgRef = useRef(null);
  const [openId, setOpenId] = useState(capabilities[0]?.id || null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion || !portraitWrapRef.current || !portraitImgRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        portraitImgRef.current,
        { yPercent: -8, scale: 1.14 },
        {
          yPercent: 8,
          scale: 1.14,
          ease: 'none',
          scrollTrigger: {
            trigger: portraitWrapRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.7,
          },
        }
      );
    }, portraitWrapRef);

    return () => ctx.revert();
  }, [reduceMotion]);

  return (
    <section
      id="about"
      className="relative bg-[var(--bg-dark)] text-[var(--ink-light)] py-20 md:py-36 px-5 md:px-12 -mt-px"
    >
      <div className="max-w-[1400px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-16 items-start">
        {/* Sticky Portrait Column with GSAP Parallax */}
        <div className="md:col-span-5 md:sticky md:top-24 flex flex-col gap-5 md:gap-6">
          <div
            ref={portraitWrapRef}
            className="relative aspect-[4/5] w-full max-w-[340px] md:max-w-none mx-auto md:mx-0 max-h-[58dvh] md:max-h-none rounded-[4px] overflow-hidden bg-[var(--bg-dark)]"
          >
            <img
              ref={portraitImgRef}
              src={about.portrait}
              alt={about.portraitAlt}
              className="w-full h-full object-cover will-change-transform"
            />
          </div>

          <div className="grid grid-cols-3 gap-3 md:gap-4 pt-4 border-t border-white/10">
            {about.metrics.map((metric) => (
              <div key={metric.label}>
                <span className="block font-[family-name:var(--font-mono)] text-sm sm:text-base md:text-lg font-medium text-[var(--ink-light)] tabular-nums">
                  {metric.value}
                </span>
                <span className="block text-[11px] md:text-xs text-[var(--ink-muted)] mt-1">
                  {metric.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bio + Interactive Capability Accordion Matrix */}
        <div className="md:col-span-7 flex flex-col gap-16">
          <div>
            <SplitWordHeading
              text={about.heading}
              highlightWord="Zaikchi"
              className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.035em] leading-[1.06]"
            />

            <div className="mt-8 flex flex-col gap-5 max-w-[60ch]">
              {about.paragraphs.map((p, idx) => (
                <motion.p
                  key={idx}
                  initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.6, delay: idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="text-base md:text-lg text-[var(--ink-muted)] leading-relaxed"
                >
                  {p}
                </motion.p>
              ))}
            </div>

            <div className="mt-8 md:mt-9">
              <button
                type="button"
                onClick={() => onNavigate?.('#contact')}
                className="w-full sm:w-auto justify-center inline-flex items-center gap-3 rounded-full bg-[var(--bg-dark)] border border-[var(--border-dark)] text-[var(--ink-light)] px-6 py-3.5 md:py-3 text-xs font-semibold uppercase tracking-[0.1em] hover:border-[var(--accent)] hover:text-[var(--accent)] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <span>Start a conversation</span>
                <ArrowRight size={15} weight="bold" />
              </button>
            </div>
          </div>

          {/* Interactive Capabilities Accordion */}
          <div id="services" className="flex flex-col gap-4">
            <h3 className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.2em] text-[var(--accent)] mb-2">
              Capabilities
            </h3>

            {capabilities.map((cap, idx) => {
              const isOpen = openId === cap.id;
              return (
                <motion.div
                  key={cap.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.55, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className={`rounded-[4px] border transition-colors duration-300 ${
                    isOpen
                      ? 'bg-[var(--bg-elevated)] border-[var(--accent)]/60'
                      : 'bg-[var(--bg-dark)] border-[var(--border-dark)] hover:border-white/25'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : cap.id)}
                    aria-expanded={isOpen}
                    className="w-full p-6 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="font-[family-name:var(--font-display)] text-lg md:text-xl font-bold tracking-[-0.02em] text-[var(--ink-light)]">
                      {cap.title}
                    </span>
                    <CaretDown
                      size={18}
                      weight="bold"
                      className={`shrink-0 transition-transform duration-300 ${
                        isOpen ? 'rotate-180 text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-6">
                          <p className="text-sm md:text-base text-[var(--ink-muted)] leading-relaxed max-w-[54ch]">
                            {cap.description}
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {cap.tags.map((tag) => (
                              <span
                                key={tag}
                                className="px-3 py-1 rounded-[4px] bg-white/5 border border-white/10 font-[family-name:var(--font-mono)] text-xs text-[var(--ink-light)]/90"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
