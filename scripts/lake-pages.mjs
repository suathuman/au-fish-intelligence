// Public lake pages (/see/<id>/): the official angling rules per lake as plain HTML that search engines and AI assistants
// can read — the app itself is a single-page app they cannot see into. Built from src/data/rulesCH.json after `vite build`.
// Only structured fields are printed (season, size, limit, hours, free angling, sources, date of the text). Free-text research
// notes are not shown here: they are partly English and belong next to the full rule in the app.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SITE = 'https://au-fish-intelligence.pages.dev';
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const CANTON = { ZH: 'Zürich', BE: 'Bern', LU: 'Luzern', UR: 'Uri', SZ: 'Schwyz', OW: 'Obwalden', NW: 'Nidwalden', GL: 'Glarus', ZG: 'Zug', FR: 'Freiburg', SO: 'Solothurn', BS: 'Basel-Stadt', BL: 'Basel-Landschaft', SH: 'Schaffhausen', AR: 'Appenzell Ausserrhoden', AI: 'Appenzell Innerrhoden', SG: 'St. Gallen', GR: 'Graubünden', AG: 'Aargau', TG: 'Thurgau', TI: 'Tessin', VD: 'Waadt', VS: 'Wallis', NE: 'Neuenburg', GE: 'Genf', JU: 'Jura' };
const FISH_ART = { Egli: 'egli', Hecht: 'hecht', Zander: 'zander', Forelle: 'forelle', Felchen: 'felchen', Karpfen: 'karpfen', Wels: 'wels', Seesaibling: 'seesaibling', 'Äsche': 'aesche', Schleie: 'schleie', Barbe: 'barbe', Laube: 'laube', Kaulbarsch: 'kaulbarsch' };

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** "10-01" → "1. Oktober" (the data writes the end of February as 02-29) */
export const dayDe = (md) => { const [m, d] = md.split('-').map(Number); return md === '02-29' ? 'Ende Februar' : `${d}. ${MONTHS[m - 1]}`; };
export const seasonDe = (c) => `${dayDe(c.from)} bis ${dayDe(c.to)}`;
const hh = (h) => `${String(h).padStart(2, '0')} Uhr`;
export function hoursDe(h) {
  if (!h) return null;
  if (h.kind === 'any') return 'Im amtlichen Text ist keine Tageszeit eingeschränkt.';
  if (h.kind === 'window') return `Während der Sommerzeit von ${hh(h.summer[0])} bis ${hh(h.summer[1])}, in der übrigen Zeit von ${hh(h.winter[0])} bis ${hh(h.winter[1])}.`;
  if (h.kind === 'sun') return `Von ${h.before} Minuten vor Sonnenaufgang bis ${h.after} Minuten nach Sonnenuntergang.`;
  if (h.kind === 'ban') return h.periods.map((p) => `${dayDe(p.from)} bis ${dayDe(p.to)}: kein Fischen zwischen ${hh(p.ban[0])} und ${hh(p.ban[1])}.`).join(' ');
  return null;
}
const cantons = (l) => l.cantons.map((c) => CANTON[c] ?? c).join(', ');
const slug = (l) => l.id;
const srcTitle = (s) => s.title.split(' — ')[0].split(' (')[0].trim();
const lakeTitle = (l) => (l.part && !/^(CH|ganzer See)$/.test(l.part) && l.name === 'Bodensee' ? `${l.name} (${l.part.split(' (')[0]})` : l.name);

