// the real Cody: the same 3D figure and the same animator as the app, over nothing. The drawing stays until it is
// ready, and for good where WebGL is missing.
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOOD = { listening: 'listening', thinking: 'thinking', speaking: 'talking' };
const hosts = { corner: document.getElementById('buddy'), stage: document.getElementById('stage-cody') };
const faces = {};
let staged = false, mood = '', frame = 0;

async function face(name, modules) {
  const host = hosts[name];
  const canvas = document.createElement('canvas');
  canvas.className = 'cody-3d';
  host.appendChild(canvas);
  const scene = modules.createScene3d(canvas, { bare: true });
  const animator = modules.createAnimator({ quiet: still, mood: 'happy' });
  faces[name] = { host, canvas, scene, animator, width: 0, height: 0 };
  host.classList.add('has-3d');
}

function draw(time) {
  frame = 0;
  const f = faces[staged ? 'stage' : 'corner'];
  if (f && !document.hidden) {
    const box = f.canvas.getBoundingClientRect();
    if (box.width > 1) {
      if (box.width !== f.width || box.height !== f.height) {
        f.scene.measure(box.width, box.height, window.devicePixelRatio || 1);
        f.width = box.width; f.height = box.height;
      }
      f.animator.setMood(MOOD[mood] || (staged ? 'happy' : 'listening'));
      f.scene.draw(f.animator.step(time / 1000));
    }
  }
  if (!document.hidden) frame = requestAnimationFrame(draw);
}
const run = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(draw); };

window.addEventListener('pointermove', (e) => {
  const f = faces[staged ? 'stage' : 'corner'];
  if (!f) return;
  const box = f.canvas.getBoundingClientRect();
  const reach = Math.max(window.innerWidth, window.innerHeight) / 2;
  f.animator.lookAt((e.clientX - (box.left + box.width / 2)) / reach, (e.clientY - (box.top + box.height * 0.45)) / reach, performance.now() / 1000);
}, { passive: true });
document.addEventListener('cody-mood', (e) => { mood = e.detail; });
document.addEventListener('visibilitychange', run);

try {
  const [{ createScene3d }, { createAnimator }] = await Promise.all([import('./app/js/scene3d.js'), import('./app/js/animator.js')]);
  const modules = { createScene3d, createAnimator };
  await face('corner', modules);
  document.addEventListener('cody-stage', async (e) => {
    staged = e.detail;
    if (staged && !faces.stage) { try { await face('stage', modules); } catch (error) { /* the drawing stays */ } }
  });
  run();
} catch (error) { /* no WebGL, or the files did not load: the drawing stays */ }
