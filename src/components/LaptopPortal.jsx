import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUpRight } from '@phosphor-icons/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, useReducedMotion } from 'motion/react';
import { usePortfolioData } from '../context/usePortfolioData';

gsap.registerPlugin(ScrollTrigger);

// Exact normalized optical bounds of the transparent screen opening in /images/tv_portal.png (1080x704)
const TV_SCREEN_BOX = {
  leftPct: 2.13,
  topPct: 2.415,
  widthPct: 95.741,
  heightPct: 84.091,
  centerXPct: 50.0,
  centerYPct: 44.46,
};

export function LaptopPortal({ onNavigate }) {
  const { data } = usePortfolioData();
  const sectionRef = useRef(null);
  const stickyRef = useRef(null);
  const tvStageRef = useRef(null);
  const screenSlotRef = useRef(null);
  const previewSurfaceRef = useRef(null);
  const hudRef = useRef(null);
  const glareRef = useRef(null);
  const navVermilionRef = useRef(false);
  const reduceMotion = useReducedMotion();

  const categories = ['All', ...Array.from(new Set(data.projects.map((p) => p.category)))];

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const stage = tvStageRef.current;
    const screenSlot = screenSlotRef.current;
    const preview = previewSurfaceRef.current;
    if (!section) return;

    const emitNavVermilion = (active) => {
      if (navVermilionRef.current === active) return;
      navVermilionRef.current = active;
      window.dispatchEvent(new CustomEvent('zaikchi:tv-nav-theme', { detail: { vermilion: active } }));
    };

    const mm = gsap.matchMedia();

    // Desktop (>= 768px): Full sticky zoom-in through TV glass into Selected Works
    if (!reduceMotion && sticky && stage && screenSlot && preview) {
      mm.add('(min-width: 768px)', () => {
        const computeMetrics = () => {
          stage.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';
          const stickyRect = sticky.getBoundingClientRect();
          const screenRect = screenSlot.getBoundingClientRect();
          const vw = Math.max(1, stickyRect.width);
          const vh = Math.max(1, stickyRect.height);
          const sw = Math.max(1, screenRect.width);
          const sh = Math.max(1, screenRect.height);

          const zoomScale = Math.max(vw / sw, vh / sh) * 1.04;
          const screenCenterX = screenRect.left - stickyRect.left + sw * 0.5;
          const screenCenterY = screenRect.top - stickyRect.top + sh * 0.5;
          const moveX = vw * 0.5 - screenCenterX;
          const moveY = vh * 0.5 - screenCenterY;

          const activeContentWidth = Math.min(vw, 1440);
          const startInnerScale = Math.min(sw / activeContentWidth, 1);
          const endInnerScale = 1 / zoomScale;
          // At rest (p=0), lift preview slightly to hide unused 72px navbar padding so headline & both cards frame crisply inside the TV glass
          const startPreviewY = -64 * startInnerScale;
          const overflowTopLocal = Math.max(0, (sh * zoomScale - vh) * 0.5) / zoomScale;

          return {
            zoomScale,
            moveX,
            moveY,
            screenCenterY,
            sh,
            startInnerScale,
            endInnerScale,
            startPreviewY,
            overflowTopLocal,
          };
        };

        let metrics = computeMetrics();
        let isFinished = false;

        const syncVisibility = (progress) => {
          const stickyTop = sticky.getBoundingClientRect().top;
          const finished = progress >= 0.992 || stickyTop < -0.5;
          if (finished === isFinished) return;
          isFinished = finished;
          sticky.style.visibility = finished ? 'hidden' : 'visible';
          sticky.style.opacity = finished ? '0' : '1';
        };

        const easeZoom = gsap.parseEase('power1.out');

        const applyProgress = (p, isActive = false) => {
          const zoomProgress = Math.min(1, Math.max(0, p / 0.985));
          const eased = easeZoom(zoomProgress);
          const curScale = 1 + (metrics.zoomScale - 1) * eased;
          const curX = metrics.moveX * eased;
          const curY = metrics.moveY * eased;

          stage.style.transform = `translate3d(${curX}px, ${curY}px, 0px) scale(${curScale})`;

          const previewScale =
            metrics.startInnerScale + (metrics.endInnerScale - metrics.startInnerScale) * eased;
          const previewY =
            metrics.startPreviewY + (metrics.overflowTopLocal - metrics.startPreviewY) * eased;
          preview.style.transform = `translate(-50%, ${previewY}px) scale(${previewScale})`;

          if (hudRef.current) {
            const hudFade = Math.max(0, 1 - p / 0.25);
            hudRef.current.style.opacity = String(hudFade);
          }

          if (glareRef.current) {
            const glareFade = Math.max(0, 1 - zoomProgress / 0.65);
            glareRef.current.style.opacity = String(glareFade);
          }

          syncVisibility(p);

          if (isActive && p < 0.992) {
            const currentScreenTop = metrics.screenCenterY + curY - (metrics.sh * curScale) * 0.5;
            emitNavVermilion(currentScreenTop > 72);
          } else if (p >= 0.992) {
            emitNavVermilion(false);
          }
        };

        applyProgress(0, false);

        const trigger = ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          invalidateOnRefresh: true,
          onRefresh: (self) => {
            metrics = computeMetrics();
            applyProgress(self.progress, self.isActive);
          },
          onUpdate: (self) => {
            applyProgress(self.progress, self.isActive);
          },
          onLeave: () => {
            syncVisibility(1);
            emitNavVermilion(false);
          },
          onLeaveBack: () => {
            applyProgress(0, false);
            emitNavVermilion(true);
          },
          onEnterBack: (self) => {
            applyProgress(self.progress, self.isActive);
          },
        });

        const navEnterTrigger = ScrollTrigger.create({
          trigger: section,
          start: 'top 72px',
          end: 'top top',
          onEnter: () => emitNavVermilion(true),
          onLeaveBack: () => emitNavVermilion(false),
        });

        const handleResize = () => {
          metrics = computeMetrics();
          applyProgress(trigger.progress, trigger.isActive);
        };
        window.addEventListener('resize', handleResize);

        return () => {
          window.removeEventListener('resize', handleResize);
          trigger.kill();
          navEnterTrigger.kill();
          emitNavVermilion(false);
        };
      });
    }

    // Mobile (< 768px): Sync navbar color directly with Vermilion showcase section boundaries
    mm.add('(max-width: 767px)', () => {
      const mobileNavTrigger = ScrollTrigger.create({
        trigger: section,
        start: 'top 72px',
        end: 'bottom 72px',
        onEnter: () => emitNavVermilion(true),
        onLeave: () => emitNavVermilion(false),
        onEnterBack: () => emitNavVermilion(true),
        onLeaveBack: () => emitNavVermilion(false),
      });

      return () => {
        mobileNavTrigger.kill();
        emitNavVermilion(false);
      };
    });

    return () => {
      mm.revert();
      emitNavVermilion(false);
    };
  }, [reduceMotion, data.projects]);

  return (
    <section
      id="tv-portal"
      ref={sectionRef}
      aria-label="Television Showcase Portal"
      className={`relative z-20 -mt-px ${
        reduceMotion
          ? 'bg-[var(--accent)] py-16 md:py-24 px-5 md:px-12'
          : 'bg-[var(--accent)] md:bg-transparent md:h-[190vh] md:pointer-events-none'
      }`}
    >
      {/* MOBILE (< 768px) & Reduced-Motion Dedicated Editorial TV Showcase */}
      <div className={reduceMotion ? 'block max-w-[900px] mx-auto' : 'md:hidden py-14 px-5'}>
        <div className="flex items-center justify-between text-[11px] font-[family-name:var(--font-mono)] font-medium uppercase tracking-[0.2em] text-[#000000]/80 mb-6">
          <span>Broadcast Portal</span>
          <span>Featured Preview</span>
        </div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.96 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full mx-auto aspect-[1080/704]"
        >
          {/* Scaled crisp live 16:9 showcase inside mobile TV bezel showing both web projects */}
          <div
            className="absolute overflow-hidden bg-[#000000] text-[var(--ink-light)] flex flex-col justify-between p-3 sm:p-4"
            style={{
              left: `${TV_SCREEN_BOX.leftPct}%`,
              top: `${TV_SCREEN_BOX.topPct}%`,
              width: `${TV_SCREEN_BOX.widthPct}%`,
              height: `${TV_SCREEN_BOX.heightPct}%`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-[family-name:var(--font-mono)] text-[9px] sm:text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">
                Selected Works
              </span>
              <span className="font-[family-name:var(--font-mono)] text-[9px] sm:text-[10px] text-[var(--ink-muted)]">
                Fullstack &bull; Design &bull; Photo
              </span>
            </div>

            <div className="grid grid-cols-12 gap-2.5 my-auto items-stretch">
              {data.projects.slice(0, 2).map((project, idx) => (
                <div
                  key={project.id}
                  className={`${idx === 0 ? 'col-span-7' : 'col-span-5'} flex flex-col`}
                >
                  <div className="relative aspect-[16/10] w-full rounded-[3px] overflow-hidden bg-[#000000] ring-1 ring-inset ring-white/10">
                    <img
                      src={project.image}
                      alt=""
                      className="w-full h-full object-cover scale-[1.08]"
                    />
                  </div>
                  <p className="font-[family-name:var(--font-display)] text-[10px] sm:text-xs font-bold tracking-[-0.02em] text-[var(--ink-light)] truncate mt-1.5">
                    {project.title}
                  </p>
                  <span className="text-[8px] sm:text-[10px] text-[var(--ink-muted)] truncate">
                    {project.subtitle}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-[family-name:var(--font-mono)] text-[var(--ink-muted)] pt-1 border-t border-white/10">
              <span>Zaikchi Studio</span>
              <span className="text-[var(--accent)]">{data.projects.length} Featured Works</span>
            </div>

            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(125deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.01) 38%, rgba(0,0,0,0.06) 100%)',
              }}
            />
          </div>

          <img
            src="/images/tv_portal.png"
            alt="Television frame showcasing Featured Work"
            className="relative z-10 w-full h-full object-fill pointer-events-none select-none"
          />
        </motion.div>

        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={() => onNavigate?.('#work')}
            className="inline-flex items-center gap-2.5 rounded-full bg-[#000000] text-[#f3f1ec] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] active:scale-[0.98] transition-transform cursor-pointer"
          >
            <span>Explore Selected Works</span>
            <ArrowDown size={15} weight="bold" />
          </button>
        </div>
      </div>

      {/* DESKTOP (>= 768px): Sticky Scale-Up Portal Zoom into Selected Works */}
      {!reduceMotion && (
        <div
          ref={stickyRef}
          className="hidden md:flex sticky top-0 h-[100vh] w-full overflow-hidden bg-[var(--accent)] items-center justify-center"
        >
          <div
            ref={hudRef}
            className="absolute top-24 inset-x-0 z-30 px-12 max-w-[1440px] mx-auto flex items-center justify-between text-xs font-[family-name:var(--font-mono)] font-medium uppercase tracking-[0.2em] text-[#000000]/80 pointer-events-none"
          >
            <span>Broadcast Portal</span>
            <span>Scroll to Enter Screen</span>
          </div>

          <div
            ref={tvStageRef}
            className="relative will-change-transform"
            style={{
              width: 'min(90vw, 960px, calc(72dvh * 1080 / 704))',
              aspectRatio: '1080 / 704',
              transformOrigin: `${TV_SCREEN_BOX.centerXPct}% ${TV_SCREEN_BOX.centerYPct}%`,
            }}
          >
            <div
              ref={screenSlotRef}
              className="absolute overflow-hidden bg-[#000000]"
              style={{
                left: `${TV_SCREEN_BOX.leftPct}%`,
                top: `${TV_SCREEN_BOX.topPct}%`,
                width: `${TV_SCREEN_BOX.widthPct}%`,
                height: `${TV_SCREEN_BOX.heightPct}%`,
              }}
            >
              <div
                ref={previewSurfaceRef}
                className="w-[100vw] min-h-[100vh] bg-[#000000] text-[var(--ink-light)] pt-28 pb-36 px-10 will-change-transform"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: '50%',
                  transformOrigin: 'top center',
                }}
              >
                <div className="max-w-[1440px] mx-auto">
                  <div className="mb-16 flex flex-row items-end justify-between gap-6">
                    <div className="max-w-3xl">
                      <span className="block font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.2em] text-[var(--accent)] mb-4">
                        Selected Works
                      </span>
                      <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.035em] leading-[1.06]">
                        Fullstack web builds, interface{' '}
                        <span className="text-[var(--accent)] italic">design,</span> and photography.
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {categories.map((cat, idx) => (
                        <span
                          key={cat}
                          className={`px-4 py-2 rounded-full text-xs font-medium uppercase tracking-[0.08em] whitespace-nowrap ${
                            idx === 0
                              ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                              : 'text-[var(--ink-muted)]'
                          }`}
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-12 gap-x-8 gap-y-20">
                    {data.projects.slice(0, 2).map((project) => {
                      const layoutClasses =
                        project.layout === 'wide'
                          ? 'col-span-12'
                          : project.layout === 'right'
                            ? 'col-span-5 mt-20'
                            : 'col-span-7';
                      const aspectClasses =
                        project.layout === 'wide'
                          ? 'aspect-[21/9]'
                          : project.layout === 'right'
                            ? 'aspect-[4/5]'
                            : 'aspect-[16/11]';

                      return (
                        <div key={project.id} className={layoutClasses}>
                          <div
                            className={`relative w-full ${aspectClasses} rounded-[4px] overflow-hidden bg-[var(--bg-dark)] ring-1 ring-inset ring-white/10`}
                          >
                            <img
                              src={project.image}
                              alt=""
                              className="w-full h-full object-cover scale-[1.16]"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#000000]/65 via-transparent to-transparent opacity-60 pointer-events-none" />
                          </div>

                          <div className="mt-4 flex items-start justify-between gap-4">
                            <div>
                              <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--ink-light)]">
                                {project.title}
                              </h3>
                              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                                {project.subtitle || project.category}
                              </p>
                            </div>

                            <div className="flex items-center gap-3 pt-1">
                              <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--ink-muted)] tabular-nums">
                                {project.year}
                              </span>
                              <span className="w-8 h-8 rounded-full border border-[var(--border-dark)] flex items-center justify-center text-[var(--ink-light)]">
                                <ArrowUpRight size={15} weight="bold" />
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div
                ref={glareRef}
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(125deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.01) 38%, rgba(0,0,0,0.06) 100%)',
                }}
              />
            </div>

            <img
              src="/images/tv_portal.png"
              alt="Television frame displaying Selected Works preview"
              className="relative z-10 w-full h-full object-fill pointer-events-none select-none"
            />
          </div>
        </div>
      )}
    </section>
  );
}