function rows(l) {
  return l.rules.filter((r) => r.species !== 'Übrige').map((r) => {
    const art = FISH_ART[r.species] && existsSync(join(ROOT, 'public/art/fish', FISH_ART[r.species] + '.webp')) ? `<img src="/art/fish/${FISH_ART[r.species]}.webp" alt="" width="64" height="34" loading="lazy">` : '<i class="ph"></i>';
    const season = r.protectedAllYear ? '<b class="warn">ganzjährig geschützt</b>' : r.closed ? esc(seasonDe(r.closed)) : 'keine Schonzeit im Text';
    return `<tr data-from="${r.closed?.from ?? ''}" data-to="${r.closed?.to ?? ''}" data-prot="${r.protectedAllYear ? 1 : 0}"><th scope="row">${art}<span>${esc(r.label)}</span></th><td data-l="Schonzeit">${season}<em class="now" hidden>heute Schonzeit</em></td><td data-l="Mindestmass">${r.minSizeCm != null && !r.protectedAllYear ? `${r.minSizeCm} cm` : '–'}</td><td data-l="Tagesfang">${r.dailyLimit != null && !r.protectedAllYear ? `${r.dailyLimit} Stück` : '–'}</td></tr>`;
  }).join('\n');
}
function faq(l) {
  const n = lakeTitle(l), out = [];
  for (const r of l.rules.filter((x) => ['Forelle', 'Hecht', 'Egli', 'Felchen', 'Zander'].includes(x.species)).slice(0, 4)) {
    const a = r.protectedAllYear ? `${r.label} ist am ${n} ganzjährig geschützt.`
      : `${r.closed ? `Die Schonzeit dauert vom ${seasonDe(r.closed)}.` : 'Im gelesenen amtlichen Text steht keine Schonzeit.'}${r.minSizeCm != null ? ` Mindestmass: ${r.minSizeCm} cm.` : ''}${r.dailyLimit != null ? ` Tagesfang: ${r.dailyLimit} Stück.` : ''}`;
    out.push([`Wann ist Schonzeit für ${r.species} am ${n}?`, `${a} Stand des Textes: ${l.stand}.`]);
  }
  if (l.free.allowed != null) out.push([`Darf man am ${n} ohne Patent fischen?`, l.free.allowed ? `Ja, vom Ufer gibt es ein Freiangelrecht mit Einschränkungen. Die genauen Bedingungen stehen im amtlichen Text (Quellen unten).` : `Nein, im gelesenen amtlichen Text gibt es kein Freiangelrecht: es braucht ein Patent.`]);
  const h = hoursDe(l.hours);
  if (h) out.push([`Zu welchen Zeiten darf man am ${n} fischen?`, h]);
  return out;
}

