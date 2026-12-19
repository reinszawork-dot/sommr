// Serve only the production map module and worker. The postinstall hook runs on npm ci.
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'node_modules/maplibre-gl/package.json'), 'utf8'));
const out = join(root, 'public/vendor');
mkdirSync(out, { recursive: true });
const source = join(root, 'node_modules/maplibre-gl');
for (const file of ['maplibre-gl', 'maplibre-gl-worker']) {
  copyFileSync(join(source, 'dist', file + '.mjs'), join(out, file + '-' + pkg.version + '.mjs'));
}
copyFileSync(join(source, 'LICENSE.txt'), join(out, 'maplibre-LICENSE.txt'));
console.log('MapLibre', pkg.version, 'copied to public/vendor');
