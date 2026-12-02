// A página como uma história rolada ao lado do Cody 3D. Cada capítulo diz ao palco onde o Cody fica e o que ele faz;
// o texto sobe do outro lado, palavra por palavra. Quando um capítulo chega ao meio da tela ele "bate" no Cody
// (o susto do poke) e, se o lado muda, o Cody pula para o outro lado e o texto ocupa o lado que ele deixou.
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform, useMotionValueEvent } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as si from 'simple-icons';
import type { Content } from '../content/types';
import { LINKS } from '../content/en';
import CodyStage, { stage, type Pose } from './CodyStage';
import Get from './Get';
import { ArrowUpRight, Download, Mic, Plus, PointIcon } from './Icons';
import { EASE, Magnetic, spotlight, Tilt } from './fx';

/* ---------- texto que sobe ---------- */

// cada palavra sobe de dentro de uma máscara; quem decide "entrou na tela" é a frase inteira (as palavras
// escondidas na máscara não contam como visíveis), e ela passa o sinal para as palavras
export function Words({ text, className = '', delay = 0, once = false }: { text: string; className?: string; delay?: number; once?: boolean }) {
  const still = useReducedMotion();
  const word = {
    hidden: { y: '110%', rotate: 4, opacity: 0 },
    show: (i: number) => ({ y: '0%', rotate: 0, opacity: 1, transition: { duration: 0.9, ease: EASE, delay: delay + i * 0.045 } }),
  };
  return (
    <motion.span className={className} aria-label={text} initial={still ? false : 'hidden'} whileInView="show" viewport={{ once, amount: 0.3 }}>
      {text.split(' ').map((w, i) => (
        <span key={i} aria-hidden="true" className="inline-block overflow-hidden pb-[0.14em] pt-[0.2em] align-bottom [margin-bottom:-0.14em] [margin-top:-0.2em]">
          <motion.span className="inline-block will-change-transform" variants={word} custom={i}>{w}{'\u00a0'}</motion.span>
        </span>
      ))}
    </motion.span>
  );
}

function Fade({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const still = useReducedMotion();
  return (
    <motion.div className={className} initial={still ? false : { opacity: 0, y: 36, filter: 'blur(10px)' }} whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.9, ease: EASE, delay }}>
      {children}
    </motion.div>
  );
}

// os rótulos acima dos títulos ("02 / Fale com ele") saíram: ficavam colados no título
// separa um texto em frases (ponto, interrogação ou exclamação seguidos de espaço)
const sentences = (text: string) => text.split(/(?<=[.?!])\s+/).filter(Boolean);

// a primeira frase numa linha, com a cor do texto principal; o resto na linha de baixo
function Stack({ text, className = '' }: { text: string; className?: string }) {
  const [first, ...rest] = sentences(text);
  return (
    <p className={className}>
      <span className="block text-ink">{first}</span>
      {rest.length > 0 && <span className="mt-1.5 block">{rest.join(' ')}</span>}
    </p>
  );
}

// uma frase por linha (respostas das dúvidas)
function Lines({ text, className = '' }: { text: string; className?: string }) {
  return <p className={className}>{sentences(text).map((line, i) => <span key={i} className={`block ${i ? 'mt-1.5' : 'text-ink'}`}>{line}</span>)}</p>;
}

function Eyebrow(_: { children: ReactNode }) {
  return null;
}

// a frase que acende palavra por palavra quando o capítulo chega ao meio da tela, e apaga quando ele sai
function Lit({ text, on }: { text: string; on: boolean }) {
  const still = useReducedMotion();
  return (
    <p className="lit" aria-label={text}>
      {text.split(' ').map((w, i) => (
        <span key={i} aria-hidden="true" className={on || still ? 'on' : ''} style={{ transitionDelay: on ? `${i * 70}ms` : '0ms' }}>{w} </span>
      ))}
    </p>
  );
}

// um celular deitado com a tela do app dentro
function Phone({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="phone-frame">
      <span className="phone-cam" aria-hidden="true" />
      <img src={src} alt={alt} width={2160} height={1080} loading="lazy" />
    </div>
  );
}

/* ---------- capítulo ---------- */