export function lakePage(l, presence) {
  const n = lakeTitle(l), url = `${SITE}/see/${slug(l)}/`, h = hoursDe(l.hours), q = faq(l);
  const desc = `Schonzeiten, Mindestmasse, Tagesfang und Angelzeiten am ${n} (${cantons(l)}) aus dem amtlichen Text, mit Quelle. Stand: ${l.stand}.`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Seen', item: `${SITE}/see/` }, { '@type': 'ListItem', position: 2, name: n, item: url }] },
    ...(q.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: q.map(([a, b]) => ({ '@type': 'Question', name: a, acceptedAnswer: { '@type': 'Answer', text: b } })) }] : []),
  ];
  const sp = presence?.species?.filter((s) => s.survey).map((s) => s.de.split(' (')[0]) ?? [];
  return `<!doctype html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Fischen am ${esc(n)}: Schonzeiten, Mindestmasse, Patent | Bisszyt</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:title" content="Fischen am ${esc(n)}: Schonzeiten und Mindestmasse"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/icons/icon-512.png"><meta property="og:locale" content="de_CH">
<meta name="theme-color" content="#04101c">
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/see/see.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<header class="top"><a class="brand" href="/"><img src="/icons/icon.svg" alt="" width="28" height="28">Bisszyt</a><a class="cta-s" href="/">App öffnen</a></header>
<main>
<nav class="crumb"><a href="/see/">Alle Seen</a> › ${esc(n)}</nav>
<h1>Fischen am ${esc(n)}</h1>
<p class="lead">Schonzeiten, Mindestmasse und Angelzeiten aus dem amtlichen Text. Kanton${l.cantons.length > 1 ? 'e' : ''}: ${esc(cantons(l))}.</p>
<p class="stand${l.oldText ? ' old' : ''}"><b>Stand des gelesenen Textes:</b> ${esc(l.stand)}${l.oldText ? '. Das ist eine ältere Fassung: bitte vor dem Fischen beim Kanton prüfen.' : ''}</p>

<section class="today" id="heute" hidden><h2>Heute am ${esc(n)}</h2><p id="heute-txt"></p></section>

<section>
<h2>Schonzeiten, Mindestmasse und Tagesfang</h2>
${l.rules.length ? `<div class="tbl"><table>
<thead><tr><th>Fisch</th><th>Schonzeit</th><th>Mindestmass</th><th>Tagesfang</th></tr></thead>
<tbody>
${rows(l)}
</tbody></table></div>
<p class="note">„–“ heisst: im gelesenen Text steht dazu keine Zahl. Das bedeutet nicht automatisch, dass es keine Regel gibt.</p>` : `<p class="note">Für diesen See haben wir im gelesenen Text keine Schonzeiten oder Mindestmasse gefunden. Bitte direkt beim Kanton nachsehen (Quellen unten).</p>`}
</section>

<section class="grid">
<div class="card"><h2>Angelzeiten</h2><p>${h ? esc(h) : 'Im gelesenen Text haben wir keine Angelzeiten gefunden (nicht verifiziert).'}</p></div>
<div class="card"><h2>Fischen ohne Patent</h2><p>${l.free.allowed === true ? 'Vom Ufer gibt es ein Freiangelrecht mit Einschränkungen (zum Beispiel bei Rute, Haken und Köder). Die Bedingungen stehen im amtlichen Text.' : l.free.allowed === false ? 'Kein Freiangelrecht im gelesenen Text: es braucht ein Patent.' : 'Ob es ein Freiangelrecht gibt, konnten wir nicht verifizieren.'}</p>${l.buyUrl ? `<p><a class="ext" href="${esc(l.buyUrl)}" rel="noopener">Patent beim Kanton beziehen</a></p>` : ''}</div>
</section>

${sp.length ? `<section><h2>Fische im ${esc(n)}</h2><p>${sp.map(esc).join(', ')}.</p><p class="note">Nachgewiesen in der Befischung „${esc(presence.source.title)}“ (${presence.source.year}). <a class="ext" href="${esc(presence.source.url)}" rel="noopener">Bericht</a></p></section>` : ''}

<section class="app">
<img src="/art/rig/koederfisch.webp" alt="" width="640" height="357" loading="lazy">
<div><h2>Wann beissen sie heute am ${esc(n)}?</h2><p>Bisszyt rechnet für dein Ufer die besten Stunden aus Wetter, Wind, Luftdruck und Wassertemperatur und zeigt die passende Montage. Gratis ausprobieren, ohne Konto.</p><a class="cta" href="/">Bisszyt öffnen</a></div>
</section>

${q.length ? `<section><h2>Häufige Fragen</h2>${q.map(([a, b]) => `<details><summary>${esc(a)}</summary><p>${esc(b)}</p></details>`).join('')}</section>` : ''}

<section><h2>Quellen</h2><ul class="src">${l.sources.map((s) => (s.url ? `<li><a class="ext" href="${esc(s.url)}" rel="noopener">${esc(srcTitle(s))}</a></li>` : `<li>${esc(srcTitle(s))}</li>`)).join('')}</ul>
<p class="note">Verbindlich ist immer der aktuelle amtliche Text des Kantons. Diese Seite fasst zusammen, was wir dort gelesen haben, und ersetzt ihn nicht. Karten der Schon- und Sperrgebiete sind hier nicht enthalten.</p></section>
</main>
<footer><a href="/see/">Alle Seen</a> · <a href="/">Bisszyt App</a> · <a href="/privacy.html">Datenschutz</a><br>Fischbilder: KI-Illustrationen (Artlist).</footer>
<script src="/see/see.js" defer></script>
</body>
</html>`;
}

