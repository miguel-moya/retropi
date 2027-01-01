// Prueba puntual: ¿qué imágenes tiene ScreenScraper para juegos de PS1 (sistema 57)? Escribe sonda/ps1.json y algunas imágenes.
import fs from 'node:fs/promises';
const E = process.env;
const auth = new URLSearchParams({ devid: E.SS_DEVID, devpassword: E.SS_DEVPASSWORD, softname: 'RetroPi', output: 'json' });
if (E.SS_USER) { auth.set('ssid', E.SS_USER); auth.set('sspassword', E.SS_PASSWORD || ''); }
const ss = async (ep, p) => { const r = await fetch(`https://api.screenscraper.fr/api2/${ep}?${auth}&${new URLSearchParams(p)}`); const t = await r.text(); try { return JSON.parse(t); } catch { return { aviso: t.slice(0, 200), status: r.status }; } };
const juegos = ['Final Fantasy VII', 'Metal Gear Solid', 'Gran Turismo 2', 'Oddworld Abe\'s Exoddus', 'Heart of Darkness', 'Ridge Racer Type 4', 'Air Combat', 'Libero Grande'];
await fs.mkdir('sonda', { recursive: true });
const out = [];
for (const t of juegos) {
  const r = await ss('jeuRecherche.php', { recherche: t, systemeid: 57 });
  const j = r.response?.jeux?.[0];
  if (!j || !j.id) { out.push({ t, error: r.aviso || 'sin resultado' }); continue; }
  const info = (await ss('jeuInfos.php', { gameid: j.id, systemeid: 57 })).response?.jeu || j;
  const medias = (info.medias || []).filter(m => /^box|^support|wheel/.test(m.type)).map(m => ({ type: m.type, region: m.region, url: m.url }));
  const tipos = {}; medias.forEach(m => { (tipos[m.type] ||= []).push(m.region); });
  out.push({ t, id: j.id, nombre: info.noms?.[0]?.text, tipos });
  const slug = t.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  for (const tipo of ['box-2D', 'box-2D-side', 'box-2D-back', 'box-3D']) {
    const m = medias.find(x => x.type === tipo && ['eu', 'sp', 'fr', 'uk', 'wor'].includes(x.region)) || medias.find(x => x.type === tipo);
    if (!m) continue;
    const img = await fetch(m.url + '&maxheight=600&outputformat=png');
    if (img.ok) await fs.writeFile(`sonda/${slug}-${tipo}-${m.region}.png`, Buffer.from(await img.arrayBuffer()));
  }
  await new Promise(r => setTimeout(r, 1500));
}
await fs.writeFile('sonda/ps1.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
