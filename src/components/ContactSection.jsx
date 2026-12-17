import { useState } from 'react';
import { ArrowUpRight, Check, Copy } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import { usePortfolioData } from '../context/usePortfolioData';
import { SplitWordHeading } from './SplitWordHeading';

export function ContactSection() {
  const { data } = usePortfolioData();
  const { contact } = data;
  const [copied, setCopied] = useState(false);
  const reduceMotion = useReducedMotion();

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      window.location.href = `mailto:${contact.email}`;
    }
  };

  return (
    <section
      id="contact"
      className="relative min-h-[92dvh] md:min-h-[100dvh] flex flex-col justify-center bg-[var(--accent)] text-[#000000] pt-24 pb-20 md:pt-40 md:pb-36 px-5 md:px-12 -mt-px"
    >
      <div className="max-w-[1400px] w-full mx-auto">
        <div className="max-w-4xl">
          <SplitWordHeading
            text={contact.heading}
            highlightWord="lasting."
            highlightClassName="text-[#000000] italic"
            className="font-[family-name:var(--font-display)] text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-[-0.04em] leading-[1.02] text-[#f3f1ec]"
          />

          <p className="mt-6 text-base md:text-lg text-[#000000]/80 font-medium leading-relaxed max-w-[54ch]">
            {contact.subcopy}
          </p>
        </div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10 md:mt-12 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 md:gap-4"
        >
          <a
            href={`mailto:${contact.email}`}
            className="inline-flex items-center justify-between sm:justify-start gap-3 rounded-full bg-[#000000] text-[#f3f1ec] px-6 md:px-7 py-3.5 text-sm font-bold tracking-[0.02em] hover:bg-[#18181b] active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <span className="truncate">{contact.email}</span>
            <ArrowUpRight size={17} weight="bold" className="shrink-0" />
          </a>

          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#000000]/30 bg-transparent text-[#000000] px-5 py-3.5 text-xs font-bold uppercase tracking-[0.08em] hover:bg-[#000000] hover:text-[#f3f1ec] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check size={15} weight="bold" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy size={15} weight="bold" />
                <span>Copy email</span>
              </>
            )}
          </button>

          <div className="grid grid-cols-2 sm:flex items-center gap-3 md:ml-4">
            <a
              href={contact.instagram}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#000000]/30 px-5 py-3.5 text-xs font-bold uppercase tracking-[0.1em] text-[#000000] hover:bg-[#000000] hover:text-[#f3f1ec] transition-colors whitespace-nowrap"
            >
              <span>Instagram</span>
              <ArrowUpRight size={14} weight="bold" />
            </a>
            <a
              href={contact.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#000000]/30 px-5 py-3.5 text-xs font-bold uppercase tracking-[0.1em] text-[#000000] hover:bg-[#000000] hover:text-[#f3f1ec] transition-colors whitespace-nowrap"
            >
              <span>GitHub</span>
              <ArrowUpRight size={14} weight="bold" />
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