export function indexPage(lakes) {
  const by = {};
  for (const l of lakes) (by[l.cantons[0]] ??= []).push(l);
  const url = `${SITE}/see/`;
  return `<!doctype html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Fischen in der Schweiz: Schonzeiten und Mindestmasse von ${lakes.length} Seen | Bisszyt</title>
<meta name="description" content="Schonzeiten, Mindestmasse, Tagesfang und Angelzeiten von ${lakes.length} Schweizer Seen, aus den amtlichen Texten der Kantone, mit Quelle und Stand.">
<link rel="canonical" href="${url}">
<meta property="og:title" content="Schonzeiten und Mindestmasse von ${lakes.length} Schweizer Seen"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/icons/icon-512.png">
<meta name="theme-color" content="#04101c">
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/see/see.css">
</head>
<body>
<header class="top"><a class="brand" href="/"><img src="/icons/icon.svg" alt="" width="28" height="28">Bisszyt</a><a class="cta-s" href="/">App öffnen</a></header>
<main>
<h1>Fischen an Schweizer Seen</h1>
<p class="lead">Schonzeiten, Mindestmasse und Angelzeiten von ${lakes.length} Seen, aus den amtlichen Texten der Kantone. Jede Seite nennt Quelle und Stand.</p>
${Object.keys(by).sort((a, b) => (CANTON[a] ?? a).localeCompare(CANTON[b] ?? b, 'de')).map((c) => `<section><h2>${esc(CANTON[c] ?? c)}</h2><ul class="lakes">${by[c].map((l) => `<li><a href="/see/${slug(l)}/"><b>${esc(lakeTitle(l))}</b><span>${l.rules.filter((r) => r.species !== 'Übrige').length} Fischarten · Stand ${esc(l.stand.replace(/^(Stand|gültig ab|gültig|en vigueur|stato|in Kraft seit|Ausgabe|Édition) /, ''))}</span></a></li>`).join('')}</ul></section>`).join('\n')}
</main>
<footer><a href="/">Bisszyt App</a> · <a href="/privacy.html">Datenschutz</a></footer>
</body>
</html>`;
}

