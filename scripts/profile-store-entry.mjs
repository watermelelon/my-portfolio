import { preview } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { openStoreChrome } from './store-chrome.mjs';

const label = process.argv[2] ?? 'baseline';
if (!/^[a-z0-9-]+$/.test(label)) throw new Error('Use a simple report label.');
const directory = resolve('artifacts/store-performance', label);
await mkdir(directory, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let chrome;
try {
  chrome = await openStoreChrome();
  const { page, send, evaluate, waitFor, once } = chrome;
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await page('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page('Page.navigate', { url: `http://127.0.0.1:${server.httpServer.address().port}/` });
  await waitFor("document.querySelector('.shop-door') && document.querySelector('.shop-door').getBoundingClientRect().width > 0");
  await evaluate('Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,7000))]).then(()=>new Promise(resolve=>setTimeout(resolve,1500)))');
  const before = await page('Page.captureScreenshot', { format: 'png' });
  await writeFile(resolve(directory, 'before.png'), Buffer.from(before.data, 'base64'));
  const door = await evaluate("(()=>{const r=document.querySelector('.shop-door').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height*.6}})()");
  await send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.frame,v8,cc,toplevel', transferMode: 'ReturnAsStream' });
  await evaluate(`window.__storeProfile={frames:[],active:true,click:performance.now()};(function tick(t){if(!window.__storeProfile.active)return;window.__storeProfile.frames.push(t);requestAnimationFrame(tick)})(performance.now());performance.mark('store-entry-click')`);
  await page('Input.dispatchMouseEvent', { type: 'mouseMoved', ...door });
  await page('Input.dispatchMouseEvent', { type: 'mousePressed', ...door, button: 'left', clickCount: 1 });
  await page('Input.dispatchMouseEvent', { type: 'mouseReleased', ...door, button: 'left', clickCount: 1 });
  await evaluate('new Promise(resolve=>setTimeout(resolve,2400))');
  const frames = await evaluate(`(()=>{window.__storeProfile.active=false;const p=window.__storeProfile;return {times:p.frames,click:p.click,landed:document.activeElement?.id==='featured-work',userAgent:navigator.userAgent}})()`);
  const complete = once('Tracing.tracingComplete');
  await send('Tracing.end');
  const { stream } = await complete;
  let json = '';
  for (;;) { const chunk = await send('IO.read', { handle: stream }); json += chunk.base64Encoded ? Buffer.from(chunk.data, 'base64').toString() : chunk.data; if (chunk.eof) break; }
  await send('IO.close', { handle: stream });
  await writeFile(resolve(directory, 'trace.json'), json);
  const trace = JSON.parse(json);
  const categories = { scripting: ['FunctionCall', 'EvaluateScript', 'V8.Execute'], layout: ['Layout', 'UpdateLayoutTree'], paint: ['Paint', 'PrePaint'], raster: ['RasterTask'] };
  const eventStats = Object.fromEntries(Object.entries(categories).map(([category, names]) => {
    const matches = trace.traceEvents.filter((e) => e.ph === 'X' && names.includes(e.name));
    return [category, { count: matches.length, eventDurationMs: +(matches.reduce((sum, e) => sum + (e.dur ?? 0), 0) / 1000).toFixed(2), longestMs: +(Math.max(0, ...matches.map(e => e.dur ?? 0)) / 1000).toFixed(2) }];
  }));
  const gaps = frames.times.slice(1).map((t,i)=>t-frames.times[i]).sort((a,b)=>a-b);
  const report = { label, viewport: [1440,900], cpuThrottle: 4, durationMs: 2400, landed: frames.landed, userAgent: frames.userAgent,
    frames: gaps.length, medianFrameMs: +gaps[Math.floor(gaps.length*.5)]?.toFixed(2), p95FrameMs: +gaps[Math.floor(gaps.length*.95)]?.toFixed(2), maxFrameMs: +Math.max(...gaps).toFixed(2), framesOver50Ms: gaps.filter(g=>g>50).length,
    eventStats, caveat: 'Trace event durations can overlap across threads and nested calls. They are not exclusive main-thread totals. Headless desktop with 4x CPU throttling is not an Android hardware measurement.' };
  await writeFile(resolve(directory, 'summary.json'), JSON.stringify(report,null,2));
  const after = await page('Page.captureScreenshot', { format: 'png' });
  await writeFile(resolve(directory, 'after.png'), Buffer.from(after.data, 'base64'));
  console.log(JSON.stringify(report,null,2));
} finally { await chrome?.close(); await server.httpServer.close(); }
