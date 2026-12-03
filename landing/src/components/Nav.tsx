// Menu: uma barra de cantos retos como os cartões. Some ao rolar para baixo e volta ao rolar para cima, para o
// texto nunca passar por trás dela. No topo da página ela é transparente.
// No celular ficam só marca, idioma, tema e Baixar, numa linha. O botão #theme é ligado pelo site.js.
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useState } from 'react';
import type { Content } from '../content/types';
import { LINKS } from '../content/en';
import { Download, Moon, Sun } from './Icons';
import { EASE } from './fx';

export default function Nav({ c }: { c: Content }) {
  const { scrollY } = useScroll();
  const [top, setTop] = useState(true);
  const [hidden, setHidden] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => {
    const before = scrollY.getPrevious() ?? 0;
    setTop(y < 24);
    if (y < 24) setHidden(false);
    else if (y > before + 2) setHidden(true);        // descendo: some
    else if (y < before - 2) setHidden(false);       // subindo: volta
  });

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center px-3 pt-3 sm:px-4 sm:pt-4">
      <motion.nav aria-label={c.nav.label} onFocusCapture={() => setHidden(false)}
        className="nav-bar pointer-events-auto flex w-full max-w-[1120px] items-center justify-between gap-2"
        data-top={top}
        initial={{ y: -24, opacity: 0 }} animate={{ y: hidden ? -96 : 0, opacity: hidden ? 0 : 1 }} transition={{ duration: 0.6, ease: EASE }}>
        <a href="#top" aria-current="page" className="flex shrink-0 items-center gap-2.5 text-[19px] leading-6">
          <img src="icon.png" alt="" width={30} height={30} className="size-[30px] rounded-[8px]" />
          Cody
        </a>

        <ul className="hidden items-center gap-1 text-[14px] leading-5 text-ink-2 md:flex">
          {c.nav.links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="block rounded-[10px] px-4 py-2 transition-colors duration-500 hover:bg-panel-2 hover:text-ink">{l.label}</a>
            </li>
          ))}
        </ul>

        <div className="flex shrink-0 items-center gap-1">
          <a className="grid size-10 place-items-center rounded-[10px] text-[14px] leading-5 !text-ink-2 transition-colors duration-500 hover:bg-panel-2 hover:!text-ink"
            href={c.nav.other.href} lang={c.nav.other.hreflang} hrefLang={c.nav.other.hreflang} aria-label={c.nav.other.aria}>
            {c.nav.other.label}
          </a>
          <button id="theme" type="button" aria-label={c.nav.theme}
            className="theme-toggle grid size-10 cursor-pointer place-items-center rounded-[10px] border-0 bg-transparent text-ink-2 transition-colors duration-500 hover:bg-panel-2 hover:text-ink">
            <Sun className="when-dark" width={18} height={18} />
            <Moon className="when-light" width={18} height={18} />
          </button>
          <a className="btn btn-primary ml-1 !min-h-10 !px-4 text-[14px]" href={LINKS.DOWNLOAD}>
            <Download width={16} height={16} />{c.nav.download}
          </a>
        </div>
      </motion.nav>
    </div>
  );
}
