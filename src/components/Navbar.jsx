import { useEffect, useState } from 'react';
import { List, X } from '@phosphor-icons/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import { Z_INDEX } from '../constants/zIndex';
import { usePortfolioData } from '../context/usePortfolioData';

gsap.registerPlugin(ScrollTrigger);

const NAV_ITEMS = [
  { label: 'Process', href: '#process' },
  { label: 'Work', href: '#work' },
  { label: 'Archive', href: '#gallery' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar({ onNavigate }) {
  const { data } = usePortfolioData();
  const [scrolled, setScrolled] = useState(false);
  const [overContact, setOverContact] = useState(false);
  const [overTvPortal, setOverTvPortal] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const overVermilion = overContact || overTvPortal;

  useEffect(() => {
    const heroEl = document.getElementById('hero');
    const contactEl = document.getElementById('contact');

    const triggers = [];

    if (heroEl) {
      triggers.push(
        ScrollTrigger.create({
          trigger: heroEl,
          start: 'top -24px',
          end: 'bottom top',
          onEnter: () => setScrolled(true),
          onLeaveBack: () => setScrolled(false),
        })
      );
    }

    if (contactEl) {
      triggers.push(
        ScrollTrigger.create({
          trigger: contactEl,
          start: 'top 72px',
          end: 'bottom top',
          onEnter: () => setOverContact(true),
          onLeaveBack: () => setOverContact(false),
        })
      );
    }

    const onTvNav = (e) => {
      setOverTvPortal(Boolean(e.detail?.vermilion));
    };
    window.addEventListener('zaikchi:tv-nav-theme', onTvNav);

    return () => {
      window.removeEventListener('zaikchi:tv-nav-theme', onTvNav);
      triggers.forEach((t) => t.kill());
    };
  }, []);

  const handleLinkClick = (e, href) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate?.(href);
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 h-[72px] px-5 md:px-12 flex items-center justify-between transition-colors duration-300 ${
          overVermilion
            ? 'text-[#000000] bg-[var(--accent)]/85 backdrop-blur-md'
            : scrolled
              ? 'text-[var(--ink-light)] bg-[var(--bg-dark)]/85 backdrop-blur-md'
              : 'text-[var(--ink-light)] bg-transparent'
        }`}
        style={{ zIndex: Z_INDEX.stickyHeader }}
      >
        <a
          href="#hero"
          onClick={(e) => handleLinkClick(e, '#hero')}
          className="font-[family-name:var(--font-display)] font-extrabold text-lg tracking-[-0.03em] whitespace-nowrap"
        >
          {data.hero.brandName.toLowerCase()}
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleLinkClick(e, item.href)}
              className={`text-xs font-medium uppercase tracking-[0.12em] whitespace-nowrap transition-colors ${
                overVermilion
                  ? 'text-[#000000]/75 hover:text-[#000000]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-light)]'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-current/25 cursor-pointer"
        >
          {mobileOpen ? <X size={18} weight="bold" /> : <List size={18} weight="bold" />}
        </button>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 bg-[var(--bg-dark)] text-[var(--ink-light)] flex flex-col justify-center px-8 gap-6 md:hidden"
            style={{ zIndex: Z_INDEX.mobileDrawer }}
          >
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute top-4 right-5 w-10 h-10 rounded-full border border-white/15 flex items-center justify-center text-[var(--ink-light)]"
            >
              <X size={18} weight="bold" />
            </button>

            {NAV_ITEMS.map((item, idx) => (
              <motion.a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.href)}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.04 * idx }}
                className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-[-0.03em] hover:text-[var(--accent)] transition-colors"
              >
                {item.label}
              </motion.a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
