import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'motion/react';

gsap.registerPlugin(ScrollTrigger);

/**
 * GSAP + ScrollTrigger word-by-word scroll reveal heading.
 * Splits text into masked word tokens that rise into place as the heading enters view.
 */
export function SplitWordHeading({
  text,
  as: Tag = 'h2',
  className = '',
  highlightWord = '',
  highlightClassName = 'text-[var(--accent)] italic',
  scrub = false,
  start = 'top 86%',
}) {
  const containerRef = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion || !containerRef.current) return;

    const ctx = gsap.context(() => {
      const words = gsap.utils.toArray('.split-word-inner', containerRef.current);
      if (!words.length) return;

      gsap.fromTo(
        words,
        {
          yPercent: 115,
          opacity: 0,
          rotateZ: 1.5,
        },
        {
          yPercent: 0,
          opacity: 1,
          rotateZ: 0,
          duration: 0.78,
          stagger: 0.065,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: containerRef.current,
            start,
            end: scrub ? 'top 35%' : undefined,
            scrub: scrub ? 0.8 : false,
            once: !scrub,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [reduceMotion, scrub, start, text]);

  const tokens = text.trim().split(/\s+/);

  return (
    <Tag ref={containerRef} className={className} aria-label={text}>
      {tokens.map((word, index) => {
        const cleanWord = word.replace(/[.,!?]/g, '');
        const isHighlighted =
          highlightWord && cleanWord.toLowerCase() === highlightWord.toLowerCase();

        return (
          <span
            key={`${word}-${index}`}
            className={`inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em] pr-[0.16em] ${
              index < tokens.length - 1 ? 'mr-[0.1em]' : '-mr-[0.16em]'
            }`}
            aria-hidden="true"
          >
            <span
              className={`split-word-inner inline-block will-change-transform ${
                isHighlighted ? highlightClassName : ''
              }`}
            >
              {word}
            </span>
          </span>
        );
      })}
    </Tag>
  );
}
