# Landing page do Cody em React

A página de cody.pet refeita em React, como uma história rolada ao lado do Cody 3D de verdade. O Cody fica fixo de um
lado da tela e olha para o cursor. O texto sobe do outro lado e, quando chega nele, o Cody leva um susto. Quando o
capítulo muda de lado, ele pula para o outro lado. Cada capítulo também muda o que ele está fazendo: fone, lupa,
programando, troca de skin, café, coração, festa.

Duas páginas, como antes: `index.html` (inglês) e `pt.html` (português).

## Rodar

```bash
cd landing
npm install          # instala as dependências do package.json
npm run dev          # copia mídia, fonte e scripts para public/ e abre em http://localhost:5173
npm run build        # gera a versão final em landing/dist/
npm run preview      # serve o dist/ para conferir antes de publicar
```

`npm run sync` (chamado pelo dev e pelo build) copia para `public/` o que já existe no repositório. Nada disso entra no
git (está no `.gitignore`):

- `docs/media/` → `public/media/` (GIFs e fotos);
- `web/fonts/` → `public/fonts/` (Varela Round);
- `web/icon-192.png` → `public/icon.png`;
- `web/js`, `web/vendor`, `web/skins`, `web/scenes` → `public/app/` (o Cody 3D do app, sem mudança);
- `site/site.js` e `site/cody3d.js` → `public/` (tema, demonstração de voz, caixa de Pix; sem mudança de lógica).

## Como a página é montada

| Arquivo | O que faz |
|---|---|
| `src/components/CodyStage.tsx` | Monta o Cody 3D com `createScene3d` e `createAnimator` do app. Recebe a pose de cada capítulo: lado, humor, cena, objeto e skins. |
| `src/components/Story.tsx` | Os capítulos, a animação do texto (palavra por palavra) e o "susto" quando o texto chega no Cody. |
| `src/components/Ember.tsx` | O fundo preto que vira marrom, em WebGL, com brilho quente no mouse. |
| `src/components/Nav.tsx` | Menu em pílula que encolhe ao rolar, com destaque deslizando entre os links. |
| `src/components/Legacy.tsx` | Os elementos que o `site.js` e o `cody3d.js` procuram pelos mesmos ids: caixa de agradecer, demonstração de voz, `#buddy`, `#field`. |
| `src/content/en.ts`, `pt.ts` | Todo o texto. Os componentes não têm texto próprio. |

Pose de cada capítulo (em `Story.tsx`):

| Capítulo | Cody | Faz |
|---|---|---|
| Hero | direita | ouvindo, olha o cursor |
| "Toda ferramenta de IA..." | direita | dormindo (cena `sleeping`) |
| O que faz | direita | estrelas nos olhos |
| Ouvidos | direita | fone (`headphones`) |
| Olhos | direita | lupa (`magnifier`) |
| Mãos | direita | programando (`coding`) e os dois GIFs |
| Um rosto | direita | troca de skin: abóbora, aviador, chefe, pixel |
| Fale com ele | **esquerda** | fala enquanto o terminal digita |
| Trabalho real | esquerda | bate na tela (`knock`) |
| Conectores | **centro** | "Cody" em pedra atrás dele, apps passando em 3 profundidades |
| Celular | **direita** | café (`coffee`) |
| Frase | **esquerda** | piscadela (`wink`) |
| Seu ambiente | esquerda | feliz, painel com chaves ligadas |
| Instalação | **direita** | apontando |
| Grátis | direita | coração (`love`) |
| Dúvidas | **esquerda** | pensando |
| Final | **centro** | festa (`party`) |

Clicar no Cody abre a demonstração de voz do site antigo (`data-talk`). Com movimento reduzido no sistema, nada
desliza, o texto aparece sem animação e o Cody fica quieto.

## Publicar

### GitHub Pages
O `pages.yml` atual publica `site/`. Para publicar esta página, troque o passo de montagem pelo build. Não está
aplicado: decida antes de trocar.

```yaml
on:
  push:
    branches: [main]
    paths: [landing/**, site/**, docs/media/**, web/fonts/**, web/icon-192.png, web/js/**, web/vendor/**, web/skins/**, web/scenes/**, tools/thanks.py, cody/qr.py]
# ...
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - name: Landing page (React)
        working-directory: landing
        run: npm ci && npm run build
      - name: The thank-you box (card link and Pix codes, from site/thanks.json)
        run: python3 tools/thanks.py site/thanks.json landing/dist/thanks
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: landing/dist
      - id: deployment
        uses: actions/deploy-pages@v4
```

### GCP
O `dist/` é estático. Um bucket com site estático, ou o Cloud Run servindo a pasta, funciona sem mudar nada.
Os caminhos são relativos (`base: './'`).

## Textos

O texto veio do site aprovado, encurtado. Também há algumas linhas novas.

**Novas** (em inglês e português, em `en.ts` e `pt.ts`):
- seção Conectores: título, frase laranja, parágrafo e a nota sobre as marcas;
- "Scroll" / "Role" e "Click Cody to talk" / "Clique no Cody para conversar".

**Encurtadas:**
- **hero:** saíram a frase longa sobre sessões e agentes e a linha "More control...";
- **O que faz:** saiu a frase "Same sessions, same files...", e os textos dos quatro cartões ficaram com uma ou duas frases;
- **seção do harness:** virou dois comandos dentro de "Fale com ele"; o parágrafo sobre os apps do sistema saiu;
- respostas de "Trabalho real", celular, "Seu ambiente" e os extras da instalação também foram encurtados.

## Pendências

- **"CODY" de pedra:** está em Varela Round com filtro de pedra (relevo, manchas, furos). Escrito à mão pede outra
  fonte só nessa arte. Por exemplo Permanent Marker, Rock Salt ou Caveat Brush, todas OFL. Falta você decidir.
- **Logos dos conectores:** vêm do pacote `simple-icons` (licença CC0). As marcas são dos donos. A lista está em
  `APPS`, em `Story.tsx`. Confira se quer mostrar todas.
- **Números dos conectores:** o texto diz "centenas de conectores" e "dezenas de milhares de servidores MCP" de
  propósito, porque as contagens públicas mudam toda semana.
- **Pix e cartão em teste local:** `thanks/pay.json` só existe depois do `tools/thanks.py`. Rodando local, o botão fica
  em "Em breve" e o console mostra um 404. É esperado.
