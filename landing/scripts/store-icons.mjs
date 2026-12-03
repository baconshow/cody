// Baixa o ícone oficial de cada app na App Store (o mesmo que aparece na loja) para public/store/<nome>.jpg.
// Roda à mão quando a lista muda: `node scripts/store-icons.mjs`. Os arquivos ficam no repositório, então o build
// não depende da loja estar no ar. Os números são os ids dos apps na loja (apps.apple.com/app/id<numero>).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const STORE = {
  github: 1477376905, notion: 1232780281, gmail: 422689480, googledrive: 507874739, linear: 1645587184, figma: 1152747299,
  stripe: 978516833, jira: 1006972087, asana: 489969512, hubspot: 1107711722, airtable: 914172636, dropbox: 327630330,
  googlecalendar: 909319292, shopify: 371294472, todoist: 572688855, discord: 985746746, miro: 1180074773, trello: 461504587,
  zoom: 546505307, clickup: 1535098836, confluence: 1006971684, googlesheets: 842849113, googledocs: 842842640,
  youtube: 544007664, whatsapp: 310633997, telegram: 686449807, intercom: 739927601, datadog: 1391380318, slack: 618783545,
};
const SIZE = 168;                                        // o ladrilho tem até 76 px: o dobro, para tela de alta densidade

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'store');
mkdirSync(out, { recursive: true });
const found = await (await fetch(`https://itunes.apple.com/lookup?id=${Object.values(STORE).join(',')}&country=us`)).json();
const byId = new Map(found.results.map((a) => [a.trackId, a]));
for (const [name, id] of Object.entries(STORE)) {
  const app = byId.get(id);
  if (!app) { console.warn('não achei:', name, id); continue; }
  const url = app.artworkUrl512.replace(/\/\d+x\d+bb\.\w+$/, `/${SIZE}x${SIZE}bb.jpg`);
  const image = await fetch(url);
  if (!image.ok) { console.warn('sem imagem:', name, image.status); continue; }
  writeFileSync(join(out, `${name}.jpg`), Buffer.from(await image.arrayBuffer()));
  console.log(name, '·', app.trackName, '·', app.sellerName);
}
