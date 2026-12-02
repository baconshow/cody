// Copia para public/ os arquivos que a página usa e que já existem no repositório, como o pages.yml faz com site/:
// mídia do README, a fonte, o ícone, os scripts e o three.js do Cody 3D, e os dois scripts do site antigo
// O Cody 3D grande da página usa web/js, web/skins e web/scenes sem alteração.
// (site.js: tema, Cody do canto, demonstração de voz, caixa de agradecer; cody3d.js: o Cody 3D). A lógica deles não
// muda: a página React só monta os elementos com os mesmos ids que eles procuram.
// public/ é gerada: não edite nada lá dentro, edite a origem.
import { cpSync, mkdirSync, readdirSync, rmSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..');
const pub = join(here, '..', 'public');
const from = (...p) => join(repo, ...p);

for (const dir of ['media', 'fonts', 'app']) rmSync(join(pub, dir), { recursive: true, force: true });
mkdirSync(join(pub, 'media'), { recursive: true });
mkdirSync(join(pub, 'fonts'), { recursive: true });

const copyAll = (src, dst, test) => {
  if (!existsSync(src)) return console.warn('faltando:', src);
  for (const name of readdirSync(src)) if (test(name)) copyFileSync(join(src, name), join(dst, name));
};
copyAll(from('docs', 'media'), join(pub, 'media'), (n) => n.endsWith('.gif'));
copyAll(from('docs', 'media', 'home'), join(pub, 'media'), (n) => n.endsWith('.jpg'));
copyFileSync(from('docs', 'media', 'play', 'feature-graphic.png'), join(pub, 'media', 'feature-graphic.png'));
// a tela do app num celular (capítulo "Seu celular é o controle remoto")
copyFileSync(from('docs', 'media', 'play', 'screenshot-1-coding.png'), join(pub, 'media', 'screenshot-1-coding.png'));
copyAll(from('web', 'fonts'), join(pub, 'fonts'), (n) => n.endsWith('.woff2'));
copyFileSync(from('web', 'icon-192.png'), join(pub, 'icon.png'));
cpSync(from('web', 'js'), join(pub, 'app', 'js'), { recursive: true });
cpSync(from('web', 'vendor'), join(pub, 'app', 'vendor'), { recursive: true });
// as skins e as cenas do Cody 3D (o palco da página usa as mesmas do app)
cpSync(from('web', 'skins'), join(pub, 'app', 'skins'), { recursive: true });
cpSync(from('web', 'scenes'), join(pub, 'app', 'scenes'), { recursive: true });
for (const file of ['site.js', 'cody3d.js']) copyFileSync(from('site', file), join(pub, file));
console.log('ativos copiados para public/');
