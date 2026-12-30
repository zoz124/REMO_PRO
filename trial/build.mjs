// Build the trial site into ../trial-build (gitignored).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const out = path.join(root, 'trial-build');
const assetsOut = path.join(out, 'assets');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(assetsOut, { recursive: true });

const prodAssets = path.join(root, 'freebuff-sites-build', 'assets');
const src = fs.existsSync(path.join(prodAssets, 'index.html')) ? prodAssets : root;
for (const it of ['music.mp3', 'photos', 'videos', 'README.md']) {
  const from = path.join(src, it);
  if (fs.existsSync(from)) fs.cpSync(from, path.join(assetsOut, it), { recursive: true });
}

let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (!html.includes('</head>') || !html.includes('</body>')) throw new Error('index.html anchors not found');
html = html.replace('</head>', '  <link rel="stylesheet" href="studio.css">\n</head>');
html = html.replace('</body>', '  <script src="studio.js" defer></script>\n</body>');
fs.writeFileSync(path.join(assetsOut, 'index.html'), html);

for (const f of ['studio.css', 'studio.js']) fs.copyFileSync(path.join(here, f), path.join(assetsOut, f));
fs.copyFileSync(path.join(here, 'worker.js'), path.join(out, 'worker.js'));

fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify({
  entrypoint: 'worker.js',
  compatibilityDate: '2026-10-01',
  compatibilityFlags: [],
  modules: [{ name: 'worker.js', type: 'esm', path: 'worker.js' }],
  assetsDirectory: 'assets',
  spa: false
}, null, 2));

console.log('trial-build ready:', out);
