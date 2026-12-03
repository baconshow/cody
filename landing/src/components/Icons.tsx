// Ícones de traço, desenhados aqui (sem biblioteca), herdam a cor do texto.
import type { SVGProps } from 'react';

const base = (p: SVGProps<SVGSVGElement>) => ({ width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, ...p });

export const Download = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M12 4v11" /><path d="m7 10 5 5 5-5" /><path d="M5 19h14" /></svg>;
export const ArrowUpRight = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M7 17 17 7" /><path d="M8 7h9v9" /></svg>;
export const Plus = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M12 5v14" /><path d="M5 12h14" /></svg>;
export const Code = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="m9 8-4 4 4 4" /><path d="m15 8 4 4-4 4" /></svg>;
export const Sun = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
export const Moon = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" /></svg>;
export const Mic = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M12 18v3" /></svg>;

const point = {
  bill: <><rect x="3" y="6" width="18" height="12" rx="3" /><path d="M3 10h18" /><path d="M7 15h3" /></>,
  token: <><circle cx="12" cy="12" r="8" /><path d="M9 12h6" /><path d="M12 9v6" /></>,
  key: <><circle cx="8" cy="14" r="4" /><path d="m11 11 8-8" /><path d="m16 6 3 3" /></>,
  voice: <><path d="M4 10v4" /><path d="M8 7v10" /><path d="M12 4v16" /><path d="M16 7v10" /><path d="M20 10v4" /></>,
  cloud: <><path d="M7 18h10a4 4 0 0 0 .6-8 6 6 0 0 0-11.4 1.6A3.3 3.3 0 0 0 7 18Z" /><path d="m4 4 16 16" /></>,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 7.6-1.7" /></>,
} as const;
export const PointIcon = ({ name, ...p }: { name: keyof typeof point } & SVGProps<SVGSVGElement>) => <svg {...base(p)}>{point[name]}</svg>;
