import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "vite";

const directory = await mkdtemp(join(tmpdir(), "portfolio-work-"));
const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${join(directory, "profile")}`,
  "--no-first-run", "--no-default-browser-check", "--disable-background-networking", "--mute-audio", "about:blank",
], { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
let socket;
try {
  const endpoint = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Preview browser did not start")), 20000);
    chrome.on("error", reject);
    chrome.stderr.on("data", (data) => {
      const match = data.toString().match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) { clearTimeout(timer); resolve(match[1]); }
    });
  });
  socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const requests = new Map();
  const errors = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails);
    const request = requests.get(message.id);
    if (!request) return;
    requests.delete(message.id);
    message.error ? request.reject(new Error(JSON.stringify(message.error))) : request.resolve(message.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const requestId = ++id;
    requests.set(requestId, { resolve, reject });
    socket.send(JSON.stringify({ id: requestId, method, params, sessionId }));
  });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const page = (method, params) => send(method, params, sessionId);
  const evaluate = async (expression) => {
    const result = await page("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const waitFor = (condition) => evaluate(`new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { clearInterval(timer); reject(new Error('State did not settle')); }, 8000);
    const timer = setInterval(() => { if (${condition}) { clearInterval(timer); clearTimeout(timeout); resolve(true); } }, 50);
  })`);
  const frame = () => evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))");
  const root = `http://127.0.0.1:${server.httpServer.address().port}`;
  await page("Page.enable");
  await page("Runtime.enable");
  await page("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await page("Page.navigate", { url: root });
  await waitFor("document.querySelectorAll('.work-project').length === 3");
  await evaluate("Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 8000))]).then(() => true)");
  await waitFor("getComputedStyle(document.querySelector('.portfolio-intro__actions')).opacity === '1'");
  await evaluate("document.querySelector('.portfolio-intro__work').click()");
  await waitFor("Math.abs(document.querySelector('#featured-work').getBoundingClientRect().top - 24) < 2");
  assert.equal(await evaluate("document.querySelector('#work-heading').textContent"), "Future Work");
  assert.equal(await evaluate("document.querySelector('.work-board__intro').textContent"), "These are some of the things I've done.");
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 320, height: 800 }]) {
    await page("Emulation.setDeviceMetricsOverride", { ...viewport, deviceScaleFactor: 1, mobile: false });
    await frame();
    for (let index = 0; index < 3; index++) {
      await evaluate(`document.querySelectorAll('.work-project')[${index}].scrollIntoView({ behavior: 'instant', block: 'center' })`);
      await waitFor(`document.querySelectorAll('.work-project img')[${index}].complete && document.querySelectorAll('.work-project img')[${index}].naturalWidth > 0`);
    }
    await evaluate("document.querySelector('#featured-work').scrollIntoView({ behavior: 'instant' })");
    await frame();
    const geometry = await evaluate(`(() => {
      const cards = [...document.querySelectorAll('.work-project')];
      return {
        cards: cards.map(card => { const r = card.getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom }; }),
        pin: !!document.querySelector('#featured-work .pin-spacer, #featured-work .fw-strip'),
        fits: [...document.querySelectorAll('.work-project__jacket, .work-project__info, .work-project__note, .work-board__heading')].every(element => { const r = element.getBoundingClientRect(); return r.x >= 0 && r.right <= innerWidth; }),
        stacked: cards.every(card => card.querySelector('.work-project__info').getBoundingClientRect().top >= card.querySelector('.work-project__art').getBoundingClientRect().bottom),
      };
    })()`);
    assert.equal(geometry.pin, false);
    assert.ok(geometry.fits, JSON.stringify({ viewport, geometry }));
    for (let index = 1; index < 3; index++) assert.ok(geometry.cards[index].y >= geometry.cards[index - 1].bottom);
    if (viewport.width <= 640) assert.ok(geometry.stacked);
    await page("Input.dispatchMouseEvent", { type: "mouseWheel", x: viewport.width / 2, y: viewport.height / 2, deltaY: 350, deltaX: 0 });
    await waitFor(`document.querySelector('.work-project').getBoundingClientRect().y < ${geometry.cards[0].y - 250}`);
    assert.ok(Math.abs(await evaluate("document.querySelector('.work-project').getBoundingClientRect().x") - geometry.cards[0].x) < 1);
    await evaluate("document.querySelector('#featured-work').scrollIntoView({ behavior: 'instant' })");
    await frame();
    if (viewport.width === 1440 || viewport.width === 390) {
      const bounds = await evaluate("(() => { const r = document.querySelector('#featured-work').getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height, scale: 1 }; })()");
      const shot = await page("Page.captureScreenshot", { format: "png", clip: bounds, captureBeyondViewport: true });
      const screenshot = join(directory, `work-${viewport.width}.png`);
      await writeFile(screenshot, Buffer.from(shot.data, "base64"));
      console.log(`Screenshot: ${screenshot}`);
    }
    console.log(`${viewport.width}px: three vertical projects, images loaded, content fits, wheel scroll stays vertical.`);
  }
  const projects = await evaluate("[...document.querySelectorAll('.work-project__link')].map(link => ({ href: link.getAttribute('href'), label: link.getAttribute('aria-label') }))");
  for (const project of projects) {
    await evaluate(`document.querySelector('a.work-project__link[href="${project.href}"]').click()`);
    await waitFor(`location.pathname === '${project.href}' && document.querySelector('h1')`);
    await page("Page.navigate", { url: `${root}/#featured-work` });
    await waitFor("document.querySelectorAll('.work-project').length === 3");
  }
  await page("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.work-project__jacket')).transitionDuration"), "0s");
  assert.deepEqual(errors, []);
  console.log("Hero anchor, three project routes, and reduced-motion checks passed; no browser exceptions.");
  await send("Browser.close");
} finally {
  socket?.close();
  chrome.kill();
  await server.close();
}
