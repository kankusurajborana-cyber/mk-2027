import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const srcBase = join(root, 'node_modules', 'cesium', 'Build', 'Cesium');
const destBase = join(root, 'public', 'cesium');

const dirs = ['Workers', 'ThirdParty', 'Assets', 'Widgets'];

if (!existsSync(srcBase)) {
  console.warn('[copy-cesium] Cesium build folder not found, skipping.');
  process.exit(0);
}

mkdirSync(destBase, { recursive: true });
for (const dir of dirs) {
  const src = join(srcBase, dir);
  const dest = join(destBase, dir);
  if (existsSync(src)) {
    cpSync(src, dest, { recursive: true, force: true });
  }
}
console.log('[copy-cesium] Synced Cesium static assets to public/cesium/');