export const CSS = `:root{--bg:#04101c;--card:#0c1c2c;--fg:#eef5fa;--mut:#93a8b6;--line:#1c3246;--acc:#43c6ff;--warn:#f0b354;--good:#4fd6a0;color-scheme:dark}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:17px/1.55 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,sans-serif;padding:0 max(18px,env(safe-area-inset-right)) 0 max(18px,env(safe-area-inset-left))}
a{color:var(--acc)}main,.top,footer{max-width:820px;margin:0 auto}
.top{display:flex;justify-content:space-between;align-items:center;padding:16px 0}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:20px;letter-spacing:-.03em;color:var(--fg);text-decoration:none}.brand img{border-radius:8px}
.cta-s{font-weight:700;font-size:14px;text-decoration:none;color:#04101c;background:#fff;border-radius:99px;padding:8px 14px}
.crumb{font-size:14px;color:var(--mut);margin:8px 0 0}
h1{font-size:clamp(34px,8vw,56px);line-height:1.02;letter-spacing:-.035em;margin:14px 0 10px;text-wrap:balance}
h2{font-size:22px;letter-spacing:-.015em;margin:0 0 10px;text-wrap:balance}
.lead{font-size:19px;color:var(--mut);margin:0 0 14px;max-width:60ch}
section{margin:34px 0}
.stand{display:inline-block;margin:0;font-size:14px;background:var(--card);border-radius:12px;padding:8px 12px;color:var(--mut)}.stand b{color:var(--fg)}.stand.old{border:1px solid var(--warn);color:var(--warn)}
.today{background:linear-gradient(135deg,#0d2a40,#0c1c2c);border-radius:22px;padding:18px 20px}.today p{margin:0;font-size:18px}
.tbl{border-radius:18px;background:var(--card);overflow:hidden}
table{width:100%;border-collapse:collapse;font-size:16px}
thead th{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);text-align:left;padding:12px 14px}
tbody th,td{padding:12px 14px;border-top:1px solid var(--line);text-align:left;vertical-align:middle;font-weight:400}
tbody th{display:flex;align-items:center;gap:12px;font-weight:700}
tbody th img,.ph{width:64px;height:34px;object-fit:cover;border-radius:8px;background:#fff;flex:none}.ph{display:inline-block;background:var(--line)}
tr.closed td:first-of-type{color:var(--warn)}
.now[hidden],.today[hidden]{display:none}
.now{display:block;font-style:normal;font-size:12px;font-weight:800;color:var(--warn);text-transform:uppercase;letter-spacing:.06em}
.warn{color:var(--warn)}
.note{font-size:14px;color:var(--mut);margin:10px 0 0;max-width:68ch}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
.card{background:var(--card);border-radius:18px;padding:18px}.card p{margin:0 0 8px}
.app{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:0;background:var(--card);border-radius:22px;overflow:hidden;align-items:center}
.app img{width:100%;height:100%;min-height:200px;object-fit:cover;display:block}.app div{padding:22px}.app p{margin:0 0 14px;color:var(--mut)}
.cta{display:inline-block;background:#fff;color:#04101c;font-weight:800;text-decoration:none;border-radius:99px;padding:13px 22px}
details{background:var(--card);border-radius:14px;padding:14px 16px;margin:8px 0}summary{font-weight:700;cursor:pointer}details p{margin:8px 0 0;color:var(--mut)}
.src{padding-left:18px;margin:0;display:grid;gap:6px;overflow-wrap:anywhere}
.lakes{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
.lakes a{display:grid;gap:2px;background:var(--card);border-radius:16px;padding:14px 16px;text-decoration:none;color:var(--fg)}.lakes span{font-size:13px;color:var(--mut)}
footer{padding:28px 0 calc(28px + env(safe-area-inset-bottom));font-size:14px;color:var(--mut);border-top:1px solid var(--line);margin-top:40px;line-height:1.9}
a:focus-visible,summary:focus-visible{outline:2px solid var(--acc);outline-offset:3px;border-radius:6px}
@media (max-width:600px){.app{grid-template-columns:1fr}.app img{min-height:0;aspect-ratio:16/9}
 thead{display:none}tbody tr{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid var(--line);padding:10px 0}
 tbody th{grid-column:1/-1;border:0;padding:6px 14px}td{border:0;padding:4px 14px;font-size:15px}td::before{content:attr(data-l);display:block;font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:var(--mut)}td[data-l="Schonzeit"]{grid-column:1/-1}}
`;
// "today" line: which fish are in closed season right now (dates in Swiss time). Without JavaScript the table says it all.
export const JS = `(function(){var d=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Zurich',month:'2-digit',day:'2-digit'}).format(new Date()).replace('/','-');
var c=[],o=0;document.querySelectorAll('tbody tr').forEach(function(r){var f=r.dataset.from,t=r.dataset.to,p=r.dataset.prot==='1';
var cl=p||(f&&t&&(f<=t?(d>=f&&d<=t):(d>=f||d<=t)));if(cl){r.classList.add('closed');if(!p){var n=r.querySelector('.now');if(n)n.hidden=false}c.push(r.querySelector('th span').textContent)}else o++});
var s=document.getElementById('heute'),x=document.getElementById('heute-txt');if(!s||!x||!(c.length+o))return;
x.textContent=c.length?('Heute nicht befischen (Schonzeit oder geschützt): '+c.join(', ')+'.'):'Heute ist laut Tabelle keine der aufgeführten Arten in der Schonzeit.';s.hidden=false})();`;

export function build(out = join(ROOT, 'dist')) {
  const db = JSON.parse(readFileSync(join(ROOT, 'src/data/rulesCH.json'), 'utf8'));
  const dir = join(out, 'see');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'see.css'), CSS);
  writeFileSync(join(dir, 'see.js'), JS);
  writeFileSync(join(dir, 'index.html'), indexPage(db.lakes));
  for (const l of db.lakes) { mkdirSync(join(dir, slug(l)), { recursive: true }); writeFileSync(join(dir, slug(l), 'index.html'), lakePage(l, db.presence[l.id])); }
  const today = new Date().toISOString().slice(0, 10);
  const urls = [`${SITE}/`, `${SITE}/see/`, ...db.lakes.map((l) => `${SITE}/see/${slug(l)}/`)];
  writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  return db.lakes.length;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) console.log(`lake pages: ${build()} lakes → dist/see/`);
