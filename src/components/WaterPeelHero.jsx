import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Waves } from '@phosphor-icons/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'motion/react';
import { Z_INDEX } from '../constants/zIndex';
import { usePortfolioData } from '../context/usePortfolioData';
import {
  createFoamTextureCanvas,
  createOrnamentTextureCanvas,
} from '../utils/underlayTextures';
import { createCanvas2DFluidEngine, createWebGLFluidEngine } from '../utils/waterFluidEngine';

gsap.registerPlugin(ScrollTrigger);

/**
 * Measures the exact pixel left edge, width, font styling, letter-spacing, and true CSS
 * alphabetic baseline Y (via a zero-width align-baseline probe) of ZAIKCHI.
 */
function measureHeadlineLine(stageEl, spanEl, rawText) {
  if (!stageEl || !spanEl) return null;
  const hRect = stageEl.getBoundingClientRect();
  const sRect = spanEl.getBoundingClientRect();
  const computed = window.getComputedStyle(spanEl);
  const probeEl = spanEl.querySelector('.baseline-probe');
  const probeRect = probeEl ? probeEl.getBoundingClientRect() : null;

  const fontSize = parseFloat(computed.fontSize) || 96;
  const baselineY = probeRect
    ? probeRect.top - hRect.top
    : sRect.top - hRect.top + sRect.height * 0.82;

  return {
    text: (rawText || '').toUpperCase(),
    fontSize,
    fontWeight: computed.fontWeight || '800',
    fontFamily: computed.fontFamily || '"Syne", sans-serif',
    letterSpacing:
      computed.letterSpacing && computed.letterSpacing !== 'normal'
        ? computed.letterSpacing
        : `${-0.045 * fontSize}px`,
    left: sRect.left - hRect.left,
    width: sRect.width,
    baselineY,
  };
}

