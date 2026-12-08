import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { openStoreChrome } from './store-chrome.mjs';

const server = await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'});
let chrome;
try {
  chrome = await openStoreChrome();
  const {page,evaluate,waitFor} = chrome;
  await page('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await page('Page.navigate',{url:`http://127.0.0.1:${server.httpServer.address().port}/`});
  await waitFor("document.querySelector('.street-car__glass')");
  await evaluate('Promise.all([...document.querySelectorAll(".record-store img")].map(i=>i.decode().catch(()=>{}))).then(()=>document.fonts.ready).then(()=>new Promise(r=>setTimeout(r,1400)))');
  await evaluate(`(()=>{document.querySelector('.record-store').dataset.quality='full';document.querySelector('.street-car--sedan').style.visibility='hidden';const car=document.querySelector('.street-car--wagon');for(const animation of [car.getAnimations()[0],car.querySelector('.street-car__glass').getAnimations({subtree:true})[0]]){animation.currentTime=3400;animation.play()}})()`);
  const samples = [];
  for (const phase of ['early','late']) {
    await evaluate('new Promise(r=>setTimeout(r,850))');
    samples.push(await evaluate(`(()=>{const car=document.querySelector('.street-car--wagon'),glass=car.querySelector('.street-car__glass'),style=getComputedStyle(glass,'::before');return {phase:'${phase}',carX:car.getBoundingClientRect().x,reflectionX:new DOMMatrixReadOnly(style.transform).m41,opacity:+style.opacity,carState:car.getAnimations()[0].playState,reflectionState:glass.getAnimations({subtree:true})[0].playState}})()`));
    const {data} = await page('Page.captureScreenshot',{format:'png'});
    await writeFile(`artifacts/store-review/car-live-${phase}.png`,Buffer.from(data,'base64'));
  }
  assert.ok(samples[1].carX-samples[0].carX>250);
  assert.ok(samples[1].reflectionX-samples[0].reflectionX>100);
  assert.ok(samples.every(s=>s.opacity<=.5601&&s.carState==='running'&&s.reflectionState==='running'));
  await writeFile('artifacts/store-review/car-live-checks.json',JSON.stringify(samples,null,2));
  console.log(JSON.stringify(samples,null,2));
} finally {await chrome?.close();await server.httpServer.close();}
