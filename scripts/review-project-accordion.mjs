import { preview } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { openStoreChrome } from './store-chrome.mjs';

const directory = 'artifacts/project-accordion';
await mkdir(directory, { recursive: true });
const server = await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'});
let chrome;
try {
  chrome = await openStoreChrome();
  const {page,evaluate,waitFor} = chrome;
  const shot = async name => {
    const {data}=await page('Page.captureScreenshot',{format:'png'});
    await writeFile(`${directory}/${name}.png`,Buffer.from(data,'base64'));
  };
  for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844]]) {
    await page('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<640});
    await page('Page.navigate',{url:`http://127.0.0.1:${server.httpServer.address().port}/`});
    await waitFor("document.querySelectorAll('.project-row').length===5");
    await evaluate("document.fonts.ready.then(()=>document.getElementById('featured-work').scrollIntoView({behavior:'instant'}))");
    assert.equal(await evaluate("document.querySelectorAll('.project-row__panel[aria-hidden=false]').length"),0);
    assert.equal(await evaluate("(()=>{const s=document.querySelector('.project-showcase');return s.scrollWidth>s.clientWidth+1})()"),false);
    await shot(`${name}-collapsed`);
    await evaluate("document.getElementById('project-toggle-01').click()");
    await waitFor("document.getElementById('project-toggle-01').getAttribute('aria-expanded')==='true'");
    await evaluate("document.querySelector('#project-panel-01 img').decode()");
    const opening = await evaluate(`new Promise(resolve=>{const panel=document.getElementById('project-panel-01'), samples=[];const started=performance.now();function sample(){samples.push(panel.getBoundingClientRect().height);if(performance.now()-started<500)requestAnimationFrame(sample);else resolve(samples)}sample()})`);
    assert.ok(opening.some(h=>h>1&&h<Math.max(...opening)-2),'Opening has intermediate heights');
    await shot(`${name}-expanded`);
    await evaluate("document.getElementById('project-toggle-05').click()");
    assert.equal(await evaluate("document.querySelectorAll('.project-row__panel[aria-hidden=false]').length"),1);
    assert.equal(await evaluate("document.getElementById('project-panel-01').inert"),true);
    assert.equal(await evaluate("document.querySelectorAll('.project-row__placeholder').length"),0);
    await evaluate("Promise.all(document.getElementById('project-panel-05').getAnimations().map(a=>a.finished.catch(()=>{})))");
    await evaluate("document.getElementById('project-toggle-05').focus()");
    await page('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r'});
    await page('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    await waitFor("document.getElementById('project-panel-05').inert");
    const closing = await evaluate(`new Promise(resolve=>{const panel=document.getElementById('project-panel-05'), samples=[];const started=performance.now();function sample(){samples.push(panel.getBoundingClientRect().height);if(performance.now()-started<500)requestAnimationFrame(sample);else resolve(samples)}sample()})`);
    assert.ok(closing.at(-1)<1,'Closed panels occupy no height');
    assert.equal(await evaluate("(()=>{const s=document.querySelector('.project-showcase');return s.scrollWidth>s.clientWidth+1})()"),false);
    console.log(`${name}: five rows, one-at-a-time expansion, keyboard toggle, placeholders and no overflow passed`);
  }
} finally { await chrome?.close();await server.httpServer.close(); }