function drawLinesSilhouette(ctx, lines) {
  const placedLines = [];

  lines.forEach((line) => {
    if (!line || !line.text) return;
    ctx.save();
    ctx.font = `${line.fontWeight} ${line.fontSize}px ${line.fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) {
      ctx.letterSpacing = line.letterSpacing;
    }

    const measuredW = ctx.measureText(line.text).width;
    const scaleX = measuredW > 0 && line.width > 0 ? line.width / measuredW : 1;

    ctx.translate(line.left, line.baselineY);
    ctx.scale(scaleX, 1);
    ctx.fillText(line.text, 0, 0);
    ctx.restore();

    placedLines.push({ ...line, scaleX });
  });

  return placedLines;
}

function drawTextureCover(ctx, source, width, height, shiftX = 0, shiftY = 0) {
  const srcW = source.naturalWidth || source.width || width;
  const srcH = source.naturalHeight || source.height || height;
  if (!srcW || !srcH) return;

  const scale = Math.max((width * 1.12) / srcW, (height * 1.12) / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const x = (width - drawW) * 0.5 + shiftX;
  const y = (height - drawH) * 0.5 + shiftY;
  ctx.drawImage(source, x, y, drawW, drawH);
}

function renderMaterialToCanvas(
  targetCanvas,
  width,
  height,
  scale,
  lineMetrics,
  styleId,
  textures,
  accentColor,
  timeSec
) {
  const cw = Math.max(1, Math.floor(width * scale));
  const ch = Math.max(1, Math.floor(height * scale));
  if (targetCanvas.width !== cw || targetCanvas.height !== ch) {
    targetCanvas.width = cw;
    targetCanvas.height = ch;
  }

  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.clearRect(0, 0, cw, ch);
  ctx.scale(scale, scale);

  ctx.fillStyle = '#ffffff';
  const placedLines = drawLinesSilhouette(ctx, lineMetrics);

  ctx.globalCompositeOperation = 'source-in';
  const panX = Math.sin(timeSec * 0.45) * 24;
  const panY = Math.cos(timeSec * 0.35) * 16;

  if (styleId === 'neon-ink') {
    ctx.fillStyle = '#111114';
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'source-atop';
    ctx.lineJoin = 'round';
    ctx.shadowColor = accentColor;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 4;
    ctx.strokeStyle = accentColor;
    placedLines.forEach((line) => {
      ctx.save();
      ctx.font = `${line.fontWeight} ${line.fontSize}px ${line.fontFamily}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      if ('letterSpacing' in ctx) {
        ctx.letterSpacing = line.letterSpacing;
      }
      ctx.translate(line.left, line.baselineY);
      ctx.scale(line.scaleX, 1);
      ctx.strokeText(line.text, 0, 0);
      ctx.restore();
    });
  } else if (styleId === 'chrome' && textures.chrome?.complete && textures.chrome.naturalWidth > 0) {
    drawTextureCover(ctx, textures.chrome, width, height, panX, panY);
  } else if (styleId === 'color' && textures.color?.complete && textures.color.naturalWidth > 0) {
    drawTextureCover(ctx, textures.color, width, height, -panX, panY * 0.8);
  } else if (styleId === 'foam' && textures.foam) {
    drawTextureCover(ctx, textures.foam, width, height, panX * 0.8, -panY);
  } else if (styleId === 'ornament' && textures.ornament) {
    drawTextureCover(ctx, textures.ornament, width, height, -panX * 0.9, -panY * 0.7);
  }

  if (styleId !== 'neon-ink') {
    ctx.globalCompositeOperation = 'source-atop';
    const sheen = ctx.createLinearGradient(0, height * 0.2, 0, height * 0.8);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
    sheen.addColorStop(1, 'rgba(0, 0, 0, 0.32)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}

const MATERIAL_SEQUENCE = ['chrome', 'color', 'foam', 'ornament', 'neon-ink'];

/**
 * Draws Layer 2 (only ZAIKCHI and Z on pure #ffffff white).
 */
function paintAnimatedUnderlay(
  underlayCanvas,
  layerCanvasA,
  layerCanvasB,
  width,
  height,
  scale,
  lineMetrics,
  portraitRect,
  textures,
  heroData,
  accentColor,
  timeSec
) {
  const cw = Math.max(1, Math.floor(width * scale));
  const ch = Math.max(1, Math.floor(height * scale));
  if (underlayCanvas.width !== cw || underlayCanvas.height !== ch) {
    underlayCanvas.width = cw;
    underlayCanvas.height = ch;
  }

  const ctx = underlayCanvas.getContext('2d');
  if (!ctx) return;

  const segmentDuration = 2.4;
  const fadeDuration = 0.65;
  const totalCycle = segmentDuration * MATERIAL_SEQUENCE.length;
  const t = timeSec % totalCycle;
  const idxA = Math.floor(t / segmentDuration) % MATERIAL_SEQUENCE.length;
  const idxB = (idxA + 1) % MATERIAL_SEQUENCE.length;
  const localT = t % segmentDuration;
  const blend =
    localT > segmentDuration - fadeDuration
      ? (localT - (segmentDuration - fadeDuration)) / fadeDuration
      : 0;
  const smoothBlend = blend * blend * (3 - 2 * blend);

  // Pure #ffffff white Layer 2 beneath the black Hero
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Proportional inverted Z sculpture seamlessly blended onto pure #ffffff
  if (portraitRect && textures.portrait?.complete && textures.portrait.naturalWidth > 0) {
    const srcW = textures.portrait.naturalWidth;
    const srcH = textures.portrait.naturalHeight;
    const scaleFit = Math.max(portraitRect.width / srcW, portraitRect.height / srcH);
    const drawW = srcW * scaleFit;
    const drawH = srcH * scaleFit;
    const drawX = portraitRect.x + (portraitRect.width - drawW) * 0.5;
    const drawY = portraitRect.y + (portraitRect.height - drawH) * 0.5;

    ctx.save();
    ctx.beginPath();
    ctx.rect(portraitRect.x, portraitRect.y, portraitRect.width, portraitRect.height);
    ctx.clip();
    ctx.globalCompositeOperation = 'multiply';
    ctx.filter = 'invert(1) contrast(1.28) brightness(1.08)';
    ctx.drawImage(textures.portrait, drawX, drawY, drawW, drawH);
    ctx.restore();
  }
  ctx.restore();

  renderMaterialToCanvas(
    layerCanvasA,
    width,
    height,
    scale,
    lineMetrics,
    MATERIAL_SEQUENCE[idxA],
    textures,
    accentColor,
    timeSec
  );

  ctx.save();
  ctx.globalAlpha = 1 - smoothBlend;
  ctx.drawImage(layerCanvasA, 0, 0);
  ctx.restore();

  if (smoothBlend > 0.005) {
    renderMaterialToCanvas(
      layerCanvasB,
      width,
      height,
      scale,
      lineMetrics,
      MATERIAL_SEQUENCE[idxB],
      textures,
      accentColor,
      timeSec
    );
    ctx.save();
    ctx.globalAlpha = smoothBlend;
    ctx.drawImage(layerCanvasB, 0, 0);
    ctx.restore();
  }

  // Subtle accent caption on Layer 2
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = accentColor;
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText(heroData.underlayKicker.toUpperCase(), width >= 768 ? 48 : 20, height - 46);
  ctx.fillStyle = '#111114';
  ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(heroData.underlayCaption, width >= 768 ? 48 : 20, height - 28);
  ctx.restore();
}

export function WaterPeelHero({ onNavigate, revealActive }) {
  const { data } = usePortfolioData();
  const { hero, accentColor } = data;
  const runwayRef = useRef(null);
  const stageRef = useRef(null);
  const leftColRef = useRef(null);
  const leftExtrasRef = useRef(null);
  const line2BlockRef = useRef(null);
  const line3BlockRef = useRef(null);
  const statementRef = useRef(null);
  const ctaGroupRef = useRef(null);
  const rightMetaRef = useRef(null);
  const line1Ref = useRef(null);
  const portraitRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [pulseActive, setPulseActive] = useState(false);

  // 1. GSAP word-by-word entrance on ZAIKCHI when opening curtain slides up
  useEffect(() => {
    if (reduceMotion || !stageRef.current) return;
    const words = gsap.utils.toArray('.hero-word', stageRef.current);
    if (!words.length) return;

    if (!revealActive) {
      gsap.set(words, { yPercent: 118, opacity: 0 });
      return;
    }

    const tl = gsap.to(words, {
      yPercent: 0,
      opacity: 1,
      duration: 0.85,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      onComplete: () => {
        engineRef.current?.splat(0.24, 0.48, 220, -60, 0.0028, 0.9);
        window.setTimeout(() => {
          engineRef.current?.splat(0.36, 0.52, 260, 45, 0.0026, 0.85);
        }, 90);
      },
    });

    return () => tl.kill();
  }, [revealActive, reduceMotion]);

  // 2. Sequential scroll-driven sticky progression:
  // Initially only ZAIKCHI + Z centered; each scroll step sequentially reveals:
  // CRAFTED IN -> MOTION -> Statement -> CTA buttons & links.
  useEffect(() => {
    if (
      reduceMotion ||
      !runwayRef.current ||
      !leftColRef.current ||
      !leftExtrasRef.current
    ) {
      return;
    }

    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px)', () => {
      const getStartY = () => {
        const extrasH = leftExtrasRef.current ? leftExtrasRef.current.offsetHeight : 300;
        return extrasH * 0.5;
      };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: runwayRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.25,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (ctaGroupRef.current) {
              ctaGroupRef.current.style.pointerEvents = self.progress > 0.78 ? 'auto' : 'none';
            }
            if (rightMetaRef.current) {
              rightMetaRef.current.style.pointerEvents = self.progress > 0.78 ? 'auto' : 'none';
            }
          },
        },
      });

      // ZAIKCHI glides gradually upward across the full runway
      tl.fromTo(
        leftColRef.current,
        { y: () => getStartY() },
        { y: 0, duration: 0.94, ease: 'none' },
        0
      );

      // Step 1: CRAFTED IN
      if (line2BlockRef.current) {
        tl.fromTo(
          line2BlockRef.current,
          { opacity: 0, y: 28 },
          { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' },
          0.04
        );
      }

      // Step 2: MOTION
      if (line3BlockRef.current) {
        tl.fromTo(
          line3BlockRef.current,
          { opacity: 0, y: 28 },
          { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' },
          0.28
        );
      }

      // Step 3: Statement bio paragraph
      if (statementRef.current) {
        tl.fromTo(
          statementRef.current,
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' },
          0.52
        );
      }

      // Step 4: Start a project, Explore archive, Ripple + bottom right links
      if (ctaGroupRef.current) {
        tl.fromTo(
          ctaGroupRef.current,
          { opacity: 0, y: 22 },
          { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out' },
          0.76
        );
      }

      if (rightMetaRef.current) {
        tl.fromTo(
          rightMetaRef.current,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out' },
          0.76
        );
      }
    });

    return () => mm.revert();
  }, [reduceMotion, hero]);

  // 3. WebGL2 / Canvas2D liquid peel simulation + live Layer 2 (ZAIKCHI + Z only)
  useEffect(() => {
    const stageEl = stageRef.current;
    const canvas = canvasRef.current;
    if (!stageEl || !canvas || reduceMotion) return;

    const underlayCanvas = document.createElement('canvas');
    const layerCanvasA = document.createElement('canvas');
    const layerCanvasB = document.createElement('canvas');

    const chromeImg = new Image();
    chromeImg.src = '/images/tex-chrome-balloon.jpg';
    const colorImg = new Image();
    colorImg.src = '/images/tex-color-balloons.jpg';
    const portraitImg = new Image();
    portraitImg.src = hero.portrait;

    const textures = {
      chrome: chromeImg,
      color: colorImg,
      portrait: portraitImg,
      foam: createFoamTextureCanvas(960, 540),
      ornament: createOrnamentTextureCanvas(960, 540),
    };

    let stageWidth = stageEl.clientWidth || window.innerWidth;
    let stageHeight = stageEl.clientHeight || window.innerHeight;
    let underlayScale = 1;

    const collectMetrics = () => {
      const line1 = measureHeadlineLine(stageEl, line1Ref.current, hero.brandName);
      const lines = line1 ? [line1] : [];

      let pRect = null;
      if (portraitRef.current) {
        const hR = stageEl.getBoundingClientRect();
        const r = portraitRef.current.getBoundingClientRect();
        pRect = {
          x: r.left - hR.left,
          y: r.top - hR.top,
          width: r.width,
          height: r.height,
        };
      }
      return { lines, pRect };
    };

    let cached = collectMetrics();

    const syncCanvasSize = () => {
      const rect = stageEl.getBoundingClientRect();
      stageWidth = Math.max(1, rect.width);
      stageHeight = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(stageWidth * dpr));
      canvas.height = Math.max(1, Math.floor(stageHeight * dpr));

      underlayScale = Math.min(dpr, 1440 / stageWidth);
      cached = collectMetrics();
      paintAnimatedUnderlay(
        underlayCanvas,
        layerCanvasA,
        layerCanvasB,
        stageWidth,
        stageHeight,
        underlayScale,
        cached.lines,
        cached.pRect,
        textures,
        hero,
        accentColor,
        0
      );
      engineRef.current?.resize();
    };

    syncCanvasSize();

    const engine =
      createWebGLFluidEngine(canvas, underlayCanvas) ||
      createCanvas2DFluidEngine(canvas, underlayCanvas);
    engineRef.current = engine;

    const refreshMetrics = () => {
      cached = collectMetrics();
      paintAnimatedUnderlay(
        underlayCanvas,
        layerCanvasA,
        layerCanvasB,
        stageWidth,
        stageHeight,
        underlayScale,
        cached.lines,
        cached.pRect,
        textures,
        hero,
        accentColor,
        performance.now() / 1000
      );
      engineRef.current?.uploadUnderlay();
    };

    chromeImg.onload = refreshMetrics;
    colorImg.onload = refreshMetrics;
    portraitImg.onload = refreshMetrics;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(refreshMetrics);
    }

    const resizeObserver = new ResizeObserver(syncCanvasSize);
    resizeObserver.observe(stageEl);
    if (line1Ref.current) resizeObserver.observe(line1Ref.current);

    let lastX = null;
    let lastY = null;
    let lastClientX = null;
    let lastClientY = null;

    const handlePointerMove = (e) => {
      if (!engineRef.current) return;
      if (lastClientX === e.clientX && lastClientY === e.clientY) return;
      const rect = stageEl.getBoundingClientRect();
      if (e.clientY < rect.top || e.clientY > rect.bottom) return;

      const xNorm = (e.clientX - rect.left) / Math.max(1, rect.width);
      const yNorm = (e.clientY - rect.top) / Math.max(1, rect.height);

      if (lastX === null) {
        lastX = xNorm;
        lastY = yNorm;
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        engineRef.current.splat(xNorm, yNorm, 45, -45, 0.0022, 0.85);
        return;
      }

      const rawDx = xNorm - lastX;
      const rawDy = yNorm - lastY;
      const dist = Math.hypot(rawDx, rawDy);
      if (dist < 0.0015) return;

      const steps = Math.min(8, Math.max(1, Math.ceil(dist / 0.015)));
      const dx = Math.max(-420, Math.min(420, rawDx * 3200));
      const dy = Math.max(-420, Math.min(420, rawDy * 3200));
      const radius = Math.min(0.0038, 0.0018 + dist * 0.025);
      const strength = Math.min(0.95, 0.72 + dist * 2.5);

      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        engineRef.current.splat(
          lastX + rawDx * t,
          lastY + rawDy * t,
          dx / steps,
          dy / steps,
          radius,
          strength
        );
      }

      lastX = xNorm;
      lastY = yNorm;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
    };

    const handlePointerLeave = () => {
      lastX = null;
      lastY = null;
      lastClientX = null;
      lastClientY = null;
    };

    stageEl.addEventListener('pointerdown', handlePointerMove, { passive: true });
    stageEl.addEventListener('pointermove', handlePointerMove, { passive: true });
    stageEl.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('resize', syncCanvasSize);

    let rafId;
    let prevTime = performance.now();

    const animate = (now) => {
      const dt = Math.max(0.004, (now - prevTime) / 1000);
      prevTime = now;
      const timeSec = now / 1000;

      const rect = stageEl.getBoundingClientRect();
      if (rect.bottom > -40 && engineRef.current) {
        // Re-measure live so Layer 2 ZAIKCHI tracks Layer 1 upward motion pixel-for-pixel
        cached = collectMetrics();
        paintAnimatedUnderlay(
          underlayCanvas,
          layerCanvasA,
          layerCanvasB,
          stageWidth,
          stageHeight,
          underlayScale,
          cached.lines,
          cached.pRect,
          textures,
          hero,
          accentColor,
          timeSec
        );
        engineRef.current.uploadUnderlay();
      }

      engineRef.current?.step(dt, timeSec);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      stageEl.removeEventListener('pointerdown', handlePointerMove);
      stageEl.removeEventListener('pointermove', handlePointerMove);
      stageEl.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('resize', syncCanvasSize);
      engineRef.current?.destroy();
    };
  }, [reduceMotion, hero, accentColor]);

  const triggerWaterWave = () => {
    if (!engineRef.current) return;
    setPulseActive(true);
    const points = [
      [0.2, 0.46, 320, 65],
      [0.45, 0.5, 290, -90],
      [0.72, 0.48, -260, 105],
    ];
    points.forEach(([x, y, dx, dy], idx) => {
      window.setTimeout(() => {
        engineRef.current?.splat(x, y, dx, dy, 0.0042, 0.95);
      }, idx * 75);
    });
    window.setTimeout(() => setPulseActive(false), 600);
  };

  return (
    <section
      id="hero"
      ref={runwayRef}
      className="relative bg-[var(--bg-dark)] text-[var(--ink-light)] md:h-[260dvh]"
    >
      <div
        ref={stageRef}
        className="md:sticky md:top-0 min-h-[100dvh] md:h-[100dvh] w-full overflow-hidden bg-[var(--bg-dark)] flex flex-col justify-between pt-24 pb-8 px-5 md:px-12 select-none"
      >
        <div className="max-w-[1400px] w-full mx-auto my-auto grid grid-cols-1 md:grid-cols-12 gap-7 md:gap-12 items-center">
          {/* Left Asymmetric Column: Centered on mobile below Z emblem, rises on scroll on desktop */}
          <div
            ref={leftColRef}
            className="order-2 md:order-1 md:col-span-8 min-w-0 flex flex-col items-start will-change-transform"
          >
            <h1 className="font-[family-name:var(--font-display)] font-extrabold uppercase tracking-[-0.045em] leading-[0.88] text-[var(--ink-light)] pointer-events-none text-[clamp(2.35rem,9.6vw,3.15rem)] md:text-[clamp(2.2rem,5.8vw,6.1rem)]">
              <span ref={line1Ref} className="inline-block whitespace-nowrap text-[var(--accent)]">
                {hero.brandName.split(/\s+/).map((word, idx, arr) => (
                  <span
                    key={`${word}-${idx}`}
                    className={`inline-block overflow-hidden align-bottom pb-[0.06em] -mb-[0.06em] ${
                      idx < arr.length - 1 ? 'mr-[0.26em]' : ''
                    }`}
                  >
                    <span className="hero-word inline-block will-change-transform">{word}</span>
                  </span>
                ))}
                <span
                  className="baseline-probe inline-block w-0 h-0 align-baseline"
                  aria-hidden="true"
                />
              </span>
            </h1>

            {/* Revealed sequentially step-by-step as ZAIKCHI glides upward on scroll */}
            <div ref={leftExtrasRef} className="flex flex-col items-start gap-5 md:gap-7 pt-1 w-full">
              <div className="font-[family-name:var(--font-display)] font-extrabold uppercase tracking-[-0.045em] leading-[0.88] text-[var(--ink-light)] pointer-events-none text-[clamp(2.35rem,9.6vw,3.15rem)] md:text-[clamp(2.2rem,5.8vw,6.1rem)]">
                <span ref={line2BlockRef} className="inline-block whitespace-nowrap will-change-transform">
                  {hero.headlineLine1}
                </span>
                <br />
                <span ref={line3BlockRef} className="inline-block whitespace-nowrap will-change-transform">
                  {hero.headlineLine2}
                </span>
              </div>

              <p
                ref={statementRef}
                className="relative text-sm sm:text-base md:text-lg text-[var(--ink-muted)] leading-relaxed max-w-[46ch] will-change-transform"
                style={{ zIndex: Z_INDEX.heroTopInteractive }}
              >
                {hero.statement}
              </p>

              <div
                ref={ctaGroupRef}
                className="relative flex flex-wrap items-center gap-2.5 md:gap-3 pointer-events-auto will-change-transform w-full sm:w-auto"
                style={{ zIndex: Z_INDEX.heroTopInteractive }}
              >
                <button
                  type="button"
                  onClick={() => onNavigate?.('#contact')}
                  className="inline-flex items-center gap-3 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] px-5 md:px-6 py-3 md:py-3.5 text-xs md:text-sm font-bold uppercase tracking-[0.08em] transition-transform duration-200 hover:brightness-110 active:scale-[0.98] whitespace-nowrap cursor-pointer"
                >
                  <span>{hero.ctaLabel}</span>
                  <ArrowRight size={16} weight="bold" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate?.('#work')}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-dark)] bg-[var(--bg-dark)] text-[var(--ink-light)] px-4 md:px-5 py-3 md:py-3.5 text-xs md:text-sm font-medium uppercase tracking-[0.06em] transition-colors duration-200 hover:border-white/40 active:scale-[0.98] whitespace-nowrap cursor-pointer"
                >
                  <span>{hero.secondaryLabel}</span>
                </button>

                {!reduceMotion && (
                  <button
                    type="button"
                    onClick={triggerWaterWave}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--border-dark)] bg-transparent text-[var(--ink-muted)] px-4 py-3 md:py-3.5 text-xs font-medium tracking-[0.04em] transition-colors duration-200 hover:text-[var(--ink-light)] hover:border-white/30 active:scale-[0.98] whitespace-nowrap cursor-pointer"
                    title="Trigger a temporary liquid peel across the hero surface"
                  >
                    <Waves
                      size={15}
                      weight="bold"
                      className={pulseActive ? 'text-[var(--accent)]' : ''}
                    />
                    <span>Ripple</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Asymmetric Column: Compact centered Z above lockup on mobile, side column on desktop */}
          <div className="order-1 md:order-2 md:col-span-4 flex flex-col gap-3 md:gap-4">
            <div
              ref={portraitRef}
              className="relative aspect-square w-[min(46vw,200px)] md:w-full md:max-w-[380px] mx-auto md:ml-auto md:mr-0 rounded-[4px] overflow-hidden bg-[var(--bg-dark)]"
            >
              <img
                src={hero.portrait}
                alt={hero.portraitAlt}
                className="w-full h-full object-contain"
              />
            </div>

            <div
              ref={rightMetaRef}
              className="hidden md:flex relative items-center justify-between text-xs font-[family-name:var(--font-mono)] text-[var(--ink-muted)] max-w-[380px] w-full md:ml-auto pointer-events-auto"
              style={{ zIndex: Z_INDEX.heroTopInteractive }}
            >
              <span>{hero.location}</span>
              <div className="flex items-center gap-4">
                {hero.socials.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="uppercase tracking-[0.08em] text-[var(--ink-light)] hover:text-[var(--accent)] transition-colors"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Clean mobile bottom bar */}
        <div
          className="md:hidden relative mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] font-[family-name:var(--font-mono)] text-[var(--ink-muted)] pointer-events-auto"
          style={{ zIndex: Z_INDEX.heroTopInteractive }}
        >
          <span>{hero.location}</span>
          <div className="flex items-center gap-4">
            {hero.socials.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="uppercase tracking-[0.08em] text-[var(--ink-light)] hover:text-[var(--accent)] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>

        {/* Liquid Water Peel Canvas Layer (ZAIKCHI + Z only on pure white Layer 2) */}
        {!reduceMotion && (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ zIndex: Z_INDEX.heroWaterCanvas }}
          />
        )}
      </div>
    </section>
  );
}
