import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, useReducedMotion } from 'motion/react';
import { usePortfolioData } from '../context/usePortfolioData';
import { SplitWordHeading } from './SplitWordHeading';

gsap.registerPlugin(ScrollTrigger);

/**
 * Staggered Filmstrip Horizontal Showcase:
 * Alternates portrait and widescreen frames with vertical offsets along a native sticky
 * horizontal runway scrubbed by GSAP ScrollTrigger.
 */
export function HorizontalShowcase() {
  const { data } = usePortfolioData();
  const wrapRef = useRef(null);
  const trackRef = useRef(null);
  const progressRef = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const wrap = wrapRef.current;
    const track = trackRef.current;
    if (reduceMotion || !wrap || !track) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px)', () => {
      const updateRunwayHeight = () => {
        const distance = Math.max(0, track.scrollWidth - window.innerWidth);
        wrap.style.height = `${window.innerHeight + distance}px`;
        return distance;
      };

      updateRunwayHeight();

      const scrollTween = gsap.to(track, {
        x: () => -Math.max(0, track.scrollWidth - window.innerWidth),
        ease: 'none',
        scrollTrigger: {
          trigger: wrap,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.25,
          invalidateOnRefresh: true,
          onRefreshInit: updateRunwayHeight,
        },
      });

      if (progressRef.current) {
        gsap.fromTo(
          progressRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: wrap,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.25,
              invalidateOnRefresh: true,
            },
          }
        );
      }

      const images = gsap.utils.toArray('.h-slide-img', track);
      images.forEach((img) => {
        gsap.fromTo(
          img,
          { xPercent: -7, scale: 1.16 },
          {
            xPercent: 7,
            scale: 1.16,
            ease: 'none',
            scrollTrigger: {
              trigger: img.closest('.h-slide-card'),
              containerAnimation: scrollTween,
              start: 'left right',
              end: 'right left',
              scrub: true,
            },
          }
        );
      });

      return () => {
        wrap.style.height = '';
      };
    });

    return () => {
      mm.revert();
      wrap.style.height = '';
    };
  }, [reduceMotion, data.gallery.length]);

  return (
    <section
      id="gallery"
      ref={wrapRef}
      className="relative bg-[var(--bg-dark)] text-[var(--ink-light)] -mt-px"
    >
      <div className="md:sticky md:top-0 md:min-h-[100dvh] md:h-[100dvh] overflow-hidden flex flex-col justify-between py-20 md:py-16">
        <div className="max-w-[1400px] w-full mx-auto px-5 md:px-12 flex flex-col md:flex-row md:items-end justify-between gap-5 md:gap-6">
          <div className="max-w-2xl">
            <SplitWordHeading
              text="Photography archive captured across quiet streets and light."
              highlightWord="Photography"
              className="font-[family-name:var(--font-display)] text-3xl sm:text-5xl font-bold tracking-[-0.035em] leading-[1.06]"
            />
          </div>

          <div className="flex md:hidden items-center justify-between text-[11px] font-[family-name:var(--font-mono)] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            <span>Photo Archive</span>
            <span className="text-[var(--accent)]">Swipe frames &rarr;</span>
          </div>

          <div className="hidden md:flex flex-col items-end gap-2 w-56">
            <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--ink-muted)]">
              Photo Archive
            </span>
            <div className="w-full h-[2px] bg-white/10 overflow-hidden">
              <div
                ref={progressRef}
                className="h-full w-full bg-[var(--accent)] origin-left scale-x-0"
              />
            </div>
          </div>
        </div>

        {/* Mobile Touch-Swipe Filmstrip Carousel + Desktop GSAP Scroll-Scrubbed Track */}
        <div
          ref={trackRef}
          className="mt-8 md:mt-0 px-5 md:px-12 flex flex-row items-center gap-4 md:gap-12 overflow-x-auto md:overflow-visible snap-x snap-mandatory md:snap-none no-scrollbar md:w-max will-change-transform"
        >
          {data.gallery.map((item, idx) => {
            const isPortrait = item.ratio ? item.ratio === 'portrait' : idx % 2 === 0;
            const widthClass = isPortrait
              ? 'w-[74vw] max-w-[300px] md:max-w-none md:w-[27vw] lg:w-[23vw]'
              : 'w-[84vw] max-w-[360px] md:max-w-none md:w-[44vw] lg:w-[36vw]';
            const aspectClass = isPortrait
              ? 'aspect-[3/4]'
              : 'aspect-[4/3] md:aspect-[16/10]';
            const offsetClass = isPortrait ? 'md:-translate-y-4' : 'md:translate-y-5';

            return (
              <motion.article
                key={item.id}
                whileHover={reduceMotion ? undefined : { y: -6 }}
                transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                className={`h-slide-card group snap-center md:snap-none ${widthClass} ${offsetClass} shrink-0`}
              >
                <div className={`relative ${aspectClass} w-full rounded-[4px] overflow-hidden bg-[var(--bg-dark)]`}>
                  <img
                    src={item.image}
                    alt={item.alt}
                    className="h-slide-img w-full h-full object-cover will-change-transform"
                  />
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-4">
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-lg md:text-xl font-bold tracking-[-0.02em] text-[var(--ink-light)]">
                      {item.title}
                    </h3>
                    <p className="text-xs md:text-sm text-[var(--ink-muted)] mt-0.5">{item.role}</p>
                  </div>
                  <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--ink-muted)] tabular-nums">
                    {item.year}
                  </span>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
