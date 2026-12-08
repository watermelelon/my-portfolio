import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { writeFile, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Export the actual React artwork so downloaded layers cannot drift from the sign.
const root = new URL('../', import.meta.url);
const temporary = new URL(`.after-hours-export-${process.pid}.mjs`, import.meta.url);
let created = false;
try {
  const result = await build({
    entryPoints: [fileURLToPath(new URL('src/components/AfterHoursSignVector.tsx', root))],
    tsconfig: fileURLToPath(new URL('tsconfig.app.json', root)),
    bundle: true, write: false, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic',
  });
  await writeFile(temporary, result.outputFiles[0].contents, { flag: 'wx' });
  created = true;
  const { default: Sign } = await import(temporary.href);
  const markup = renderToStaticMarkup(createElement(Sign))
    .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1320" height="435" ');
  await writeFile(new URL('public/images/store-layers/after-hours-sign.svg', root), markup);
  console.log('Exported current sign artwork, with vinyl O and layered bloom.');
} finally {
  if (created) await unlink(temporary);
}
