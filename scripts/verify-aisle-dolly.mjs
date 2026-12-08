import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { preview } from 'vite';
import { openStoreChrome } from './store-chrome.mjs';

const out = resolve('artifacts/aisle-perspective-proof');
await mkdir(out,{recursive:true});
const server = await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'});
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const results=[];
let chrome;
try {
  chrome=await openStoreChrome();
  const {page,evaluate,waitFor}=chrome;
  const shot=async name=>{
    const {data}=await page('Page.captureScreenshot',{format:'png'});
    await writeFile(resolve(out,`${name}.png`),Buffer.from(data,'base64'));
  };
  const load=async path=>{
    await page('Page.navigate',{url:origin+(path||'/')});
    await waitFor("document.querySelector('.store-aisle') && document.querySelector('.store-door-panels').style.width");
    await evaluate('Promise.all([...document.querySelectorAll(".record-store img")].map(i=>i.decode().catch(()=>{}))).then(()=>document.fonts.ready)');
    await evaluate('scrollTo({top:0,behavior:"instant"})');
    await waitFor("document.querySelector('.record-store').dataset.entryProgress==='0.0000'");
  };
  const scroll=async p=>{
    await evaluate(`(()=>{const r=document.querySelector('.record-store');scrollTo({top:r.offsetTop+(r.offsetHeight-document.querySelector('.store-stage').clientHeight)*${p},behavior:'instant'})})()`);
    await waitFor(p===0||p===1 ? `document.querySelector('.record-store').dataset.entryProgress==='${p.toFixed(4)}'` : `Math.abs(+document.querySelector('.record-store').dataset.entryProgress-${p})<.0006`);
  };
  for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844],['narrow',320,740],['landscape',844,390]]) {
    await page('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<=640});
    await load();
    assert.equal(await evaluate("document.querySelectorAll('.store-aisle').length"),1,'Only one live aisle through the door and walk');
    assert.equal(await evaluate("document.querySelectorAll('.store-door-leaf').length"),2);
    assert.equal(await evaluate("document.querySelectorAll('.shop-door__invitation').length"),0);
    assert.equal(await evaluate("document.documentElement.scrollWidth>innerWidth"),false);
    assert.equal(await evaluate("[...document.querySelectorAll('.record-store img')].filter(i=>!i.complete||!i.naturalWidth).length"),0);
    await shot(`${name}-street`);
    const states=[];
    for(const [label,p] of [['open',.1],['threshold',.27],['aisle',.42],['walk',.66],['near-wall',.85],['arrival',1]]) {
      await scroll(p);
      const state=await evaluate(`(()=>{const r=document.querySelector('.record-store');return {progress:+r.dataset.entryProgress,walk:+r.dataset.aisleProgress,street:+document.querySelector('.store-camera').style.opacity,light:+document.querySelector('.store-entry-light').style.opacity,layerCount:document.querySelectorAll('[data-aisle-layer]').length,layers:[...document.querySelectorAll('[data-aisle-layer]')].map(n=>({name:n.dataset.aisleLayer,opacity:+n.style.opacity,transform:n.style.transform,origin:getComputedStyle(n).transformOrigin})),carsHidden:getComputedStyle(document.querySelector('.store-foreground')).visibility==='hidden'}})()`);
      assert.equal(state.layerCount,7); assert.equal(state.carsHidden,true);
      if(p===.42) { assert.ok(state.walk<.001); assert.equal(state.street,0); }
      if(p===1) {
        assert.equal(state.light,0);
        assert.equal(state.layers.find(n=>n.name==='back-wall').transform,'scale(1)');
        assert.ok(state.layers.filter(n=>n.name!=='back-wall').every(n=>n.opacity===0));
      }
      states.push({label,...state});
      if(name==='desktop'||name==='mobile') await shot(`${name}-${label}`);
    }
    // Exact handoff comparison: hide the pinned copy and expose the real section below.
    await evaluate("document.querySelector('.record-store').style.visibility='hidden'");
    await shot(`${name}-arrival-underlay`);
    await evaluate("document.querySelector('.record-store').style.visibility=''");
    await scroll(.66); await scroll(.42); await scroll(0);
    const startScale=await evaluate("parseFloat(document.querySelector('.store-live-portal__content [data-aisle-layer=back-wall]').style.transform.slice(6))");
    assert.ok(Math.abs(startScale-(width<=640?1/2.6:1/3))<.000001);
    assert.equal(await evaluate("document.querySelector('.record-store').dataset.performanceMode"),'false');
    results.push({viewport:name,states,reverse:true});
  }
  await page('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await load();
  await evaluate("sessionStorage.removeItem('emilio-store-visited')");
  await load();
  // Keyboard activates the same timeline. Record without screenshot overhead.
  await evaluate(`window.__walk={start:performance.now(),frames:[],on:true};document.querySelector('.shop-door').focus();(function tick(){if(!__walk.on)return;const r=document.querySelector('.record-store');__walk.frames.push({t:performance.now()-__walk.start,p:+r.dataset.entryProgress,w:+r.dataset.aisleProgress});requestAnimationFrame(tick)})()`);
  await page('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await page('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await waitFor("document.activeElement.id==='featured-work'");
  const click=await evaluate("(()=>{__walk.on=false;return {elapsed:performance.now()-__walk.start,frames:__walk.frames,scroll:scrollY,section:document.getElementById('featured-work').getBoundingClientRect().top}})()");
  assert.ok(click.elapsed>=1400 && click.elapsed<1900); assert.equal(click.section,0);
  assert.ok(click.frames.some(f=>f.p>.12&&f.p<.42));assert.ok(click.frames.some(f=>f.w>.1&&f.w<.9));
  await shot('click-arrival'); results.push({keyboardClick:click});
  await load();
  await evaluate("document.querySelector('.shop-door').click()");
  await page('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await waitFor("document.activeElement.id==='featured-work'");
    assert.equal(await evaluate("document.querySelector('[data-aisle-layer=back-wall]').style.transform"),'scale(1)');
  results.push({skip:true});
  for(const mode of ['pause','reduced']) {
    if(mode==='reduced') await page('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await load();
    if(mode==='pause') await evaluate("document.querySelector('.store-motion-control').click()");
    await evaluate(`window.__fade={start:performance.now(),frames:[],on:true};(function tick(){if(!__fade.on)return;__fade.frames.push({t:performance.now()-__fade.start,opacity:+document.querySelector('.store-live-portal').style.opacity,scale:document.querySelector('[data-aisle-layer=back-wall]').style.transform,camera:document.querySelector('.store-camera').style.transform});requestAnimationFrame(tick)})();document.querySelector('.shop-door').click()`);
    await waitFor("document.activeElement.id==='featured-work'");
    const fade=await evaluate("(()=>{__fade.on=false;return {elapsed:performance.now()-__fade.start,frames:__fade.frames}})()");
    assert.ok(fade.elapsed<600);
    assert.ok(fade.frames.some(f=>f.opacity>0&&f.opacity<1));
    assert.ok(fade.frames.filter(f=>f.opacity>0&&f.opacity<1).every(f=>f.scale==='scale(1)'&&f.camera==='scale(1)'));
    results.push({motionMode:mode,...fade});
    await shot(`${mode}-arrival`);
  }
  await page('Emulation.setEmulatedMedia',{features:[]});
  await writeFile(resolve(out,'checks.json'),JSON.stringify(results,null,2));
  console.log(JSON.stringify(results.map(({states,frames,...r})=>({...r,states:states?.length,frames:frames?.length,keyboardClick:r.keyboardClick?{elapsed:r.keyboardClick.elapsed,frames:r.keyboardClick.frames.length}:undefined})),null,2));
} finally { await chrome?.close();await server.httpServer.close(); }