function Chapter({ id, pose, children, className = '', kind = 'side', onActive }:
  { id?: string; pose: Pose; children: ReactNode; className?: string; kind?: 'side' | 'center' | 'hero'; onActive?: (on: boolean) => void }) {
  const ref = useRef<HTMLElement>(null);
  const active = useInView(ref, { margin: '-48% 0px -48% 0px' });
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const still = useReducedMotion();
  const y = useTransform(scrollYProgress, [0, 1], [90, -90]);
  useEffect(() => {
    onActive?.(active);
    if (!active) return;
    const before = stage.pose.side;
    stage.set(pose);
    // o texto chegou nele: susto vindo de baixo; trocando de lado, o susto empurra para o lado novo
    stage.poke(before === pose.side ? 0 : pose.side === 'left' ? 1 : -1);
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section ref={ref} id={id} data-cody={pose.side} className={`chapter chapter-${kind} ${className}`}>
      <motion.div className="chapter-col" style={still || kind !== 'side' ? undefined : { y }}>{children}</motion.div>
    </section>
  );
}

/* ---------- peças ---------- */

function Console({ c, active }: { c: Content; active: boolean }) {
  const still = useReducedMotion();
  const [i, setI] = useState(0), [typed, setTyped] = useState(0), [held, setHeld] = useState(false);
  const cmd = c.say.commands[i];
  const done = typed >= cmd.does.length;
  useEffect(() => { setTyped(still ? cmd.does.length : 0); }, [i, still, cmd.does.length]);
  useEffect(() => {
    if (!active || done) return;
    const t = setTimeout(() => setTyped((n) => Math.min(cmd.does.length, n + 2)), 24);
    return () => clearTimeout(t);
  }, [typed, active, done, cmd.does.length]);
  useEffect(() => {
    if (!active || held || !done || still) return;
    const t = setTimeout(() => setI((n) => (n + 1) % c.say.commands.length), 4200);
    return () => clearTimeout(t);
  }, [done, active, held, still, c.say.commands.length]);
  // enquanto a resposta aparece, o Cody fala
  useEffect(() => { if (active) stage.set({ ...stage.pose, side: 'left', mood: done ? 'happy' : 'talking' }); }, [active, done]);

  return (
    <div className="mt-8 flex flex-col gap-4">
      <div className="overflow-hidden rounded-[18px] bg-[#0f0c0a] text-[#f4efe4] shadow-[0_40px_100px_-40px_rgba(0,0,0,0.8),inset_0_0_0_1px_rgba(244,239,228,0.1)]">
        <div className="flex items-center gap-2 border-b border-white/10 px-5 py-3.5">
          <i className="size-3 rounded-full bg-[#ff5f57]" /><i className="size-3 rounded-full bg-[#febc2e]" /><i className="size-3 rounded-full bg-[#28c840]" />
          <span className="ml-3 text-[13px] text-[#a8a094]">claude · cody</span>
        </div>
        <div className="flex min-h-[260px] flex-col gap-5 p-6">
          <AnimatePresence mode="wait">
            <motion.div key={i} className="flex flex-col gap-5" initial={still ? false : { opacity: 0, y: 12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }} transition={{ duration: 0.45, ease: EASE }}>
              <p className="w-fit max-w-[95%] rounded-[14px] rounded-tl-[4px] bg-[#221c18] px-5 py-3 text-[19px] leading-[1.4]">“{cmd.say}”</p>
              <div className="flex items-start gap-3">
                <img src="icon.png" alt="" width={32} height={32} className="mt-0.5 size-8 rounded-[10px]" />
                <p className="text-[19px] leading-[1.45]"><span aria-hidden="true">{cmd.does.slice(0, typed)}</span><span className="sr-only">{cmd.does}</span>
                  {!done && <span className="caret" aria-hidden="true" />}</p>
              </div>
            </motion.div>
          </AnimatePresence>
          {/* um traço por frase: clicar num deles mostra a frase e segura o carrossel; clicar de novo solta */}
          <div className="mt-auto flex gap-1.5">
            {c.say.commands.map((k, n) => (
              <button key={k.say} type="button" aria-label={k.say} aria-pressed={n === i && held} title={k.say}
                onClick={() => { if (n === i && held) setHeld(false); else { setI(n); setHeld(true); } }}
                className="group flex-1 cursor-pointer border-0 bg-transparent px-0 py-2.5">
                <span className={`block h-1.5 rounded-full transition-colors duration-500 ${n === i ? 'bg-[#ff8a3d]' : 'bg-white/15 group-hover:bg-white/40'}`} />
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="text-[14px] leading-5 text-ink-2">{c.say.note}</p>
    </div>
  );
}

export function Bars({ items, numbered = true, dense = false }: { items: { q: string; a: string }[]; numbered?: boolean; dense?: boolean }) {
  const [open, setOpen] = useState<number | null>(dense ? null : 0);
  return (
    <ul className={dense ? 'mt-8 flex flex-col gap-1.5' : 'mt-8 flex flex-col gap-2'}>
      {items.map((it, i) => {
        const on = open === i;
        return (
          <li key={it.q}>
            <Fade delay={i * 0.05}>
              <div onPointerMove={spotlight} className={`spot !rounded-[14px] ${on ? '!bg-panel-2' : ''}`}>
                <h3>
                  <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : i)}
                    className={`flex w-full cursor-pointer items-center gap-4 border-0 bg-transparent px-5 text-left font-[inherit] text-ink ${dense ? 'py-2' : 'py-4'}`}>
                    {numbered && <span className={`w-6 shrink-0 text-[13px] tabular-nums transition-colors duration-500 ${on ? 'text-accent' : 'text-ink-3'}`}>{String(i + 1).padStart(2, '0')}</span>}
                    <span className={`flex-1 leading-[1.3] ${dense ? 'text-[17px]' : 'text-[19px]'}`}>{it.q}</span>
                    <motion.span animate={{ rotate: on ? 45 : 0 }} transition={{ duration: 0.5, ease: EASE }}
                      className={`grid size-8 shrink-0 place-items-center rounded-[10px] transition-colors duration-500 ${on ? 'bg-button text-on-button' : 'text-ink-2 shadow-[inset_0_0_0_1px_var(--line-2)]'}`}>
                      <Plus width={16} height={16} />
                    </motion.span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.5, ease: EASE }} className="overflow-hidden">
                      <Lines className={`pb-5 pr-6 text-[16px] leading-[1.45] text-ink-2 ${numbered ? 'pl-[60px]' : 'pl-5'}`} text={it.a} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Fade>
          </li>
        );
      })}
    </ul>
  );
}

