// Rodapé: o mural de apoiadores, links, aviso legal e a marca grande sumindo para baixo. Fica por cima do palco do Cody.
import type { Content } from '../content/types';
import { SUPPORTERS } from '../content/supporters';

export default function Footer({ c }: { c: Content }) {
  return (
    <footer id="foot" className="relative overflow-hidden border-t border-line pt-14">
      <section id="supporters" aria-labelledby="supporters-title" className="wrap mb-12 border-b border-line pb-12">
        <h2 id="supporters-title" className="text-[30px] leading-9 tracking-[-0.02em]">{c.supporters.title}</h2>
        <p className="!mt-2 text-[16px] leading-6 text-ink-2">{c.supporters.body}</p>
        {SUPPORTERS.length > 0
          ? <ul className="wall mt-6">{SUPPORTERS.map((name) => <li key={name}>{name}</li>)}</ul>
          : <p className="!mt-4 text-[16px] leading-6 text-ink-3">{c.supporters.empty}</p>}
        {/* abre a mesma caixa do cartão "Agradecer"; se ela ainda não tem forma de pagar, o link leva até o cartão */}
        <a href="#free" className="btn btn-ghost mt-6 text-[14px]" onClick={(e) => {
          // o site.js troca o "em breve" (#thanks-open) pelo botão de verdade quando há forma de pagar
          const box = document.getElementById('thanks') as HTMLDialogElement | null;
          if (!box?.showModal || document.getElementById('thanks-open')) return;
          e.preventDefault();
          box.showModal();
        }}>{c.supporters.cta}</a>
      </section>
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
