import { preview } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { openStoreChrome } from './store-chrome.mjs';

const out = 'artifacts/playground-bento';
await mkdir(out, {recursive:true});
const server = await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'});
let chrome;
try {
  chrome = await openStoreChrome();
  const {page,evaluate,waitFor} = chrome;
  for(const [name,width,height] of [['desktop',1440,900],['laptop',1280,800],['tablet',820,1000],['mobile',390,844]]) {
    await page('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});
    await page('Page.navigate',{url:`http://127.0.0.1:${server.httpServer.address().port}/`});
    await waitFor("document.querySelectorAll('.playground-tile__link').length===6");
    await evaluate("document.fonts.ready.then(()=>{document.getElementById('playground').scrollIntoView({behavior:'instant'});return Promise.all([...document.querySelectorAll('.playground-tile img')].map(i=>{i.loading='eager';return i.decode()}))})");
    const info = await evaluate(`(()=>{const s=document.querySelector('.playground-bento');return {height:s.getBoundingClientRect().height,overflow:s.scrollWidth>s.clientWidth+1,images:[...s.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0),detailsHidden:[...s.querySelectorAll('.playground-tile__content')].every(n=>n.inert),links:[...s.querySelectorAll('a')].map(a=>({href:a.getAttribute('href'),w:a.getBoundingClientRect().width}))}})()`);
    if(width>1050)assert.ok(info.height<=height+30,'Desktop bento fits mostly within one viewport');
    assert.equal(info.overflow,false);assert.equal(info.images,true);assert.equal(info.detailsHidden,true);
    assert.equal(info.links.length,6);assert.ok(info.links.every(a=>a.w>0));
    const {data}=await page('Page.captureScreenshot',{format:'png'});
    await writeFile(`${out}/${name}.png`,Buffer.from(data,'base64'));
    const toggle="document.querySelector('.playground-tile__toggle')";
    if(width>1050) {
      const point=await evaluate(`(()=>{const r=${toggle}.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
      await page('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
    } else await evaluate(`${toggle}.click()`);
    await waitFor("document.querySelector('.playground-tile').dataset.expanded==='true'");
    assert.equal(await evaluate("document.querySelector('.playground-tile__content').inert"),false);
    await evaluate("Promise.all(document.querySelector('.playground-tile__content').getAnimations().map(a=>a.finished.catch(()=>{})))");
    const detail=await page('Page.captureScreenshot',{format:'png'});
    await writeFile(`${out}/${name}-details.png`,Buffer.from(detail.data,'base64'));
    if(width>1050) await page('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
    else await evaluate(`${toggle}.click()`);
    await waitFor("document.querySelector('.playground-tile').dataset.expanded==='false'");
    assert.equal(await evaluate("document.querySelector('.playground-tile__content').inert"),true);
    console.log(name,JSON.stringify(info), 'detail reveal and dismiss passed');
  }
} finally { await chrome?.close();await server.httpServer.close(); }
