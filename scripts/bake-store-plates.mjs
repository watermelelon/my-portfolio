import { preview } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { openStoreChrome } from './store-chrome.mjs';

const output = resolve('artifacts/store-plates');
const signOnly = process.argv.includes('--sign-only');
const facadeOnly = process.argv.includes('--facade-only');
const carsOnly = process.argv.includes('--cars-only');
await mkdir(output, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
let chrome;
try {
  chrome = await openStoreChrome();
  const { page, evaluate, waitFor } = chrome;
  await page('Page.navigate', { url: origin });
  await waitFor("document.querySelector('.shop-door')");
  await evaluate('Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,6000))])');
  let snapshot;
  try { snapshot = await readFile('artifacts/store-plates/source.html', 'utf8'); }
  catch {
    snapshot = await evaluate(`(()=>{let css='';for(const sheet of document.styleSheets){try{css+=[...sheet.cssRules].map(r=>r.cssText).join('\\n')}catch{}}return '<html><head><base href="${origin}/"><style>'+css+'</style></head><body><section class="record-store">'+document.querySelector('.store-stage').outerHTML+'</section></body></html>'})()`);
    await writeFile(resolve(output, 'source.html'), snapshot);
  }
  const facadeCss = await readFile('artifacts/store-plates/facade.css', 'utf8');
  const framingCss = await readFile('src/components/StoreFraming.css', 'utf8');
  const runtimeCss = await readFile('src/components/RecordStoreHero.css','utf8');
  const roleCss = [...runtimeCss.matchAll(/^\.shop-role-signs[^\n{]*\{[^}]*\}/gm)].map(match=>match[0]).join('\n')
    + '.shop-role-signs span{transform:none}@media(max-width:640px){.shop-role-signs{top:2.2cqw;grid-template-columns:1fr;gap:.6cqw}.shop-role-signs span{min-height:5cqw;padding:.35cqw .7cqw;font-size:clamp(10px,3.2cqw,13px)}.shop-role-signs span::before{top:-.6cqw;height:.6cqw}}';
  const catCss = [...runtimeCss.matchAll(/^\.shop-cat[^\n{]*\{[^}]*\}/gm)].map(match=>match[0]).join('\n')
    + '.shop-cat,.shop-cat > span{filter:none!important}@media(max-width:640px){.shop-cat{width:3.7cqw;height:3.7cqw;top:-4.7cqw;right:-.5cqw}}';
  const currentSign = await readFile('public/images/store-layers/after-hours-sign.svg','utf8');
  snapshot = snapshot.replace('</style>', `${facadeCss}\n${roleCss}\n${framingCss}\n${catCss}</style>`)
    .replace('Fresh work.<br>Old soul.', '<span>Fresh work.</span><span class="shop-sandwich-board__new">Recently<br>added!</span>');
  const install = async (html) => {
    const { frameTree } = await page('Page.getFrameTree');
    await page('Page.setDocumentContent', { frameId: frameTree.frame.id, html });
  };
  const screenshot = async (file, clip) => {
    const { data } = await page('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, ...(clip ? { clip } : {}) });
    await writeFile(resolve(output, file), Buffer.from(data, 'base64'));
  };
  for (const [name, width, height] of (signOnly || carsOnly ? [] : [['desktop',1440,900],['mobile',390,844]])) {
    await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await install(snapshot.replace(/<base href="[^"]+"/, `<base href="${origin}/"`));
    await waitFor("document.querySelector('.store-street')");
    await evaluate(`document.querySelectorAll('.street-tree').forEach(tree=>{tree.innerHTML='<img src="/images/store-layers/street-tree.svg" alt="" />'})`);
    await evaluate(`(()=>{document.querySelector('.shop-sign h1').innerHTML=${JSON.stringify(currentSign)};document.querySelector('.shop-cat').innerHTML='<div class="shop-cat__gaze"><i class="shop-cat__eye"></i><i class="shop-cat__eye"></i></div><span></span>';document.querySelector('.street-neighbor--right').insertAdjacentHTML('beforeend','<div class="neighbor-neon">LATE</div>');document.querySelector('.street-neighbor--right .street-neighbor__shutter').innerHTML='<div class="neighbor-lit-window"></div><div class="neighbor-side-door"><span>17</span></div>';document.querySelector('.street-neighbor--left').insertAdjacentHTML('beforeend','<div class="neighbor-poster">TONIGHT<strong>LIVE</strong><small>ALL NIGHT</small></div>')})()`);
    await evaluate(`Promise.all([...document.images].map(image=>{image.loading='eager';return image.decode().catch(()=>{})})).then(()=>document.fonts.ready)`);
    const base = `*{animation:none!important;transition:none!important} .record-store{--entry-progress:0!important} .staggered-menu-wrapper,.store-topbar,.store-bottom-bar,.store-controls,.store-live-portal,.store-foreground{display:none!important}.store-stage::after{display:none!important} body{overflow:hidden!important}`;
    await evaluate(`{const s=document.createElement('style');s.id='bake-base';s.textContent=${JSON.stringify(base)};document.head.append(s)}`);
    await evaluate(`{const s=document.createElement('style');s.id='bake-isolate';s.textContent='.store-camera{visibility:hidden!important}';document.head.append(s)}`);
    if (!facadeOnly) await screenshot(`${name}-sky.png`, { x:0,y:0,width,height,scale:1 });
    const size = await evaluate(`(()=>{const w=document.querySelector('.store-street');return {width:Math.round(w.getBoundingClientRect().width),height:Math.round(w.getBoundingClientRect().height)}})()`);
    await page('Emulation.setDefaultBackgroundColorOverride', { color: { r:0,g:0,b:0,a:0 } });
    const local = `html,body,.record-store,.store-stage{background:transparent!important} .record-store{height:${size.height}px!important} .store-stage{position:relative!important;width:${size.width*3}px!important;height:${size.height}px!important;overflow:visible!important} .store-camera{visibility:visible!important;transform:none!important;opacity:1!important}.store-street{position:absolute!important;left:${size.width}px!important;top:0!important;bottom:auto!important;width:${size.width}px!important;height:${size.height}px!important;transform:none!important} .record-store__sky,.store-dusk{display:none!important}.store-pavement{width:300cqw!important}`;
    await evaluate(`document.querySelector('#bake-base').textContent+=${JSON.stringify(local)}`);
    await evaluate("document.querySelector('#bake-isolate').textContent=''");
    const geometry = await evaluate(`(()=>{const world=document.querySelector('.store-street').getBoundingClientRect();const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x-world.x+world.width,y:r.y-world.y,width:r.width,height:r.height}};return {world:{width:world.width,height:world.height},shop:rect('.vinyl-shop'),door:rect('.shop-door__glass'),doorFrame:rect('.shop-door'),doorPanel:rect('.shop-door__leaf'),doorInterior:rect('.shop-door__interior'),cat:rect('.shop-cat'),catEyes:rect('.shop-cat__gaze'),roles:rect('.shop-role-signs'),sign:rect('.shop-sign'),leftWindow:rect('.shop-window--left'),rightWindow:rect('.shop-window--right'),leftLamp:rect('.street-lamp--left i'),leftLampRoot:rect('.street-lamp--left'),rightLamp:rect('.street-lamp--right i'),rightLampRoot:rect('.street-lamp--right'),blueSign:rect('.street-neon--blue')}})()`);
    await writeFile(resolve(output, `${name}-geometry.json`), JSON.stringify(geometry,null,2));
    const isolate = (selectors,extra='') => `*,*::before,*::after{visibility:hidden!important}${selectors}{visibility:visible!important}${extra}`;
    const hide = {
      neighbors: '.vinyl-shop,.store-pavement,.street-reflections,.street-tree,.street-lamp{visibility:hidden!important}',
      street: '.street-neighbor,.vinyl-shop,.street-reflections{visibility:hidden!important}.street-lamp span{display:none!important}.street-lamp::after{display:none!important}.street-lamp i{box-shadow:none!important}',
      facade: '.street-neighbor,.store-pavement,.street-reflections,.street-tree,.street-lamp{visibility:hidden!important}.shop-sign,.shop-role-signs,.shop-entry,.shop-cat,.shop-sign-spill,.shop-light-spill,.shop-window-spill{visibility:hidden!important}',
      'facade-shell': '.street-neighbor,.store-pavement,.street-reflections,.street-tree,.street-lamp{visibility:hidden!important}.shop-sign,.shop-role-signs,.shop-entry,.shop-cat,.shop-sign-spill,.shop-light-spill,.shop-window-spill,.shop-window,.store-crate,.shop-boxes,.shop-sandwich-board{visibility:hidden!important}',
      windows: isolate('.shop-window,.shop-window *,.shop-window::before,.shop-window::after,.shop-window *::before,.shop-window *::after'),
      props: isolate('.store-crate--sidewalk,.store-crate--sidewalk *,.store-crate--sidewalk::before,.store-crate--sidewalk::after,.store-crate--sidewalk *::before,.store-crate--sidewalk *::after,.shop-boxes,.shop-boxes *,.shop-boxes *::before,.shop-sandwich-board,.shop-sandwich-board *,.street-tree,.street-tree *,.street-lamp,.street-lamp i,.street-lamp::before'),
      pavement: isolate('.store-pavement,.store-pavement::before,.store-pavement::after'),
      neon: isolate('.shop-sign,.shop-sign *'),
      roles: isolate('.shop-role-signs,.shop-role-signs *,.shop-role-signs span::before'),
      cat: isolate('.shop-cat,.shop-cat *,.shop-cat::before,.shop-cat::after,.shop-cat__eye::after'),
      'cat-body': isolate('.shop-cat,.shop-cat > span,.shop-cat::before,.shop-cat::after'),
      'cat-eyes': isolate('.shop-cat__gaze,.shop-cat__gaze *,.shop-cat__eye::after'),
    };
    for (const [plate, styles] of Object.entries(hide)) {
      if (facadeOnly && plate !== 'facade') continue;
      await evaluate(`document.querySelector('#bake-isolate').textContent=${JSON.stringify(styles)}`);
      await screenshot(`${name}-${plate}.png`, { x:0,y:0,width:size.width*3,height:size.height,scale:1 });
    }
    console.log(`Captured ${name} static plates at ${size.width*3} × ${size.height}.`);
  }
  if (!facadeOnly && !carsOnly) {
  const sign = await readFile('public/images/store-layers/after-hours-sign.svg', 'utf8');
  await page('Emulation.setDefaultBackgroundColorOverride', { color: { r:0,g:0,b:0,a:0 } });
  await page('Emulation.setDeviceMetricsOverride', { width:1320,height:435,deviceScaleFactor:1,mobile:false });
  await install(`<html><body style="margin:0;background:transparent">${sign}</body></html>`);
  await screenshot('sign-proof.png', { x:0,y:0,width:1320,height:435,scale:1 });
  await evaluate("document.querySelectorAll('.after-hours-sign__flicker,.after-hours-vinyl__disc').forEach(e=>e.style.visibility='hidden')");
  await screenshot('sign-base.png', { x:0,y:0,width:1320,height:435,scale:1 });
  await evaluate("[...document.querySelector('svg').children].forEach(e=>{if(e.tagName.toLowerCase()!=='defs')e.style.visibility='hidden'});document.querySelector('.after-hours-sign__flicker').style.visibility='visible'");
  await screenshot('sign-letter.png', { x:0,y:0,width:1320,height:435,scale:1 });
  await evaluate("document.querySelector('.after-hours-sign__flicker').style.visibility='hidden';document.querySelector('.after-hours-vinyl__disc').style.visibility='visible'");
  await screenshot('sign-record.png', { x:794,y:101,width:100,height:100,scale:2 });
  if (signOnly) { console.log('Captured updated sign sprites and source proof.'); }
  else {
  const room = await readFile('public/images/store-layers/interior-3x.svg','utf8');
  await page('Emulation.setDeviceMetricsOverride', { width:1800,height:2700,deviceScaleFactor:1,mobile:false });
  await install(`<html><body style="margin:0;background:transparent">${room}</body></html>`);
  await screenshot('interior-3x.png', { x:0,y:0,width:1800,height:2700,scale:1 });
  console.log('Captured sign sprites and the 3× interior; convert with scripts/flatten-store-plates.py.');
  }
  }
  if (!facadeOnly && !signOnly) {
    await page('Emulation.setDefaultBackgroundColorOverride', { color: { r:0,g:0,b:0,a:0 } });
    await page('Emulation.setDeviceMetricsOverride', { width:1200,height:320,deviceScaleFactor:1,mobile:false });
    for (const vehicle of ['wagon','sedan']) {
      const artwork = await readFile(`public/images/store-layers/foreground-${vehicle}.svg`,'utf8');
      await install(`<html><body style="margin:0;background:transparent">${artwork}</body></html>`);
      await screenshot(`foreground-${vehicle}.png`, { x:0,y:0,width:1200,height:320,scale:1 });
    }
  }
} finally { await chrome?.close(); await server.httpServer.close(); }
