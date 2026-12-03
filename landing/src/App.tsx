import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import type { Content } from './content/types';
import Ember from './components/Ember';
import Nav from './components/Nav';
import Story from './components/Story';
import Footer from './components/Footer';
import { Field, Legacy } from './components/Legacy';
import { loadLegacy } from './lib/legacy';

// O filtro de "pedra" da palavra grande da seção de conectores: relevo com ruído, manchas e furinhos.
function StoneFilter() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <filter id="stone" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" seed="7" result="grain" />
        <feDiffuseLighting in="grain" lightingColor="#fff4e6" surfaceScale="2.4" result="lit"><feDistantLight azimuth="225" elevation="48" /></feDiffuseLighting>
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="3" result="blotch" />
        <feColorMatrix in="blotch" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.35" result="holes" />
        <feComposite in="SourceGraphic" in2="holes" operator="in" result="pitted" />
        <feComposite in="lit" in2="pitted" operator="in" result="litText" />
        <feBlend in="litText" in2="pitted" mode="multiply" />
      </filter>
    </svg>
  );
}

export default function App({ c }: { c: Content }) {
  useEffect(() => { loadLegacy(c.legacy); }, [c]);
  return (
    <MotionConfig reducedMotion="user">
      <StoneFilter />
      <Ember />
      <Field />
      <a className="skip" href="#main">{c.skip}</a>
      <Nav c={c} />
      <main id="main"><Story c={c} /></main>
      <Legacy c={c} />
      <Footer c={c} />
    </MotionConfig>
  );
}
