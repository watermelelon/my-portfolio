import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { preview } from 'vite';
import { openStoreChrome } from './store-chrome.mjs';

const directory = resolve('artifacts/store-review');
await mkdir(directory, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let chrome;
const results = [];
try {
  chrome = await openStoreChrome();
  const { page, evaluate, waitFor } = chrome;
  for (const [name,width,height] of [['desktop',1440,900],['laptop',1280,800],['mobile',390,844],['narrow-mobile',320,740]]) {
    await page('Emulation.setDeviceMetricsOverride', { width,height,deviceScaleFactor:1,mobile:width<=640 });
    await page('Page.navigate', { url: `http://127.0.0.1:${server.httpServer.address().port}` });
    await waitFor("document.querySelector('.shop-role-signs')");
    await evaluate('Promise.all([...document.querySelectorAll(".record-store img")].map(i=>i.decode().catch(()=>{}))).then(()=>document.fonts.ready)');
    const result = await evaluate(`(()=>{const roles=[...document.querySelectorAll('.shop-role-signs span')],hintNode=document.querySelector('.store-hint'),hint=hintNode.getBoundingClientRect(),door=document.querySelector('.shop-door').getBoundingClientRect();return {title:document.title,heading:document.querySelector('#store-name').getAttribute('aria-label'),doorLabel:document.querySelector('.shop-door').getAttribute('aria-label'),decorativeAlts:[...document.querySelectorAll('.record-store img')].every(i=>i.alt===''),overlayLabels:document.querySelectorAll('.shop-door__invitation').length,glassFraction:document.querySelector('.shop-door__glass').getBoundingClientRect().width/innerWidth,hintSize:parseFloat(getComputedStyle(hintNode).fontSize),overflow:document.documentElement.scrollWidth>innerWidth,hintDistanceBelowDoor:hint.top-door.bottom,primaryAction:getComputedStyle(document.querySelector('.store-control-primary')).backgroundColor,roles:roles.map(n=>({text:n.textContent,font:getComputedStyle(n).fontFamily,color:getComputedStyle(n).color,size:getComputedStyle(n).fontSize,height:n.offsetHeight,nowrap:getComputedStyle(n).whiteSpace==='nowrap',clipped:n.scrollWidth>n.clientWidth+1,bottom:n.getBoundingClientRect().bottom})),doorTop:door.top}})()`);
    assert.equal(result.overflow,false);
    assert.ok(result.roles.every(role=>!role.clipped&&role.nowrap&&role.bottom<result.doorTop));
    assert.ok(Math.max(...result.roles.map(role=>role.height))-Math.min(...result.roles.map(role=>role.height))<=1);
    assert.ok(result.hintDistanceBelowDoor>=0&&result.hintDistanceBelowDoor<55);
    assert.equal(result.overlayLabels,0); assert.equal(result.decorativeAlts,true);
    assert.match(result.title,/Emilio Santamaria.*Creative Technologist/); assert.equal(result.heading,'Emilio Santamaria'); assert.match(result.doorLabel,/Enter Emilio/);
    assert.ok(result.hintSize>=16); assert.ok(result.glassFraction>=(width>640?.1:.18));
    results.push({ viewport:name,...result });
    await evaluate('new Promise(r=>setTimeout(r,500))');
    const { data } = await page('Page.captureScreenshot', { format:'png' });
    await writeFile(resolve(directory,`${name}.png`),Buffer.from(data,'base64'));
  }
  await writeFile(resolve(directory,'signage-checks.json'),JSON.stringify(results,null,2));
  console.log(JSON.stringify(results,null,2));
} finally { await chrome?.close(); await server.httpServer.close(); }
