import { useEffect, useRef } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';

gsap.registerPlugin(ScrollTrigger);

/**
 * Individual Project Card combining:
 * - Motion (`motion/react`) scroll-in stagger, 3D pointer tilt (via useMotionValue, never useState), and tactile hover
 * - GSAP ScrollTrigger scrub parallax on the inner image element
 */
export function ProjectCard({ project, index, onSelect }) {
  const parallaxImgRef = useRef(null);
  const frameRef = useRef(null);
  const reduceMotion = useReducedMotion();

  // Motion pointer-physics tilt (outside React render cycle)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 160, damping: 22 });
  const smoothY = useSpring(pointerY, { stiffness: 160, damping: 22 });
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [3.5, -3.5]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-3.5, 3.5]);

  // GSAP ScrollTrigger image parallax inside frame
  useEffect(() => {
    if (reduceMotion || !frameRef.current || !parallaxImgRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        parallaxImgRef.current,
        { yPercent: 0, scale: 1.16 },
        {
          yPercent: 10,
          scale: 1.16,
          ease: 'none',
          scrollTrigger: {
            trigger: frameRef.current,
            start: 'top 48%',
            end: 'bottom top',
            scrub: 0.7,
          },
        }
      );
    }, frameRef);

    return () => ctx.revert();
  }, [reduceMotion]);

  const handlePointerMove = (e) => {
    if (reduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  // Asymmetric layout spans (avoids uniform 3-column template)
  const layoutClasses =
    project.layout === 'wide'
      ? 'md:col-span-12'
      : project.layout === 'right'
        ? 'md:col-span-5 md:mt-20'
        : 'md:col-span-7';

  const aspectClasses =
    project.layout === 'wide'
      ? 'aspect-[16/9] md:aspect-[21/9]'
      : project.layout === 'right'
        ? 'aspect-[4/5]'
        : 'aspect-[16/11]';

  return (
    <motion.article
      initial={reduceMotion ? false : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{
        duration: 0.75,
        delay: index * 0.08,
        ease: [0.16, 1, 0.3, 1],
      }}
      style={reduceMotion ? undefined : { rotateX, rotateY, transformPerspective: 1100 }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      whileHover={reduceMotion ? undefined : { y: -6 }}
      whileTap={reduceMotion ? undefined : { scale: 0.985 }}
      className={`${layoutClasses} group cursor-pointer`}
    >
      <button
        type="button"
        onClick={() => onSelect(project)}
        className="w-full text-left block cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[4px]"
      >
        <div
          ref={frameRef}
          className={`relative w-full ${aspectClasses} rounded-[4px] overflow-hidden bg-[var(--bg-dark)] ring-1 ring-inset ring-white/10 transition-transform duration-300`}
        >
          <img
            ref={parallaxImgRef}
            src={project.image}
            alt={project.alt}
            className="w-full h-full object-cover will-change-transform transition-opacity duration-300 group-hover:opacity-90"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-[#000000]/65 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-300 pointer-events-none" />
        </div>

        {/* Metadata placed cleanly outside image (no pill spam overlaid on photos) */}
        <div className="mt-4 flex items-start justify-between gap-4">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-xl md:text-2xl font-bold tracking-[-0.02em] text-[var(--ink-light)] group-hover:text-[var(--accent)] transition-colors">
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
            <span className="w-8 h-8 rounded-full border border-[var(--border-dark)] flex items-center justify-center text-[var(--ink-light)] transition-all duration-300 group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-ink)] group-hover:border-[var(--accent)]">
              <ArrowUpRight size={15} weight="bold" />
            </span>
          </div>
        </div>
      </button>
    </motion.article>
  );
}
