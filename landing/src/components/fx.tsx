// Peças de movimento reutilizadas: surgir ao rolar, luz que segue o mouse, inclinação 3D e botão magnético.
// Todas respeitam prefers-reduced-motion (o MotionConfig do App usa reducedMotion="user").
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type HTMLMotionProps } from 'motion/react';
import { useRef, type PointerEvent, type ReactNode } from 'react';

export const EASE = [0.16, 1, 0.3, 1] as const;

export function Reveal({ children, delay = 0, y = 28, className, as = 'div' }: { children: ReactNode; delay?: number; y?: number; className?: string; as?: 'div' | 'li' | 'section' }) {
  const still = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag className={className} initial={still ? false : { opacity: 0, y, filter: 'blur(10px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }} viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 0.9, ease: EASE, delay }}>
      {children}
    </Tag>
  );
}

// Escreve a posição do mouse em --mx/--my para o CSS .spot desenhar a luz.
export function spotlight(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget, box = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - box.left}px`);
  el.style.setProperty('--my', `${e.clientY - box.top}px`);
}

export function Tilt({ children, max = 6, className, ...rest }: { children: ReactNode; max?: number; className?: string } & HTMLMotionProps<'div'>) {
  const still = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0), py = useMotionValue(0);
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [max, -max]), { stiffness: 160, damping: 18 });
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-max, max]), { stiffness: 160, damping: 18 });
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (still || e.pointerType !== 'mouse') return;
    const box = ref.current!.getBoundingClientRect();
    px.set((e.clientX - box.left) / box.width - 0.5); py.set((e.clientY - box.top) / box.height - 0.5);
  };
  const leave = () => { px.set(0); py.set(0); };
  return (
    <motion.div ref={ref} className={className} onPointerMove={move} onPointerLeave={leave}
      style={{ rotateX: still ? 0 : rx, rotateY: still ? 0 : ry, transformPerspective: 1000 }} {...rest}>
      {children}
    </motion.div>
  );
}

export function Magnetic({ children, strength = 0.25, className }: { children: ReactNode; strength?: number; className?: string }) {
  const still = useReducedMotion();
  const x = useSpring(0, { stiffness: 220, damping: 16 }), y = useSpring(0, { stiffness: 220, damping: 16 });
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (still || e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - box.left - box.width / 2) * strength); y.set((e.clientY - box.top - box.height / 2) * strength);
  };
  return (
    <motion.div className={className} style={{ x, y }} onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0); }}>
      {children}
    </motion.div>
  );
}
