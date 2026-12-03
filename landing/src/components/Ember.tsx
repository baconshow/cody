// O fundo: uma névoa lenta, de preto para marrom, com um brilho quente onde está o mouse e um grão fino.
// WebGL puro (sem biblioteca). Renderiza em meia resolução e no máximo a 30 quadros por segundo, para quando a aba
// some, e com movimento reduzido desenha um quadro só. No tema claro as mesmas formas viram creme e areia.
import { useEffect, useRef } from 'react';

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_scroll;
uniform vec2 u_mouse;
uniform vec3 u_c0, u_c1, u_c2, u_c3;
uniform float u_glow;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
void main(){
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / u_res.y;
  vec2 p = vec2(uv.x * aspect, uv.y) * 1.35;
  float t = u_time * 0.028 + u_scroll * 0.35;
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p + 3.0 * q + vec2(1.7, 9.2) + 1.3 * t), fbm(p + 3.0 * q + vec2(8.3, 2.8) - t));
  float f = fbm(p + 2.4 * r);
  vec3 col = mix(u_c0, u_c1, smoothstep(0.25, 0.85, f));
  col = mix(col, u_c2, smoothstep(0.45, 1.0, f * length(q)) * 0.9);
  vec2 m = vec2(u_mouse.x * aspect, u_mouse.y);
  float d = distance(vec2(uv.x * aspect, uv.y), m);
  col += u_c3 * (exp(-d * d * 5.0) * 0.55 + pow(f, 5.0) * 0.6) * u_glow;
  float vig = smoothstep(1.35, 0.2, length((uv - 0.5) * vec2(1.0, 1.25)));
  col *= mix(0.55, 1.0, vig);
  col += (hash(gl_FragCoord.xy + fract(u_time * 7.0)) - 0.5) * 0.018;
  gl_FragColor = vec4(col, 1.0);
}`;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
const PALETTES = {
  dark: { c0: '#0a0807', c1: '#1c120c', c2: '#3b2416', c3: '#ff8a3d', glow: 0.32 },
  light: { c0: '#f6f1e7', c1: '#efe3d0', c2: '#e6cfb2', c3: '#ff8a3d', glow: 0.12 },
};

function currentTheme(): 'dark' | 'light' {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export default function Ember() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) { canvas.dataset.fallback = 'true'; return; }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src); gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.dataset.fallback = 'true'; return; }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = { res: u('u_res'), time: u('u_time'), scroll: u('u_scroll'), mouse: u('u_mouse'), c0: u('u_c0'), c1: u('u_c1'), c2: u('u_c2'), c3: u('u_c3'), glow: u('u_glow') };

    const paint = () => {
      const pal = PALETTES[currentTheme()];
      gl.uniform3fv(U.c0, hex(pal.c0)); gl.uniform3fv(U.c1, hex(pal.c1)); gl.uniform3fv(U.c2, hex(pal.c2)); gl.uniform3fv(U.c3, hex(pal.c3));
      gl.uniform1f(U.glow, pal.glow);
    };
    const size = () => {
      const scale = 0.5;
      canvas.width = Math.max(1, Math.round(window.innerWidth * scale));
      canvas.height = Math.max(1, Math.round(window.innerHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.res, canvas.width, canvas.height);
    };

    let target = { x: 0.7, y: 0.65 }, mouse = { ...target }, frame = 0, last = 0, start = performance.now();
    const draw = (now: number) => {
      mouse.x += (target.x - mouse.x) * 0.04; mouse.y += (target.y - mouse.y) * 0.04;
      gl.uniform1f(U.time, still ? 12 : (now - start) / 1000);
      gl.uniform1f(U.scroll, window.scrollY / Math.max(1, document.body.scrollHeight));
      gl.uniform2f(U.mouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 33) return;
      last = now; draw(now);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (still) { draw(performance.now()); return; }
      if (!document.hidden) frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => { target = { x: e.clientX / window.innerWidth, y: 1 - e.clientY / window.innerHeight }; };
    const onResize = () => { size(); if (still) draw(performance.now()); };
    const themeWatch = new MutationObserver(() => { paint(); if (still) draw(performance.now()); });

    paint(); size(); run();
    canvas.dataset.ready = 'true';
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', run);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', run);
      themeWatch.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="ember" aria-hidden="true" />;
}
