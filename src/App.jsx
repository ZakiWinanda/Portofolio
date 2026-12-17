import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { MotionConfig } from 'motion/react';
import { AboutAndServices } from './components/AboutAndServices';
import { ContactSection } from './components/ContactSection';
import { DisciplineMarquee } from './components/DisciplineMarquee';
import { Footer } from './components/Footer';
import { HorizontalShowcase } from './components/HorizontalShowcase';
import { LaptopPortal } from './components/LaptopPortal';
import { LiquidWaveTransition } from './components/LiquidWaveTransition';
import { Navbar } from './components/Navbar';
import { OpeningCurtain } from './components/OpeningCurtain';
import { PinnedManifesto } from './components/PinnedManifesto';
import { SelectedWorks } from './components/SelectedWorks';
import { WaterPeelHero } from './components/WaterPeelHero';
import { Z_INDEX } from './constants/zIndex';
import { PortfolioProvider } from './context/PortfolioContext';

gsap.registerPlugin(ScrollTrigger);

// Hidden Admin CMS chunk is never fetched or rendered unless secret trigger is invoked
const LazyAdminCmsModal = lazy(() => import('./components/AdminCmsModal'));

const SECRET_HASH = '#zaikchi-studio';

function PortfolioShell() {
  const lenisRef = useRef(null);
  const [cmsOpen, setCmsOpen] = useState(() => window.location.hash === SECRET_HASH);
  const [curtainDone, setCurtainDone] = useState(false);
  const [heroRevealActive, setHeroRevealActive] = useState(false);

  // Secret keyboard shortcut (Ctrl+Shift+L or Alt+Shift+Z) & secret hash listener
  useEffect(() => {
    if (window.location.hash === SECRET_HASH) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }

    const onKeyDown = (e) => {
      const isCtrlShiftL = e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l';
      const isAltShiftZ = e.altKey && e.shiftKey && e.key.toLowerCase() === 'z';
      if (isCtrlShiftL || isAltShiftZ) {
        e.preventDefault();
        setCmsOpen((prev) => !prev);
      }
    };

    const onHashChange = () => {
      if (window.location.hash === SECRET_HASH) {
        setCmsOpen(true);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      ScrollTrigger.refresh();
      return;
    }

    const instance = new Lenis({
      duration: 1.35,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.85,
      touchMultiplier: 1.0,
    });

    lenisRef.current = instance;

    instance.on('scroll', () => {
      ScrollTrigger.update();
    });

    const tick = (time) => {
      instance.raf(time * 1000);
    };
    gsap.ticker.add(tick, false, true);
    gsap.ticker.lagSmoothing(0);

    let refreshTimer = null;
    const scheduleRefresh = () => {
      if (refreshTimer) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleRefresh);
    }

    window.addEventListener('load', scheduleRefresh);
    window.addEventListener('resize', scheduleRefresh);

    return () => {
      if (refreshTimer) window.clearTimeout(refreshTimer);
      window.removeEventListener('load', scheduleRefresh);
      window.removeEventListener('resize', scheduleRefresh);
      gsap.ticker.remove(tick);
      instance.destroy();
      lenisRef.current = null;
    };
  }, []);

  const handleRevealStart = useCallback(() => setHeroRevealActive(true), []);
  const handleCurtainComplete = useCallback(() => setCurtainDone(true), []);

  // Pause Lenis scroll until the opening curtain slides off-screen
  useEffect(() => {
    if (!lenisRef.current) return;
    if (!curtainDone) {
      lenisRef.current.stop();
    } else {
      lenisRef.current.start();
      ScrollTrigger.refresh();
    }
  }, [curtainDone]);

  const scrollToTarget = useCallback((selector) => {
    if (!selector) return;
    if (selector === '#hero') {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { duration: 1.4 });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const targetEl = document.querySelector(selector);
    if (!targetEl) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetEl, { offset: 0, duration: 1.4 });
    } else {
      targetEl.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="grain-overlay"
        aria-hidden="true"
        style={{ zIndex: Z_INDEX.grainOverlay }}
      />

      {!curtainDone && (
        <OpeningCurtain
          onRevealStart={handleRevealStart}
          onComplete={handleCurtainComplete}
        />
      )}

      <Navbar onNavigate={scrollToTarget} />

      <main>
        <WaterPeelHero
          onNavigate={scrollToTarget}
          revealActive={heroRevealActive}
        />
        <PinnedManifesto />
        <LiquidWaveTransition />
        <LaptopPortal onNavigate={scrollToTarget} />
        <LiquidWaveTransition variant="to-dark" mobileOnly />
        <SelectedWorks onNavigate={scrollToTarget} />
        <HorizontalShowcase />
        <DisciplineMarquee />
        <AboutAndServices onNavigate={scrollToTarget} />
        <LiquidWaveTransition />
        <ContactSection />
      </main>

      <Footer onBackToTop={() => scrollToTarget('#hero')} />

      {cmsOpen && (
        <Suspense fallback={null}>
          <LazyAdminCmsModal onClose={() => setCmsOpen(false)} />
        </Suspense>
      )}
    </MotionConfig>
  );
}

export function App() {
  return (
    <PortfolioProvider>
      <PortfolioShell />
    </PortfolioProvider>
  );
}

export default App;