const APPS = [si.siGithub, si.siNotion, si.siGmail, si.siGoogledrive, si.siLinear, si.siFigma, si.siStripe, si.siVercel, si.siSupabase,
  si.siSentry, si.siJira, si.siAsana, si.siHubspot, si.siZapier, si.siCloudflare, si.siPostgresql, si.siAirtable, si.siDropbox,
  si.siGooglecalendar, si.siShopify, si.siTodoist, si.siDiscord, si.siMiro, si.siGitlab, si.siDocker, si.siMongodb, si.siPosthog, si.siNetlify,
  si.siTrello, si.siZoom, si.siClickup, si.siConfluence, si.siBitbucket, si.siRedis, si.siMysql, si.siFirebase, si.siGooglesheets, si.siGoogledocs,
  si.siYoutube, si.siWhatsapp, si.siTelegram, si.siIntercom, si.siMixpanel, si.siDatadog];

function AppTile({ icon, size }: { icon: { path: string; hex: string; title: string }; size: number }) {
  const dark = ['000000', '181717', 'FFFFFF'].includes(icon.hex.toUpperCase());
  return (
    <span className="app-tile" style={{ width: size, height: size }} title={icon.title}>
      <svg viewBox="0 0 24 24" width={size * 0.5} height={size * 0.5} aria-hidden="true"><path d={icon.path} fill={dark ? '#1f1a14' : `#${icon.hex}`} /></svg>
    </span>
  );
}

