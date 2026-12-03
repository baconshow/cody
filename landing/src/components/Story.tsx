// A página como uma história rolada ao lado do Cody 3D. Cada capítulo diz ao palco onde o Cody fica e o que ele faz;
// o texto sobe do outro lado, palavra por palavra. Quando um capítulo chega ao meio da tela ele "bate" no Cody
// (o susto do poke) e, se o lado muda, o Cody pula para o outro lado e o texto ocupa o lado que ele deixou.
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform, useMotionValueEvent } from 'motion/react';
import type { TargetAndTransition, Transition } from 'motion/react';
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

function Chapter({ id, pose, children, className = '', kind = 'side', onActive, layer }:
  { id?: string; pose: Pose; children: ReactNode; className?: string; kind?: 'side' | 'center' | 'hero'; onActive?: (on: boolean) => void; layer?: ReactNode }) {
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
      {layer}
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

type App = { title: string; store?: string; mark?: { path: string; hex: string } };
const store = (title: string, file: string): App => ({ title, store: file });
const mark = (icon: { path: string; hex: string; title: string }): App => ({ title: icon.title, mark: icon });
// na ordem em que caem: os da loja primeiro ficam embaixo da pilha, misturados com as marcas
const APPS: App[] = [
  store('GitHub', 'github'), store('Notion', 'notion'), mark(si.siVercel), store('Gmail', 'gmail'), store('Google Drive', 'googledrive'),
  store('Linear', 'linear'), mark(si.siSupabase), store('Figma', 'figma'), store('Stripe', 'stripe'), store('Slack', 'slack'),
  mark(si.siSentry), store('Jira', 'jira'), store('Asana', 'asana'), mark(si.siPostgresql), store('HubSpot', 'hubspot'),
  store('Airtable', 'airtable'), mark(si.siZapier), store('Dropbox', 'dropbox'), store('Google Calendar', 'googlecalendar'),
  mark(si.siCloudflare), store('Shopify', 'shopify'), store('Todoist', 'todoist'), mark(si.siDocker), store('Discord', 'discord'),
  store('Miro', 'miro'), mark(si.siGitlab), store('Trello', 'trello'), store('Zoom', 'zoom'), mark(si.siMongodb),
  store('ClickUp', 'clickup'), store('Confluence', 'confluence'), mark(si.siPosthog), store('Google Sheets', 'googlesheets'),
  store('Google Docs', 'googledocs'), mark(si.siNetlify), store('YouTube', 'youtube'), store('WhatsApp', 'whatsapp'),
  mark(si.siRedis), store('Telegram', 'telegram'), store('Intercom', 'intercom'), mark(si.siMysql), store('Datadog', 'datadog'),
  mark(si.siFirebase), mark(si.siBitbucket),
];

function AppTile({ app, size }: { app: App; size?: number }) {
  const box = size ? { width: size, height: size } : undefined;
  if (app.store) return <span className="app-tile" style={box} title={app.title}><img src={`store/${app.store}.jpg`} alt="" loading="lazy" draggable={false} /></span>;
  const hex = app.mark!.hex.toUpperCase();
  const dark = ['000000', '181717', 'FFFFFF'].includes(hex);
  return (
    <span className="app-tile app-mark" style={box} title={app.title}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={app.mark!.path} fill={dark ? '#1f1a14' : `#${hex}`} /></svg>
    </span>
  );
}

/* ---------- conectores: os apps caem no Cody e viram uma pilha aos pés dele (computador) ----------
   O Cody não sobe nem encolhe: fica do lado direito, como nos outros capítulos. As medidas dele vêm das mesmas contas do
   styles.css (.cody-stage no computador): altura do palco lida do próprio palco, centro em --cx, topo em 50vh - 0,575 da altura.
   Dentro do palco, a partir do centro: o alto do corpo fica em -0,22 da altura e os pés em +0,381 (pose "stars").
   A pilha é desenhada antes da queda (fileiras de 12, 11, 10, 9 e 2), então nenhum ladrilho cai em cima de outro.
   Depois que a pilha assenta, o Cody brinca com ela: de tempos em tempos um app de cima pula até a altura dos olhos dele
   (ele acompanha com o olhar e leva um susto) e volta para o lugar; clicar no Cody faz a pilha inteira dar um pulo;
   passar o ponteiro num app levanta esse app, e o Cody olha para ele (ele já segue o ponteiro). */
const SETTLED = 250 + 44 * 75 + 1350, TOSS_EVERY = 2600, TOSS = 1150, HOP = 700;
const BODY_TOP = 0.22, FEET = 0.381, ROWS = [12, 11, 10, 9, 2];
type Slot = { x: number; y: number; r: number; x0: number; xm: number; ym: number; spin: number };
type Pile = { tile: number; hit: number; cx: number; face: number; reach: number; slots: Slot[] };
// um número entre 0 e 1 que é sempre o mesmo para o mesmo ladrilho (a pilha não muda a cada desenho)
const chance = (i: number, salt: number) => { const v = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453; return v - Math.floor(v); };

function pileFor(width: number, height: number, stageH: number): Pile {
  const tile = Math.round(Math.min(58, Math.max(40, height * 0.052)));
  const cx = Math.min(0.72 * width, width - stageH * 0.71 - 24);
  const centre = height * 0.5 - stageH * 0.575 + stageH / 2;
  const hit = centre - BODY_TOP * stageH - tile;                   // onde o ladrilho encosta no Cody
  const step = tile * 1.08, floor = height - 20 - tile;
  const slots: Slot[] = [];
  ROWS.forEach((count, row) => {
    for (let n = 0; n < count; n++) {
      const i = slots.length;
      const x = cx - (count * step) / 2 + n * step + (step - tile) / 2 + (chance(i, 1) - 0.5) * 6;
      const y = floor - row * tile * 0.9;
      const x0 = cx - tile / 2 + (chance(i, 2) - 0.5) * stageH * 0.5;   // cai em algum ponto das costas dele
      const side = x + tile / 2 < cx ? -1 : 1;
      slots.push({ x, y, r: (chance(i, 3) - 0.5) * 16, x0, xm: x0 + (x - x0) * 0.5 + side * tile * 0.8, ym: hit - height * (0.04 + chance(i, 4) * 0.07), spin: side * (120 + chance(i, 5) * 200) });
    }
  });
  return { tile, hit, cx, face: centre - 0.04 * stageH, reach: stageH * 0.2, slots };
}

function AppPile({ on }: { on: boolean }) {
  const still = useReducedMotion();
  const [pile, setPile] = useState<Pile | null>(null);
  useEffect(() => {
    const measure = () => {
      const stageEl = document.querySelector<HTMLElement>('.cody-stage');
      setPile(stageEl && window.innerWidth >= 901 ? pileFor(window.innerWidth, window.innerHeight, stageEl.offsetHeight) : null);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  // o Cody leva três sustos enquanto os primeiros apps batem nele
  useEffect(() => {
    if (!on || still || !pile) return;
    const timers = [620, 1500, 2500].map((ms, n) => setTimeout(() => stage.poke(n % 2 ? 1 : -1), ms));
    return () => timers.forEach(clearTimeout);
  }, [on, still, pile]);
  // a pilha assentou: daí em diante ele brinca com ela
  const [settled, setSettled] = useState(false), [toss, setToss] = useState(-1), [hop, setHop] = useState(false);
  useEffect(() => {
    setSettled(false); setToss(-1); setHop(false);
    if (!on || !pile) return;
    const t = setTimeout(() => setSettled(true), still ? 0 : SETTLED);
    return () => clearTimeout(t);
  }, [on, still, pile]);
  useEffect(() => {
    if (!settled || still || !pile) return;
    let turn = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const loop = setInterval(() => {
      const top = pile.slots.length - 1 - Math.floor(chance(turn++, 6) * 21);   // um app das fileiras de cima
      const slot = pile.slots[top], side = slot.x + pile.tile / 2 < pile.cx ? -1 : 1;
      setToss(top);
      // os olhos dele vão para onde o app vai subir (o mesmo evento do ponteiro que ele já segue)
      window.dispatchEvent(new PointerEvent('pointermove', { clientX: pile.cx + side * pile.reach, clientY: pile.face }));
      timers.push(setTimeout(() => stage.poke(side), TOSS * 0.45), setTimeout(() => setToss(-1), TOSS));
    }, TOSS_EVERY);
    const jump = () => { setHop(true); timers.push(setTimeout(() => setHop(false), HOP)); };
    const stageEl = document.querySelector('.cody-stage');
    stageEl?.addEventListener('click', jump);
    return () => { clearInterval(loop); timers.forEach(clearTimeout); stageEl?.removeEventListener('click', jump); };
  }, [settled, still, pile]);
  if (!pile) return null;
  return (
    <div className="app-pile" aria-hidden="true">
      {pile.slots.map((slot, i) => {
        const app = APPS[i % APPS.length];
        const side = slot.x + pile.tile / 2 < pile.cx ? -1 : 1;
        const hidden = { x: slot.x0, y: -pile.tile * 1.6, rotate: 0, opacity: 0 };
        const rest = { x: slot.x, y: slot.y, rotate: slot.r, opacity: 1 };
        const fall = { x: [slot.x0, slot.x0, slot.xm, slot.x], y: [-pile.tile * 1.6, pile.hit, slot.ym, slot.y], rotate: [slot.spin * 0.2, 0, slot.spin * 0.6, slot.r], opacity: [1, 1, 1, 1] };
        const up = { x: [slot.x, pile.cx + side * pile.reach - pile.tile / 2, slot.x], y: [slot.y, pile.face - pile.tile / 2, slot.y], rotate: [slot.r, slot.r + side * 200, slot.r + side * 360], opacity: 1 };
        const jump = { x: slot.x, y: [slot.y, slot.y - pile.tile * (0.35 + chance(i, 7) * 0.5), slot.y], rotate: [slot.r, slot.r + (chance(i, 8) - 0.5) * 30, slot.r], opacity: 1 };
        const [to, how]: [TargetAndTransition, Transition] = !on ? [hidden, { duration: 0.25 }]
          : still ? [rest, { duration: 0.25 }]
          : !settled ? [fall, { duration: 1.35, delay: 0.25 + i * 0.075, times: [0, 0.36, 0.56, 1], ease: ['easeIn', 'easeOut', 'easeIn'] }]
          : toss === i ? [up, { duration: TOSS / 1000, times: [0, 0.45, 1], ease: ['easeOut', 'easeIn'] }]
          : hop ? [jump, { duration: HOP / 1000, delay: chance(i, 9) * 0.12, times: [0, 0.4, 1], ease: ['easeOut', 'easeIn'] }]
          : [rest, { duration: 0.2 }];
        return (
          <motion.span key={i} className="app-drop" style={{ width: pile.tile, height: pile.tile, zIndex: toss === i ? 2 : undefined }}
            initial={{ x: slot.x0, y: -pile.tile * 1.6, opacity: 0 }} animate={to} transition={how}>
            <AppTile app={app} />
          </motion.span>
        );
      })}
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

      <Chapter id="connectors" pose={{ side: 'right', mood: 'happy', scene: 'stars' }} className="chapter-apps" onActive={setAppsOn} layer={<AppPile on={appsOn} />}>
        <Eyebrow>{c.connectors.eyebrow}</Eyebrow>
        <h2 className="mt-5 text-[clamp(32px,3.4vw,52px)] leading-[1.06] tracking-[-0.03em]"><Words text={c.connectors.title} className="block" /><Words text={c.connectors.punch} className="block text-accent" delay={0.2} /></h2>
        <Fade delay={0.3}><Stack className="lead mt-5" text={c.connectors.lead} /></Fade>
        <Fade delay={0.4}><p className="ask-line"><Mic width={15} height={15} /><span>“{c.connectors.ask}”</span></p></Fade>
        {/* no celular não há queda: os apps aparecem em grade, dentro do cartão */}
        <div className="app-grid" aria-hidden="true">{APPS.map((app) => <AppTile key={app.title} app={app} />)}</div>
        <p className="connectors-note">{c.connectors.note}</p>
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
