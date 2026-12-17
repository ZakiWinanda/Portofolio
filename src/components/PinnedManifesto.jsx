import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'motion/react';
import { usePortfolioData } from '../context/usePortfolioData';
import { SplitWordHeading } from './SplitWordHeading';

gsap.registerPlugin(ScrollTrigger);

/**
 * Sticky Pinned Kinetic Aperture Section:
 * Left circular aperture rotates and scales smoothly during scroll scrub while
 * the right column steps through the manifesto pillars.
 */
export function PinnedManifesto() {
  const { data } = usePortfolioData();
  const trackRef = useRef(null);
  const apertureRef = useRef(null);
  const apertureImgRef = useRef(null);
  const progressBarRef = useRef(null);
  const [activeStage, setActiveStage] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion || !trackRef.current) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px)', () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: trackRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.25,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            const nextStage = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
            setActiveStage((prev) => (prev === nextStage ? prev : nextStage));
          },
        },
      });

      if (apertureRef.current) {
        tl.fromTo(
          apertureRef.current,
          { scale: 0.84, rotate: -12 },
          { scale: 1.04, rotate: 12, ease: 'none' },
          0
        );
      }

      if (apertureImgRef.current) {
        tl.fromTo(
          apertureImgRef.current,
          { yPercent: -10, scale: 1.24, rotate: 12 },
          { yPercent: 10, scale: 1.12, rotate: -12, ease: 'none' },
          0
        );
      }

      if (progressBarRef.current) {
        tl.fromTo(progressBarRef.current, { scaleY: 0 }, { scaleY: 1, ease: 'none' }, 0);
      }
    });

    return () => mm.revert();
  }, [reduceMotion]);

  return (
    <section
      id="process"
      ref={trackRef}
      className="relative bg-[var(--bg-dark)] text-[var(--ink-light)] md:h-[260dvh] -mt-px"
    >
      <div className="md:sticky md:top-0 min-h-0 md:h-[100dvh] md:overflow-hidden">
        <div className="max-w-[1400px] mx-auto h-full px-5 md:px-12 py-20 md:pt-24 md:pb-12 grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 items-center">
          {/* Left: Rotating & Scrubbed Circular Aperture Frame */}
          <div className="md:col-span-5 flex items-center justify-center">
            <div
              ref={apertureRef}
              className="relative w-[min(62vw,260px)] md:w-[min(78vw,420px)] aspect-square rounded-full overflow-hidden bg-[var(--bg-dark)] will-change-transform"
            >
              <img
                ref={apertureImgRef}
                src="/images/project_03.jpg"
                alt="Editorial motion and spatial framing study"
                className="w-full h-full object-cover will-change-transform"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-[#000000]/55 via-transparent to-transparent pointer-events-none" />
            </div>
          </div>

          {/* Right: Word-by-Word Heading + Scrubbed Pillar Sequence */}
          <div className="md:col-span-7 flex flex-col gap-7 md:gap-8">
            <SplitWordHeading
              text="Structure in code. Clarity in design. Honesty in light."
              highlightWord="design"
              className="font-[family-name:var(--font-display)] text-3xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.035em] leading-[1.06] text-balance"
            />

            <div className="relative flex gap-6 items-stretch">
              <div className="w-[2px] bg-white/10 overflow-hidden hidden md:block shrink-0">
                <div
                  ref={progressBarRef}
                  className="w-full h-full bg-[var(--accent)] origin-top scale-y-0"
                />
              </div>

              <div className="flex flex-col gap-5 md:gap-6 flex-1">
                {data.manifesto.map((stage, idx) => {
                  const isActive = idx === activeStage || reduceMotion;
                  return (
                    <div
                      key={stage.id}
                      className={`border-l-2 border-[var(--accent)]/40 pl-4 md:border-l-0 md:pl-0 transition-opacity duration-300 ${
                        isActive ? 'opacity-100' : 'opacity-100 md:opacity-35'
                      }`}
                    >
                      <h3 className="font-[family-name:var(--font-display)] text-lg md:text-xl font-bold tracking-[-0.02em] text-[var(--ink-light)] flex items-center gap-3">
                        <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--accent)]">
                          0{idx + 1}
                        </span>
                        <span>{stage.title}</span>
                      </h3>
                      <p className="mt-1.5 text-sm md:text-base text-[var(--ink-muted)] leading-relaxed max-w-[50ch]">
                        {stage.body}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