function AppField() {
  // três camadas: atrás (pequena, desfocada), no foco (nítida, perto do Cody) e na frente (grande, desfocada, passa por cima dele)
  const rows = [
    { layer: 'back', size: 88, top: '50%', dur: 110, items: APPS.slice(0, 22), dir: 1 },
    { layer: 'focus', size: 96, top: '82%', dur: 90, items: APPS.slice(22), dir: -1 },
  ];
  return (
    <div className="app-field" aria-hidden="true">
      {rows.map((r) => (
        <div key={r.layer} className={`app-row app-${r.layer} ${r.dir < 0 ? 'app-rev' : ''}`} style={{ top: r.top, ['--dur' as string]: `${r.dur}s` }}>
          <div className="app-track">
            {[...r.items, ...r.items].map((icon, i) => <AppTile key={i} icon={icon} size={r.size} />)}
          </div>
        </div>
      ))}
    </div>
  );
}

function ScrollCue({ label, hide }: { label: string; hide: boolean }) {
  return (
    <div className={`scroll-cue ${hide ? 'is-hidden' : ''}`} aria-hidden="true">
      <span className="scroll-mouse"><i /></span>
      <span>{label}</span>
    </div>
  );
}


/* ---------- conectores: a régua vertical (computador) ----------
   Título | fileira de cima | Cody (do broto aos pés) | fileira de baixo, com o mesmo respiro entre as peças.
   A altura do título muda com a largura e com o idioma, então ela é medida; o palco do Cody encolhe (--conn-k) e desce (--conn-sy)
   para caber no vão. As medidas do Cody dentro do palco (broto -0,365, pés +0,381 da altura do palco, a partir do centro, com
   a altura do palco lida do próprio palco) foram tiradas do desenho com a pose "stars". */
const SPROUT = 0.365, FEET = 0.381;
function useConnectorsLayout() {
  useEffect(() => {
    const root = document.documentElement;
    const names = ['--conn-sy', '--conn-k', '--conn-r1', '--conn-r2', '--conn-tile'];
    const apply = () => {
      const sec = document.getElementById('connectors'), head = sec?.querySelector<HTMLElement>('.connectors-head');
      if (!sec || !head || window.innerWidth < 901) { names.forEach((n) => root.style.removeProperty(n)); return; }
      const H = window.innerHeight;
      const tile = Math.min(76, Math.max(48, 0.067 * H));
      const gap = Math.min(32, Math.max(20, 0.03 * H));
      const headBottom = head.getBoundingClientRect().bottom - sec.getBoundingClientRect().top;
      const r1 = headBottom + gap;
      const sprout = r1 + tile + gap;
      const r2 = H - Math.max(28, 0.045 * H) - tile;
      const feet = r2 - gap;
      const stageEl = document.querySelector<HTMLElement>('.cody-stage');
      if (!stageEl) return;
      const hs = stageEl.offsetHeight;
      const k = Math.min(0.9, Math.max(0.4, (feet - sprout) / ((SPROUT + FEET) * hs)));
      const spare = feet - sprout - (SPROUT + FEET) * hs * k;               // sobra: o Cody fica no meio do vão
      const centre = sprout + spare / 2 + SPROUT * hs * k;
      const sy = centre - (parseFloat(getComputedStyle(stageEl).top) + hs / 2);
      root.style.setProperty('--conn-sy', `${sy.toFixed(1)}px`);
      root.style.setProperty('--conn-k', k.toFixed(3));
      root.style.setProperty('--conn-r1', `${r1.toFixed(1)}px`);
      root.style.setProperty('--conn-r2', `${r2.toFixed(1)}px`);
      root.style.setProperty('--conn-tile', `${tile.toFixed(1)}px`);
    };
    apply();
    const ro = new ResizeObserver(apply);
    const head = document.querySelector('.connectors-head');
    if (head) ro.observe(head);
    window.addEventListener('resize', apply);
    document.fonts?.ready.then(apply);
    return () => { ro.disconnect(); window.removeEventListener('resize', apply); names.forEach((n) => root.style.removeProperty(n)); };
  }, []);
}

/* ---------- a história ---------- */

