import { spawn } from 'node:child_process';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Isolated local headless Chrome for repeatable production profiling/export. */
export async function openStoreChrome() {
  const directory = await mkdtemp(join(tmpdir(), 'store-chrome-'));
  const child = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${join(directory, 'profile')}`,
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--mute-audio', 'about:blank',
  ], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  const endpoint = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Chrome launch timed out')), 20000);
    child.once('error', reject);
    child.stderr.on('data', (bytes) => { const match = bytes.toString().match(/DevTools listening on (ws:\/\/\S+)/); if (match) { clearTimeout(timer); resolve(match[1]); } });
  });
  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let sequence = 0;
  const pending = new Map();
  const listeners = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method) { const callbacks = listeners.get(message.method) ?? []; listeners.delete(message.method); callbacks.forEach((callback) => callback(message.params)); }
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id); clearTimeout(request.timer);
    message.error ? request.reject(new Error(JSON.stringify(message.error))) : request.resolve(message.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`Chrome command timed out: ${method}`)); }, 30000);
    pending.set(id, { resolve, reject, timer }); socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
  const once = (event) => new Promise((resolve) => listeners.set(event, [...(listeners.get(event) ?? []), resolve]));
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params = {}) => send(method, params, sessionId);
  const evaluate = async (expression) => {
    const response = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (response.exceptionDetails) throw new Error(JSON.stringify(response.exceptionDetails));
    return response.result.value;
  };
  const waitFor = (condition) => evaluate(`new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{clearInterval(timer);reject(new Error('Condition timed out'))},10000);const timer=setInterval(()=>{if(${condition}){clearInterval(timer);clearTimeout(timeout);resolve(true)}},50)})`);
  await page('Page.enable'); await page('Runtime.enable');
  return { send, page, once, evaluate, waitFor, close: async () => { try { await send('Browser.close'); } catch {} socket.close(); child.kill(); } };
}
