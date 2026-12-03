// Rodapé: links, aviso legal e a marca grande sumindo para baixo. Fica por cima do palco do Cody.
import type { Content } from '../content/types';

export default function Footer({ c }: { c: Content }) {
  return (
    <footer id="foot" className="relative overflow-hidden border-t border-line pt-14">
      <div className="wrap flex flex-col gap-6 text-[14px] leading-5 text-ink-2">
        <div className="flex flex-wrap gap-x-7 gap-y-3">
          {c.footer.links.map((l) => <a key={l.href} href={l.href} className="transition-colors duration-500 hover:text-ink">{l.label}</a>)}
        </div>
        <p className="max-w-[760px] text-ink-3">{c.footer.legal}</p>
      </div>
      <p aria-hidden="true" className="footer-mark mt-8 select-none text-center text-[clamp(120px,30vw,420px)] leading-[1] tracking-[-0.06em] pb-[0.12em]">Cody</p>
    </footer>
  );
}
