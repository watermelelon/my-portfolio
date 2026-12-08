import { mkdir, copyFile, readdir, writeFile, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const stage = resolve('artifacts/final-layer-package');
for (const folder of ['store-baked','store-layers']) await mkdir(resolve(stage,folder),{recursive:true});
for (const file of await readdir('public/images/store-baked')) {
  await copyFile(resolve('public/images/store-baked',file),resolve(stage,'store-baked',file));
}
const sources = ['door-panel.svg','desktop-door-frame.svg','mobile-door-frame.svg','after-hours-sign.svg','after-hours-sign-proof.png',
  'interior.svg','interior-3x.svg','foreground-wagon.svg','foreground-sedan.svg','wagon-glass.svg','sedan-glass.svg','street-tree.svg','framing.css'];
for (const file of sources) await copyFile(resolve('public/images/store-layers',file),resolve(stage,'store-layers',file));
await writeFile(resolve(stage,'README.md'),'# Final locked record-store layers\n\nStart with `store-baked/BUILD-LAYERS.md` and `store-baked/layer-manifest.json`.\n\nThis package contains the current registered desktop/portrait artwork, separate door frame and leaf, 1800 × 2700 PNG room master, cat body/eyes, neon and car masks. Source SVGs are retained for editing; the PNG/WebP assets carry the finished color grade. Earlier title alternatives and the old standalone portrait sketch are excluded.\n\nThe project’s rectangle prototype is available at `/?store-preview=graybox`; the normal page uses the same transition engine with the art.\n');
execFileSync('powershell.exe',['-NoProfile','-Command',"Compress-Archive -LiteralPath 'artifacts/final-layer-package/store-baked','artifacts/final-layer-package/store-layers','artifacts/final-layer-package/README.md' -DestinationPath 'public/images/record-store-layers.zip' -Force"],{stdio:'inherit',windowsHide:true});
try {await stat('dist/images');await copyFile('public/images/record-store-layers.zip','dist/images/record-store-layers.zip');} catch { /* A production build can copy it later. */ }
console.log('Packaged final registered layers and required source art; excluded superseded title/portrait studies.');
