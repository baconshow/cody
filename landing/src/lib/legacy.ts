// Carrega, uma vez e depois da primeira renderização, os dois scripts do site antigo sem mudar nada neles:
// site.js (tema, Cody do canto, demonstração de voz, caixa de agradecer, estrelinhas do fundo, frase que acende)
// e cody3d.js (o Cody 3D). Eles procuram os elementos pelos mesmos ids de antes, que a página React monta.
let loaded = false;

export function loadLegacy(text: Record<string, string>) {
  if (loaded) return;
  loaded = true;
  (window as unknown as { CODY_TEXT: Record<string, string> }).CODY_TEXT = text;
  const base = new URL('./', document.baseURI).href;
  const classic = document.createElement('script');
  classic.src = base + 'site.js';
  classic.onload = () => {
    const module = document.createElement('script');
    module.type = 'module';
    module.src = base + 'cody3d.js';
    document.body.appendChild(module);
  };
  document.body.appendChild(classic);
}
