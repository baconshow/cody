// Os elementos que o site.js e o cody3d.js procuram, com os mesmos ids e classes do site antigo:
// a tela das estrelinhas (#field), o Cody do canto (#buddy), a caixa de agradecer (#thanks) e a demonstração de voz (#stage).
// O React só os desenha uma vez; depois quem mexe neles são os scripts.
import type { Content } from '../content/types';

export function Field() {
  return <canvas id="field" aria-hidden="true" />;
}

export function Legacy({ c }: { c: Content }) {
  const d = c.dialog, s = c.stage;
  return (
    <>
      <p id="tagline" hidden aria-hidden="true">.</p>
      <button className="buddy" id="buddy" type="button" aria-haspopup="dialog" aria-label={s.label} title={s.label} />
      <dialog className="thanks" id="thanks" aria-labelledby="thanks-title">
        <button className="close" type="button" id="thanks-close" aria-label={d.close}>×</button>
        <h3 id="thanks-title">{d.title}</h3>
        <p>{d.body}</p>
        <div className="way" id="thanks-card-way" hidden>
          <small>{d.card}</small>
          <a className="button" id="thanks-card" rel="noopener" target="_blank">{d.cardCta}</a>
          <p className="wall-hint">{d.wallCard}</p>
        </div>
        <div className="way" id="thanks-pix-way" lang="pt-BR" hidden>
          <small>{d.pix}</small>
          <div className="chips" id="thanks-chips" role="group" aria-label={d.amount} />
          <img id="thanks-qr" alt={d.qrAlt} width={208} height={208} />
          <button className="button small" type="button" id="thanks-copy">{d.copy}</button>
          <span className="hint" id="thanks-hint" role="status" />
          <p className="wall-hint">{d.wallPix}</p>
        </div>
      </dialog>
      <section className="stage" id="stage" role="dialog" aria-modal="true" aria-label={s.label} hidden>
        <button className="close" id="stage-close" type="button">{s.close}</button>
        <button className="big" id="stage-cody" type="button" aria-label={s.tap} />
        <p className="heard" id="stage-heard" />
        <p className="said" id="stage-said" aria-live="polite" />
        <span className="status"><i /><span id="stage-status">{s.tap}</span></span>
        <form id="stage-form" hidden>
          <input id="stage-text" type="text" maxLength={300} autoComplete="off" placeholder={s.placeholder} aria-label={s.question} />
        </form>
        <p className="note">{s.note}</p>
      </section>
    </>
  );
}
