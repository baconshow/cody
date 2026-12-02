// O palco: o Cody 3D de verdade (web/js/scene3d.js e animator.js, os mesmos do app, sem nenhuma mudança), grande,
// fixo na tela. Ele olha para o cursor sozinho. A página só diz onde ele fica (direita, esquerda, centro) e o que
// ele está fazendo (humor, cena, objeto na mão, skin); quando o texto chega nele, ele leva um susto (poke).
// Clicar nele liga a conversa do site.js (atributo data-talk) aqui mesmo: ele continua na página, ouvindo, pensando
// e falando, e o que foi dito aparece numa faixa embaixo. Quando o rodapé sobe, ele sobe junto, em cima do rodapé.
import { useEffect, useRef, useState } from 'react';

export type Side = 'left' | 'right' | 'center';
export type Pose = {
  side: Side;
  mood?: 'listening' | 'talking' | 'pointing' | 'thinking' | 'happy' | 'resting' | 'sleepy';
  scene?: string | null;      // web/scenes/scenes.json: party, sleeping, coding, thinking, coffee, knock, love, wink, stars…
  over?: string | null;       // cena vestida por cima das outras (headphones)
  prop?: 'magnifier' | 'keyboard' | null;
  knock?: boolean;
  skins?: string[];           // web/skins/skins.json: vários = ele troca de roupa sozinho, um a cada 1,6 s
};

type Listener = (p: Pose) => void;
const listeners = new Set<Listener>();
let current: Pose = { side: 'right', mood: 'listening' };
let pokeFn: (side: number) => void = () => {};
let sideFn: (side: Side) => void = () => {};

// a página chama isto quando um capítulo vira o ativo
export const stage = {
  set(p: Pose) { current = p; listeners.forEach((l) => l(p)); },
  poke(side = 0) { pokeFn(side); },
  get pose() { return current; },
};

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function CodyStage({ label }: { label: string }) {
  const box = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [side, setSide] = useState<Side>('right');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true, frame = 0, paused = false, skinTimer = 0;
    let cleanup = () => {};
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const base = new URL('./', document.baseURI).href;
    sideFn = setSide;

    (async () => {
      try {
        const [{ createScene3d }, { createAnimator }, { validScenes }, { validSkins, skinScene, skinNamed }] = await Promise.all([
          import(/* @vite-ignore */ base + 'app/js/scene3d.js'), import(/* @vite-ignore */ base + 'app/js/animator.js'),
          import(/* @vite-ignore */ base + 'app/js/scenes.js'), import(/* @vite-ignore */ base + 'app/js/skins.js'),
        ]);
        if (!alive) return;
        const scene = createScene3d(canvas.current!, { bare: true });
        const animator = createAnimator({ quiet: still, mood: 'listening' });
        const [scenesData, skinsData] = await Promise.all([
          fetch(base + 'app/scenes/scenes.json').then((r) => r.json()).catch(() => null),
          fetch(base + 'app/skins/skins.json').then((r) => r.json()).catch(() => null),
        ]);
        const scenes: any[] = validScenes(scenesData);
        const skins: any[] = validSkins(skinsData);
        scene.setScenes(scenes, skins.map(skinScene).filter(Boolean));

        let skin: string | null = null;
        const wear = (id: string | null) => { skin = id && id !== 'classic' ? id : null; scene.setSkin(skinNamed(skins, id || 'classic')); };
        const apply = (p: Pose) => {
          animator.setMood(p.mood || 'listening');
          animator.setProp(p.prop || null);
          animator.setKnock(!!p.knock);
          clearInterval(skinTimer);
          if (p.skins?.length) {
            let i = 0; wear(p.skins[0]);
            if (!still && p.skins.length > 1) skinTimer = window.setInterval(() => { i = (i + 1) % p.skins!.length; wear(p.skins![i]); animator.poke(0); }, 1600);
          } else wear(null);
          setSide(p.side);
        };
        listeners.add(apply);
        apply(current);
        pokeFn = (s) => animator.poke(s);

        const measure = () => {
          const r = canvas.current!.getBoundingClientRect();
          scene.measure(Math.max(1, r.width), Math.max(1, r.height), Math.min(window.devicePixelRatio || 1, 1.75));
        };
        const ro = new ResizeObserver(measure); ro.observe(canvas.current!); measure();

        const eyes = (id: string | null) => (id ? scenes.find((s) => s.id === id)?.eyes ?? null : null);
        const draw = (t: number) => {
          frame = requestAnimationFrame(draw);
          if (paused || document.hidden) return;
          const q = animator.step(t / 1000);
          q.scene = current.scene || null;
          q.over = current.over || null;
          q.eyes = eyes(q.over) || eyes(q.scene);
          q.skin = skin ? `skin:${skin}` : null;
          scene.draw(q);
        };
        frame = requestAnimationFrame(draw);
        setReady(true);

        const look = (e: PointerEvent) => {
          const r = canvas.current!.getBoundingClientRect();
          const reach = Math.max(window.innerWidth, window.innerHeight) / 2;
          animator.lookAt((e.clientX - (r.left + r.width / 2)) / reach, (e.clientY - (r.top + r.height * 0.45)) / reach, performance.now() / 1000);
        };
        // a conversa acontece nele mesmo: o humor vem do site.js (listening, thinking, speaking) enquanto ela está aberta
        let talking = false;
        const onStage = (e: Event) => { talking = !!(e as CustomEvent).detail; if (!talking) apply(current); };
        const onMood = (e: Event) => {
          if (!talking) return;
          const m = String((e as CustomEvent).detail || '');
          animator.setMood(m === 'speaking' ? 'talking' : m === 'thinking' ? 'thinking' : 'listening');
        };
        // o rodapé carrega o Cody: o quanto do rodapé já apareceu é o quanto ele sobe (e encolhe um pouco)
        const lift = () => {
          const foot = document.getElementById('foot'), el = box.current;
          if (!foot || !el) return;
          const up = Math.max(0, window.innerHeight - foot.getBoundingClientRect().top);
          el.style.setProperty('--lift', `${Math.round(up)}px`);
          el.style.setProperty('--shrink', String(1 - Math.min(0.28, up / 1400)));
        };
        window.addEventListener('pointermove', look, { passive: true });
        document.addEventListener('cody-stage', onStage);
        document.addEventListener('cody-mood', onMood);
        window.addEventListener('scroll', lift, { passive: true });
        window.addEventListener('resize', lift, { passive: true });
        lift();
        cleanup = () => { listeners.delete(apply); ro.disconnect(); window.removeEventListener('pointermove', look); document.removeEventListener('cody-stage', onStage);
          document.removeEventListener('cody-mood', onMood); window.removeEventListener('scroll', lift); window.removeEventListener('resize', lift); };
      } catch {
        // sem WebGL ou sem os arquivos: a página segue só com o texto
      }
    })();

    return () => { alive = false; cancelAnimationFrame(frame); clearInterval(skinTimer); cleanup(); };
  }, []);

  return (
    <button ref={box} type="button" data-talk aria-label={label} title={label} data-side={side} data-ready={ready}
      className="cody-stage" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); stage.poke((e.clientX - r.left) / r.width * 2 - 1); }}>
      <span className="cody-lift">
        <span className="cody-floor" aria-hidden="true" />
        <canvas ref={canvas} className="cody-canvas" />
        <span className="cody-hit" aria-hidden="true" />
      </span>
    </button>
  );
}
