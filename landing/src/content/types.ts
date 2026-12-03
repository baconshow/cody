// Formato dos textos da página. en.ts e pt.ts preenchem este formato; os componentes não têm texto próprio.
export type Link = { href: string; label: string };
export type QA = { q: string; a: string };
export type Feature = { tag: string; title: string; body: string; image: string; alt: string };
export type Command = { say: string; does: string };
export type Point = { title: string; body: string; icon: 'bill' | 'token' | 'key' | 'voice' | 'cloud' | 'lock' };

export type Content = {
  lang: 'en' | 'pt';
  skip: string;
  nav: { label: string; links: Link[]; other: { href: string; label: string; aria: string; hreflang: string }; theme: string; download: string; menu: string };
  hero: { title: [string, string, string]; lead: string; wake: string; get: { windows: string; installer: string; mac: string; linux: string; source: string };
    proofLabel: string; proof: string[]; shots: { src: string; alt: string }[]; caption: string };
  turn: [string, string];
  does: { eyebrow: string; title: string; lead: string; items: Feature[] };
  say: { eyebrow: string; title: string; lead: string; you: string; cody: string; commands: Command[]; note: string };
  work: { eyebrow: string; title: string; items: QA[] };
  phone: { eyebrow: string; title: string; lead: string; image: string; alt: string };
  tagline: { aria: string; text: string; joy: string };
  connectors: { eyebrow: string; title: string; punch: string; lead: string; ask: string; note: string };
  cue: { scroll: string; talk: string };
  setup: { eyebrow: string; title: string; items: Point[] };
  install: { eyebrow: string; title: string; need: [string, string, string]; steps: { title: string; body: string }[];
    extras: { tag: string; title: string; body: string; link: Link }[] };
  free: { eyebrow: string; title: string; lead: string; free: { price: string; body: string; cta: string }; thanks: { price: string; body: string; soon: string } };
  faq: { eyebrow: string; title: string; items: (QA & { tag: string })[] };
  end: { title: string; punch: string; talk: string };
  supporters: { title: string; body: string; empty: string; cta: string };
  footer: { links: Link[]; legal: string };
  legacy: Record<string, string>;
  dialog: { close: string; title: string; body: string; card: string; cardCta: string; pix: string; amount: string; qrAlt: string; copy: string; wallCard: string; wallPix: string };
  stage: { label: string; close: string; tap: string; placeholder: string; question: string; note: string };
};
