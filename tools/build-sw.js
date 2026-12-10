// Réécrit VERSION et ASSETS dans sw.js à partir des fichiers de l'appli.
// La version est une empreinte du contenu : toute modification déclenche
// une mise à jour chez l'utilisateur.  Usage : npm run sw
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const walk = (dir) => readdirSync(join(root, dir)).flatMap((f) => {
  const p = join(dir, f);
  return statSync(join(root, p)).isDirectory() ? walk(p) : [p];
});
const files = [
  'index.html', 'manifest.webmanifest',
  ...walk('css'), ...walk('js'),
  ...walk('fonts').filter((f) => f.endsWith('.woff2')),
  ...walk('icons').filter((f) => f.endsWith('.png')),
  'vendor/three.module.min.js',
].map((f) => f.split('\\').join('/')).sort();

const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(root, f)));
const version = hash.digest('hex').slice(0, 10);

const swPath = join(root, 'sw.js');
let sw = readFileSync(swPath, 'utf8');
sw = sw.replace(/const VERSION = .*;/, `const VERSION = '${version}';`)
       .replace(/const ASSETS = \[[\s\S]*?\];/, `const ASSETS = [\n  './',\n${files.map((f) => `  './${f}',`).join('\n')}\n];`);
writeFileSync(swPath, sw);
console.log(`sw.js : version ${version}, ${files.length + 1} fichiers`);