export default function Story({ c }: { c: Content }) {
  const [sayOn, setSayOn] = useState(false);
  const [endOn, setEndOn] = useState(false);
  const [lineOn, setLineOn] = useState(false);
  const [appsOn, setAppsOn] = useState(false);
  const { scrollY } = useScroll();
  const [moved, setMoved] = useState(false);
  const [atEnd, setAtEnd] = useState(false);
  useMotionValueEvent(scrollY, 'change', (v) => {
    setMoved(v > 60);
    setAtEnd(v > document.documentElement.scrollHeight - window.innerHeight * 1.6);
  });
  const f = c.does.items;
  useConnectorsLayout();

  return (
    <>
      <CodyStage label={c.stage.label} />
      <ScrollCue label={c.cue.scroll} hide={endOn || appsOn || atEnd || (moved && typeof window !== 'undefined' && window.innerWidth < 900)} />

      <Chapter id="top" kind="hero" pose={{ side: 'right', mood: 'listening' }}>
        <h1 className="text-[clamp(40px,4.1vw,64px)] leading-[1.04] tracking-[-0.04em]">
          <Words once text={c.hero.title[0]} className="block" />
          <Words once text={c.hero.title[1]} className="block text-ink-2" delay={0.25} />
          <Words once text={c.hero.title[2]} className="hero-beat block text-accent" delay={0.45} />
        </h1>
        <Fade delay={0.6}><p className="mt-8 max-w-[520px] text-[clamp(18px,1.5vw,21px)] leading-[1.5]">{c.hero.lead}<span className="mt-2 block text-ink-2">{c.hero.wake}</span></p></Fade>
        <Fade delay={0.75} className="mt-8"><Get c={c} align="start" /></Fade>
        <Fade delay={0.9}>
          <ul aria-label={c.hero.proofLabel} className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[14px] leading-5 text-ink-2">
            {c.hero.proof.map((p) => <li key={p} className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-button" />{p}</li>)}
          </ul>
        </Fade>
        <Fade delay={1.1}><p className="talk-hint"><Mic width={14} height={14} />{c.cue.talk}</p></Fade>
      </Chapter>

      <Chapter pose={{ side: 'right', mood: 'sleepy' }}>
        <Fade><p className="text-[clamp(20px,1.8vw,26px)] leading-[1.4] text-ink-2">{c.turn[0]}</p></Fade>
        <p className="mt-6 text-[clamp(34px,3.8vw,58px)] leading-[1.06] tracking-[-0.035em]"><Words text={c.turn[1]} /></p>
      </Chapter>

      <Chapter id="does" pose={{ side: 'right', mood: 'happy', scene: 'stars' }}>
        <Eyebrow>{c.does.eyebrow}</Eyebrow>
        <h2 className="display mt-5"><Words text={c.does.title} /></h2>
        <Fade delay={0.2}><Stack className="lead mt-5" text={c.does.lead} /></Fade>
      </Chapter>

      {[
        { pose: { side: 'right', mood: 'listening', over: 'headphones' } as Pose, item: f[0] },
        { pose: { side: 'right', mood: 'listening', prop: 'magnifier' } as Pose, item: f[1] },
        { pose: { side: 'right', mood: 'happy', scene: 'coding' } as Pose, item: f[2] },
        { pose: { side: 'right', mood: 'happy', skins: ['halloween', 'aviator', 'boss', 'pixel', 'classic'] } as Pose, item: f[3] },
      ].map(({ pose, item }, n) => (
        <Chapter key={item.tag} pose={pose} className="chapter-short">
          <Fade><span className="block text-[15px] leading-5 text-accent">{item.tag}</span></Fade>
          <h3 className="mt-3 text-[clamp(32px,3.4vw,52px)] leading-[1.08] tracking-[-0.03em]"><Words text={item.title} /></h3>
          <Fade delay={0.2}><Stack className="lead mt-5 max-w-[500px]" text={item.body} /></Fade>
        </Chapter>
      ))}

      <Chapter id="say" pose={{ side: 'left', mood: 'talking' }} onActive={setSayOn}>
        <Eyebrow>{c.say.eyebrow}</Eyebrow>
        <h2 className="display mt-5"><Words text={c.say.title} /></h2>
        <Fade delay={0.2}><Stack className="lead mt-5" text={c.say.lead} /></Fade>
        <Fade delay={0.3}><Console c={c} active={sayOn} /></Fade>
      </Chapter>

      <Chapter id="work" pose={{ side: 'left', mood: 'listening', knock: true }}>
        <Eyebrow>{c.work.eyebrow}</Eyebrow>
        <h2 className="mt-5 text-[clamp(32px,3.4vw,52px)] leading-[1.06] tracking-[-0.03em]"><Words text={c.work.title} /></h2>
        <Bars items={c.work.items} />
      </Chapter>

      <Chapter id="connectors" kind="center" pose={{ side: 'center', mood: 'happy', scene: 'stars' }} className="chapter-connectors" onActive={setAppsOn}>
        <AppField />
        <div className="connectors-head relative z-[3]">
          <Eyebrow>{c.connectors.eyebrow}</Eyebrow>
          <h2 className="text-[clamp(32px,3.6vw,56px)] leading-[1.04] tracking-[-0.035em]"><Words text={c.connectors.title} className="block" /><Words text={c.connectors.punch} className="block text-accent" delay={0.2} /></h2>
          <Fade delay={0.3}><p className="lead mx-auto mt-4 max-w-[680px] !text-[17px]">{c.connectors.lead}</p></Fade>
          <Fade delay={0.4}><p className="ask-line"><Mic width={15} height={15} />“{c.connectors.ask}”</p></Fade>
          <p className="connectors-note">{c.connectors.note}</p>
        </div>
      </Chapter>

      <Chapter id="phone" pose={{ side: 'right', mood: 'happy', scene: 'coffee' }}>
        <Eyebrow>{c.phone.eyebrow}</Eyebrow>
        <h2 className="display mt-5"><Words text={c.phone.title} /></h2>
        <Fade delay={0.2}><Stack className="lead mt-5" text={c.phone.lead} /></Fade>
        <Fade delay={0.3} className="mt-8">
          <Tilt max={7}><Phone src={c.phone.image} alt={c.phone.alt} /></Tilt>
        </Fade>
      </Chapter>

      <Chapter pose={{ side: 'left', mood: 'happy', scene: 'wink' }} onActive={setLineOn}>
        <section aria-label={c.tagline.aria}>
          <Lit text={c.tagline.text} on={lineOn} />
          <p className={`joy ${lineOn ? 'on' : ''}`}>{c.tagline.joy}</p>
        </section>
      </Chapter>

      <Chapter id="private" pose={{ side: 'left', mood: 'happy' }}>
        <Eyebrow>{c.setup.eyebrow}</Eyebrow>
        <h2 className="mt-5 text-[clamp(32px,3.4vw,52px)] leading-[1.06] tracking-[-0.03em]"><Words text={c.setup.title} /></h2>
        <Fade delay={0.2} className="mt-8">
          <div onPointerMove={spotlight} className="spot !rounded-[18px] p-2">
            <ul className="flex flex-col gap-px overflow-hidden rounded-[12px] bg-line">
              {c.setup.items.map((p, i) => (
                <li key={p.title} className="flex items-center gap-4 bg-panel-solid px-5 py-2.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-panel-2 text-accent"><PointIcon name={p.icon} width={18} height={18} /></span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5"><h3 className="text-[17px] leading-6">{p.title}</h3><p className="whitespace-pre-line text-[14px] leading-5 text-ink-2">{p.body}</p></div>
                  <motion.span aria-hidden="true" className="relative h-6 w-10 shrink-0 rounded-full bg-button" initial={{ opacity: 0.35 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.1 }}>
                    <motion.span className="absolute top-1 size-4 rounded-full bg-white" initial={{ left: 4 }} whileInView={{ left: 20 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 420, damping: 26, delay: 0.35 + i * 0.1 }} />
                  </motion.span>
                </li>
              ))}
            </ul>
          </div>
        </Fade>
      </Chapter>

      <Chapter id="install" pose={{ side: 'right', mood: 'pointing' }}>
        <Eyebrow>{c.install.eyebrow}</Eyebrow>
        <h2 className="mt-5 text-[clamp(32px,3.4vw,52px)] leading-[1.06] tracking-[-0.03em]"><Words text={c.install.title} /></h2>
        <ol className="relative mt-8 flex flex-col gap-7 border-l border-line-2 pl-8">
          {c.install.steps.map((s, i) => (
            <li key={s.title} className="relative">
              <Fade delay={0.1 * i}>
                <span className="absolute -left-[49px] top-0 grid size-8 place-items-center rounded-[10px] bg-button text-[14px] text-on-button shadow-[0_0_0_6px_var(--bg)]">{i + 1}</span>
                <h3 className="text-[22px] leading-7">{s.title}</h3>
                <p className="mt-1 text-ink-2">{s.body}</p>
              </Fade>
            </li>
          ))}
        </ol>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {c.install.extras.map((x) => (
            <Fade key={x.title}>
              <a href={x.link.href} rel="noopener" onPointerMove={spotlight} className="spot group flex h-full flex-col gap-1.5 !rounded-[14px] p-5">
                <span className="text-[12px] uppercase tracking-[0.12em] text-accent">{x.tag}</span>
                <span className="text-[18px] leading-6">{x.title}</span>
                <span className="text-[14px] leading-5 text-ink-2">{x.body}</span>
                <span className="mt-2 flex items-center gap-1 text-[14px] text-ink-2 transition-colors duration-500 group-hover:text-ink">{x.link.label}<ArrowUpRight width={15} height={15} /></span>
              </a>
            </Fade>
          ))}
        </div>
      </Chapter>

      <Chapter id="free" pose={{ side: 'right', mood: 'happy', scene: 'love' }}>
        <Eyebrow>{c.free.eyebrow}</Eyebrow>
        <h2 className="mt-5 text-[clamp(32px,3.4vw,52px)] leading-[1.06] tracking-[-0.03em]"><Words text={c.free.title} /></h2>
        <Fade delay={0.15}><Stack className="lead mt-5" text={c.free.lead} /></Fade>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Fade>
            <div onPointerMove={spotlight} className="spot beam flex h-full flex-col gap-3 !rounded-[18px] p-6">
              <strong className="text-[52px] leading-none tracking-[-0.04em]">{c.free.free.price}</strong>
              <Stack className="text-[15px] leading-[1.4] text-ink-2" text={c.free.free.body} />
              <Magnetic className="mt-auto w-fit pt-3"><a className="btn btn-primary" href={LINKS.DOWNLOAD}><Download width={18} height={18} />{c.free.free.cta}</a></Magnetic>
            </div>
          </Fade>
          <Fade delay={0.08}>
            <div onPointerMove={spotlight} className="spot price flex h-full flex-col gap-3 !rounded-[18px] p-6">
              <strong className="text-[52px] leading-none tracking-[-0.04em]">{c.free.thanks.price}</strong>
              <Stack className="text-[15px] leading-[1.4] text-ink-2" text={c.free.thanks.body} />
              <div className="mt-auto pt-3"><span className="button ghost" id="thanks-open" aria-disabled="true">{c.free.thanks.soon}</span></div>
            </div>
          </Fade>
        </div>
      </Chapter>

      <Chapter id="questions" pose={{ side: 'left', mood: 'thinking' }}>
        <Eyebrow>{c.faq.eyebrow}</Eyebrow>
        <h2 className="mt-5 text-[clamp(32px,3.4vw,52px)] leading-[1.06] tracking-[-0.03em]"><Words text={c.faq.title} /></h2>
        <Bars items={c.faq.items} numbered={false} dense />
      </Chapter>

      <Chapter pose={{ side: 'right', mood: 'happy', scene: 'laugh' }} className="chapter-end" onActive={setEndOn}>
        <h2 className="text-[clamp(34px,3.8vw,58px)] leading-[1.05] tracking-[-0.035em]"><Words text={c.end.title} /><Words text={c.end.punch} className="hero-beat block text-accent" delay={0.2} /></h2>
        <div className="end-actions">
          <Fade className="mt-8"><Get c={c} align="start" /></Fade>
          <Fade delay={0.1}><button className="btn btn-ghost mt-3" type="button" data-talk>{c.end.talk}</button></Fade>
        </div>
      </Chapter>
    </>
  );
}
