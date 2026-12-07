/* © 2026 Astridsen. Tous droits réservés. Logiciel confidentiel, toute copie, modification, diffusion ou rétro-ingénierie est interdite sans accord écrit d'Astridsen. */
/* Construction de la version mise en ligne : copie le site dans dist/ et brouille assets/js/*.js.
   Le code reste lisible dans le dépôt ; seule la copie servie aux navigateurs est brouillée.
   Réglages identiques à RADAR : noms globaux conservés (window.SONDE est partagé entre les fichiers),
   chaînes regroupées et encodées en base64, sans aplatissement du code ni autodéfense. */
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import JavaScriptObfuscator from 'javascript-obfuscator';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(RACINE, 'dist');
const MENTION = '/* © 2026 Astridsen. Tous droits réservés. Logiciel confidentiel, toute copie, modification, diffusion ou rétro-ingénierie est interdite sans accord écrit d\'Astridsen. */\n';
const REGLAGES = {
  compact: true,
  renameGlobals: false,
  stringArray: true,
  stringArrayEncoding: ['base64'],
  stringArrayThreshold: 1,
  controlFlowFlattening: false,
  deadCodeInjection: false,
  selfDefending: false,
  debugProtection: false,
  disableConsoleOutput: false,
  sourceMap: false,
  target: 'browser'
};

const t0 = Date.now();
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
/* Fichiers servis tels quels */
['index.html', 'manifest.webmanifest', 'sw.js', 'LICENSE'].forEach((f) => cpSync(join(RACINE, f), join(DIST, f)));
cpSync(join(RACINE, 'assets'), join(DIST, 'assets'), { recursive: true, filter: (src) => !/[\\/]assets[\\/]js[\\/].+\.js$/.test(src) });
cpSync(join(RACINE, 'cloudflare', '_headers'), join(DIST, '_headers'));
/* JavaScript brouillé */
const JS = join(RACINE, 'assets', 'js');
mkdirSync(join(DIST, 'assets', 'js'), { recursive: true });
let avant = 0, apres = 0;
for (const f of readdirSync(JS).filter((x) => x.endsWith('.js'))) {
  const src = readFileSync(join(JS, f), 'utf8');
  const out = MENTION + JavaScriptObfuscator.obfuscate(src, REGLAGES).getObfuscatedCode() + '\n';
  writeFileSync(join(DIST, 'assets', 'js', f), out);
  avant += src.length; apres += out.length;
  console.log('  brouillé  assets/js/' + f.padEnd(12) + Math.round(src.length / 1024) + ' Ko → ' + Math.round(out.length / 1024) + ' Ko');
}
const taille = (d) => readdirSync(d).reduce((n, f) => { const p = join(d, f); return n + (statSync(p).isDirectory() ? taille(p) : statSync(p).size); }, 0);
console.log('dist/ prêt en ' + (Date.now() - t0) + ' ms : JavaScript ' + Math.round(avant / 1024) + ' Ko → ' + Math.round(apres / 1024) + ' Ko, site complet ' + Math.round(taille(DIST) / 1024) + ' Ko');
