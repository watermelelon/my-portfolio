import assert from 'node:assert/strict';
import { readFile, writeFile, copyFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

const output = resolve('public/images/store-baked');
const sources = resolve('public/images/store-layers');
const files = JSON.parse(await readFile(resolve(output,'manifest.json'),'utf8'));
const variants = [];
const order = ['neighbors','pavement','facade-shell','windows','props','glow-red','glow-blue','glow-amber','roles','cat-body','cat-eyes','neon'];
for (const [name,viewport] of [['desktop',[1440,900]],['mobile',[390,844]]]) {
  const geometry = JSON.parse(await readFile(resolve('artifacts/store-plates',`${name}-geometry.json`),'utf8'));
  const canvas = files[`${name}-base.webp`].size;
  const layers = order.map(layer=>({name:layer,file:`${name}-${layer}.webp`,size:files[`${name}-${layer}.webp`]?.size}));
  for (const layer of layers) { assert.deepEqual(layer.size,canvas); await stat(resolve(output,layer.file)); }
  const frame = geometry.doorFrame;
  const border = (frame.width-geometry.doorPanel.width)/2;
  const frameFile = `${name}-door-frame.svg`;
  await writeFile(resolve(sources,frameFile),`<svg xmlns="http://www.w3.org/2000/svg" width="${frame.width}" height="${frame.height}" viewBox="0 0 ${frame.width} ${frame.height}"><rect x="${border/2}" y="${border/2}" width="${frame.width-border}" height="${frame.height-border}" fill="none" stroke="#e7c489" stroke-width="${border}"/></svg>`);
  variants.push({name,viewport,canvas,world:geometry.world,worldOrigin:[geometry.world.width,0],
    worldLayout:{left:'50%',bottomPx:name==='desktop'?50:72,width:name==='desktop'?'min(96vw, calc((100svh - 160px) * 1.65), 1400px)':'min(98vw, calc((100svh - 135px) * .82))',aspectRatio:name==='desktop'?1.65:.82,transform:'translateX(-50%)'},
    sky:{file:`${name}-sky.webp`,registration:'viewport cover; includes far skyline and cables'},
    layers, combinedRuntime:{file:`${name}-base.webp`,note:'Use this OR the separate architecture/props layers, then add the three glows and live elements.'},
    sign:geometry.sign,shop:geometry.shop,roles:geometry.roles,
    cat:{combined:`${name}-cat.webp`,body:`${name}-cat-body.webp`,eyes:`${name}-cat-eyes.webp`,rect:geometry.cat,eyesRect:geometry.catEyes,eyesPivot:[geometry.catEyes.x+geometry.catEyes.width/2,geometry.catEyes.y+geometry.catEyes.height/2]},
    door:{opening:geometry.door,frame:{file:`../store-layers/${frameFile}`,rect:frame},
      panel:{file:'../store-layers/door-panel.svg',rect:geometry.doorPanel,hinge:[geometry.doorPanel.x,geometry.doorPanel.y],transformOrigin:'0% 50%'},
      interior:{file:'interior-3x.png',rect:geometry.doorInterior,fit:'cover'}},
    windows:[geometry.leftWindow,geometry.rightWindow]});
}
const room = await readFile(resolve(output,'interior-3x.png'));
assert.equal(room.readUInt32BE(16),1800); assert.equal(room.readUInt32BE(20),2700);
const manifest = {version:3,status:'layout locked',name:'Emilio Santamaria — After Hours',
  layoutSource:'../store-layers/framing.css',variants,interior:{master:'interior-3x.png',size:[1800,2700],runtime:'interior.webp',mobile:'interior-mobile.webp',firstFrameComponent:'StoreRoomFrame'},
  neon:{source:'../store-layers/after-hours-sign.svg',base:'sign-base.webp',flickeringLetter:'sign-letter.webp',recordGrooves:'sign-record.webp'},
  cars:{wagon:{body:'foreground-wagon.webp',glassMask:'../store-layers/wagon-glass.svg'},sedan:{body:'foreground-sedan.webp',glassMask:'../store-layers/sedan-glass.svg'},reflectionPeakOpacity:.56,cycleMs:36000,offsetMs:18000},
  transition:{grayboxPreview:'/?store-preview=graybox',durationMs:1100,returningMs:400,openingFraction:.2,streetScale:1,peakLightOpacity:.8,skip:'Escape or Skip transition',motion:'Pause motion and prefers-reduced-motion bypass animation'},
  accessibility:{heading:'Emilio Santamaria',doorLabel:'Enter Emilio Santamaria’s record store and explore projects',decorativeImages:'Empty alt; retain the real heading, role text, guidance and accessible door link.'}};
await copyFile('src/components/StoreFraming.css',resolve(sources,'framing.css'));
await writeFile(resolve(output,'layer-manifest.json'),JSON.stringify(manifest,null,2));
await writeFile(resolve('public/design','record-store-layout-lock.json'),JSON.stringify({status:manifest.status,framing:'../images/store-layers/framing.css',viewports:variants.map(v=>({name:v.name,viewport:v.viewport,world:v.world,shop:v.shop,opening:v.door.opening})),transition:manifest.transition},null,2));
console.log('Exported locked scene manifest: 12 registered layers per viewport, separate door frame/leaf, 3x PNG interior, cat body/eyes and car masks.');
