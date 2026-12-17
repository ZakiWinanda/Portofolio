import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useReducedMotion } from 'motion/react';
import { Z_INDEX } from '../constants/zIndex';
import { BalloonSculpture } from './BalloonSculptures';

const BALLOON_SHAPES = ['dog', 'bear', 'bow', 'heart', 'letter'];

export function OpeningCurtain({ onRevealStart, onComplete }) {
  const curtainRef = useRef(null);
  const zLetterRef = useRef(null);
  const balloonWrapRef = useRef(null);
  const counterRef = useRef(null);

  const [shapeIndex, setShapeIndex] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) {
      onRevealStart?.();
      onComplete?.();
      return;
    }

    const zEl = zLetterRef.current;
    const balloonEl = balloonWrapRef.current;
    const curtainEl = curtainRef.current;
    const countEl = counterRef.current;
    if (!zEl || !balloonEl || !curtainEl || !countEl) return;

    // Initial state: Z alone centered horizontally, balloon hidden
    const rowGap = window.innerWidth >= 640 ? 28 : 16;
    const shiftToCenter = (balloonEl.offsetWidth + rowGap) * 0.5;
    gsap.set(zEl, { x: shiftToCenter, y: 0, opacity: 1 });
    gsap.set(balloonEl, { scale: 0.72, opacity: 0, x: 18 });

    // Beat 1 -> Beat 2: Hold Z calmly at center, then glide left slowly & smoothly
    const introTl = gsap.timeline();
    introTl
      .to(zEl, {
        x: 0,
        duration: 1.45,
        delay: 0.85,
        ease: 'power2.inOut',
      })
      .to(
        balloonEl,
        {
          scale: 1,
          opacity: 1,
          x: 0,
          duration: 0.85,
          ease: 'power3.out',
        },
        '-=0.55'
      );

    // Direct DOM counter update (zero React re-renders per frame -> silky smooth Z glide)
    const totalMs = 6800;
    const start = performance.now();
    let lastSwap = start;
    let lastDisplayed = 100;
    let rafId;
    let exited = false;

    const tick = (now) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / totalMs);
      const eased = 1 - Math.pow(1 - progress, 1.25);
      const nextCount = Math.max(0, Math.round(100 * (1 - eased)));

      if (nextCount !== lastDisplayed) {
        lastDisplayed = nextCount;
        countEl.textContent = String(nextCount).padStart(3, '0');
      }

      if (elapsed > 2200 && now - lastSwap >= 360 && progress < 0.96) {
        lastSwap = now;
        setShapeIndex((prev) => (prev + 1) % BALLOON_SHAPES.length);
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!exited) {
        exited = true;

        // Beat 3 -> Beat 4: Balloon exits, Z glides back smoothly to center,
        // pauses briefly, rises up, and white curtain slides slowly upward.
        const exitTl = gsap.timeline({
          onComplete: () => onComplete?.(),
        });

        exitTl
          .to(balloonEl, {
            scale: 0.65,
            opacity: 0,
            duration: 0.55,
            ease: 'power2.in',
          })
          .to(
            zEl,
            {
              x: shiftToCenter,
              duration: 0.95,
              ease: 'power2.inOut',
            },
            '-=0.2'
          )
          .to(
            countEl,
            {
              opacity: 0,
              duration: 0.4,
              ease: 'power2.out',
            },
            '<'
          )
          .to(zEl, {
            y: -90,
            opacity: 0,
            duration: 0.75,
            delay: 0.15,
            ease: 'power3.in',
          })
          .to(
            curtainEl,
            {
              yPercent: -100,
              duration: 1.65,
              ease: 'power3.inOut',
              onStart: () => {
                window.setTimeout(() => onRevealStart?.(), 680);
              },
            },
            '-=0.45'
          );
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      introTl.kill();
    };
  }, [reduceMotion, onRevealStart, onComplete]);

  if (reduceMotion) return null;

  const currentKind = BALLOON_SHAPES[shapeIndex];

  return (
    <div
      ref={curtainRef}
      aria-hidden="true"
      className="fixed inset-0 bg-[#ffffff] text-[#000000] flex flex-col items-center justify-between py-10 px-6 select-none will-change-transform"
      style={{ zIndex: Z_INDEX.openingCurtain }}
    >
      <div className="h-4" />

      {/* Center Lockup: Z starts centered -> glides slowly left -> reveals organic 3D balloon */}
      <div className="flex items-center justify-center gap-4 sm:gap-7">
        <span
          ref={zLetterRef}
          className="font-[family-name:var(--font-display)] font-extrabold leading-none tracking-[-0.05em] text-[#000000] inline-block will-change-transform"
          style={{ fontSize: 'clamp(4rem, 11vw, 8.5rem)' }}
        >
          Z
        </span>

        <div
          ref={balloonWrapRef}
          className="w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 flex items-center justify-center will-change-transform"
        >
          <BalloonSculpture kind={currentKind} />
        </div>
      </div>

      {/* Bottom Center 3-Digit Countdown to 000 */}
      <div
        ref={counterRef}
        className="font-[family-name:var(--font-mono)] text-xs sm:text-sm font-semibold tracking-[0.16em] text-[#000000] tabular-nums"
      >
        100
      </div>
    </div>
  );
}
