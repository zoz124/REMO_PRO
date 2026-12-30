// Build the trial site (../trial-build) and the production site (../freebuff-sites-build).
// Both get a copy of index.html with studio.css + studio.js injected and the API worker.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

function build(outDir) {
  const assetsOut = path.join(outDir, 'assets');
  fs.rmSync(assetsOut, { recursive: true, force: true });
  fs.mkdirSync(assetsOut, { recursive: true });

  for (const it of ['README.md', 'music.mp3', 'photos', 'videos']) {
    const from = path.join(root, it);
    if (fs.existsSync(from)) fs.cpSync(from, path.join(assetsOut, it), { recursive: true });
  }

  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  if (!html.includes('</head>') || !html.includes('</body>')) throw new Error('index.html anchors not found');
  html = html.replace('</head>', '  <link rel="stylesheet" href="studio.css">\n</head>');
  html = html.replace('</body>', '  <script src="studio.js" defer></script>\n</body>');
  fs.writeFileSync(path.join(assetsOut, 'index.html'), html);

  for (const f of ['studio.css', 'studio.js']) fs.copyFileSync(path.join(here, f), path.join(assetsOut, f));
  fs.copyFileSync(path.join(here, 'worker.js'), path.join(outDir, 'worker.js'));

  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({
    entrypoint: 'worker.js',
    compatibilityDate: '2026-10-01',
    compatibilityFlags: [],
    modules: [{ name: 'worker.js', type: 'esm', path: 'worker.js' }],
    assetsDirectory: 'assets',
    spa: false
  }, null, 2));

  console.log('built:', outDir);
}

build(path.join(root, 'trial-build'));
build(path.join(root, 'freebuff-sites-build'));
