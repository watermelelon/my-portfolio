import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "vite";

const directory = await mkdtemp(join(tmpdir(), "portfolio-hero-"));
const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${join(directory, "profile")}`,
  "--no-first-run", "--no-default-browser-check", "--disable-background-networking", "--mute-audio", "about:blank",
], { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
let socket;
try {
  const endpoint = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Local preview browser did not start")), 20000);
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
  const pageErrors = [];
  const audioContexts = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === "Runtime.exceptionThrown") pageErrors.push(message.params.exceptionDetails);
    if (message.method === "WebAudio.contextCreated") audioContexts.push(message.params.context);
    if (!message.id) return;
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
    const timeout = setTimeout(() => { clearInterval(timer); reject(new Error('State did not settle')); }, 6000);
    const timer = setInterval(() => { if (${condition}) { clearInterval(timer); clearTimeout(timeout); resolve(true); } }, 50);
  })`);
  await page("Page.enable");
  await page("Runtime.enable");
  await page("WebAudio.enable");
  await page("Animation.enable");
  await page("Animation.setPlaybackRate", { playbackRate: 0 });
  await page("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await page("Page.navigate", { url: `http://127.0.0.1:${server.httpServer.address().port}` });
  await evaluate(`new Promise(resolve => {
    const timer = setInterval(() => { if (document.querySelector('.portfolio-intro')) { clearInterval(timer); resolve(true); } }, 100);
  })`);
  await evaluate("Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 8000))]).then(() => true)");
  await evaluate("window.heroAnimations = document.querySelector('.portfolio-intro').getAnimations({ subtree: true })");
  for (const time of [0, 450, 1300, 2500]) {
    const stage = await evaluate(`(() => {
      window.heroAnimations.forEach(animation => { animation.pause(); animation.currentTime = ${time}; });
      const opacity = selector => Number(getComputedStyle(document.querySelector(selector)).opacity);
      return { name: opacity('.portfolio-intro__letter'), card: opacity('.portfolio-intro__interests li'), actions: opacity('.portfolio-intro__actions'), wave: opacity('.portfolio-intro__wave') };
    })()`);
    if (time === 0) assert.deepEqual(stage, { name: 0, card: 0, actions: 0, wave: 0 });
    if (time === 450) { assert.ok(stage.name > 0.5); assert.equal(stage.card, 0); assert.equal(stage.wave, 0); }
    if (time === 1300) { assert.equal(stage.name, 1); assert.ok(stage.card > 0.5); assert.equal(stage.actions, 0); assert.equal(stage.wave, 0); }
    if (time === 2500) { assert.equal(stage.card, 1); assert.equal(stage.actions, 1); assert.ok(stage.wave > 0); }
  }
  console.log("Entrance verified: letters, then cards, then links/details/waves.");
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page("Emulation.setDeviceMetricsOverride", { ...viewport, deviceScaleFactor: 1, mobile: false });
    await evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))");
    for (const sampleTime of [2000, 2075, 2300, 4400, 5600, 6443, 3200]) {
      const geometry = await evaluate(`(() => {
        const hero = document.querySelector('.portfolio-intro');
        window.heroAnimations.forEach(animation => { animation.pause(); animation.currentTime = ${sampleTime}; });
        const disc = hero.querySelector('.portfolio-intro__circle-surface').getBoundingClientRect();
        const origins = [...hero.querySelectorAll('.portfolio-intro__wave svg')].map(wave => {
          const point = new DOMPoint(0, 0).matrixTransform(wave.getScreenCTM());
          return { x: point.x, y: point.y };
        });
        const linksFit = [...hero.querySelectorAll('.portfolio-intro__actions a, .portfolio-intro__interests li')].every(element => {
          const rect = element.getBoundingClientRect();
          return rect.x >= 0 && rect.right <= innerWidth;
        });
        return { width: innerWidth, sampleTime: ${sampleTime}, disc: { x: disc.x + disc.width / 2, y: disc.y + disc.height / 2 }, origins, linksFit };
      })()`);
      for (const origin of geometry.origins) {
        assert.ok(Math.hypot(origin.x - geometry.disc.x, origin.y - geometry.disc.y) < 0.2, JSON.stringify(geometry));
      }
      assert.ok(geometry.linksFit, `Clipped links or labels at ${viewport.width}px`);
    }
    console.log(`Wave origins stay on the CD throughout the loop at ${viewport.width}px; links and labels fit.`);
    const shot = await page("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    const screenshot = join(directory, `hero-${viewport.width}.png`);
    await writeFile(screenshot, Buffer.from(shot.data, "base64"));
    console.log(`Screenshot: ${screenshot}`);
  }
  assert.equal(audioContexts.length, 0, "Sound must remain opt-in");
  // Restore native CSS animation control after seeking frames for screenshots.
  await page("Animation.setPlaybackRate", { playbackRate: 1 });
  await page("Page.reload");
  await evaluate(`new Promise(resolve => {
    const timer = setInterval(() => { if (document.querySelector('.portfolio-intro')) { clearInterval(timer); resolve(true); } }, 100);
  })`);
  await waitFor("Number(getComputedStyle(document.querySelector('.portfolio-intro__footer')).opacity) === 1");
  const accessibility = await page("Accessibility.getFullAXTree");
  assert.ok(accessibility.nodes.some(node => node.role?.value === "button" && node.name?.value === "Say hello — tap the CD"), "CD is an accessible button");
  assert.ok(accessibility.nodes.some(node => node.role?.value === "heading" && node.name?.value === "Emilio Santamaria"), "Name remains a single readable heading");
  const messages = [];
  for (let index = 0; index < 5; index++) {
    if (index === 0) {
      const point = await evaluate("(() => { const rect = document.querySelector('.portfolio-intro__disc-button').getBoundingClientRect(); return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }; })()");
      await page("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, ...point });
      await page("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", clickCount: 1, ...point });
    } else {
      await evaluate("document.querySelector('.portfolio-intro__disc-button').focus()");
      const key = index % 2 ? { key: " ", code: "Space", windowsVirtualKeyCode: 32 } : { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 };
      await page("Input.dispatchKeyEvent", { type: "keyDown", ...key, text: index % 2 ? " " : "\r" });
      await page("Input.dispatchKeyEvent", { type: "keyUp", ...key });
    }
    await waitFor(`document.querySelector('.portfolio-intro__greeting') && document.querySelector('.portfolio-intro__greeting').textContent !== ${JSON.stringify(messages.at(-1) ?? "")}`);
    const greeting = await evaluate(`(() => {
      const hero = document.querySelector('.portfolio-intro');
      const bubble = hero.querySelector('.portfolio-intro__greeting');
      const rect = bubble.getBoundingClientRect();
      return { text: bubble.textContent, live: hero.querySelector('[role="status"]').textContent, fits: rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 };
    })()`);
    messages.push(greeting.text);
    assert.equal(greeting.text, greeting.live);
    assert.ok(greeting.fits, "Greeting stays within mobile viewport");
  }
  assert.equal(new Set(messages).size, 5, "All five greetings appear before repeating");
  assert.equal(audioContexts.length, 0, "Greeting taps do not enable sound");
  const bounce = await evaluate(`(() => {
    const hero = document.querySelector('.portfolio-intro');
    const impacts = hero.getAnimations({ subtree: true }).filter(animation => !(animation instanceof CSSAnimation));
    impacts.forEach(animation => { animation.pause(); animation.currentTime = 200; });
    const disc = hero.querySelector('.portfolio-intro__circle-surface').getBoundingClientRect();
    const origin = new DOMPoint(0, 0).matrixTransform(hero.querySelector('.portfolio-intro__wave svg').getScreenCTM());
    const lift = parseFloat(getComputedStyle(hero.querySelector('.portfolio-intro__circle')).translate.split(' ')[1]);
    return { count: impacts.length, lift, error: Math.hypot(origin.x - disc.x - disc.width / 2, origin.y - disc.y - disc.height / 2) };
  })()`);
  assert.equal(bounce.count, 2);
  assert.ok(bounce.lift < -2, `CD visibly lifts on click: ${JSON.stringify(bounce)}`);
  assert.ok(bounce.error < 0.2, "Waves track the CD during its bounce");
  const greetingShot = await page("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  const greetingScreenshot = join(directory, "hero-greeting.png");
  await writeFile(greetingScreenshot, Buffer.from(greetingShot.data, "base64"));
  console.log(`Screenshot: ${greetingScreenshot}`);
  await evaluate("document.querySelector('.portfolio-intro').getAnimations({ subtree: true }).filter(animation => !(animation instanceof CSSAnimation)).forEach(animation => animation.finish())");
  await waitFor("!document.querySelector('.portfolio-intro__greeting')");
  console.log("Five greetings, mouse/Enter/Space activation, dismissal, and bounce/wave alignment passed.");
  await evaluate("document.querySelector('.portfolio-intro__sound-toggle').click()");
  await waitFor("document.querySelector('.portfolio-intro__sound-toggle').getAttribute('aria-label') === 'Mute background beat'");
  assert.equal(audioContexts.length, 1, "One audio context after clicking Sound on");
  await evaluate("document.querySelector('.portfolio-intro__motion-toggle').click()");
  await waitFor("document.querySelector('.portfolio-intro').dataset.motionPaused === 'true'");
  assert.ok(await evaluate("document.querySelector('.portfolio-intro').getAnimations({ subtree: true }).every(animation => animation.playState === 'paused')"));
  await evaluate("document.querySelector('.portfolio-intro__motion-toggle').click()");
  await waitFor("document.querySelector('.portfolio-intro').dataset.motionPaused === 'false'");
  await evaluate("document.querySelector('.portfolio-intro__sound-toggle').click()");
  await waitFor("document.querySelector('.portfolio-intro__sound-toggle').getAttribute('aria-label') === 'Play background beat'");
  await page("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.portfolio-intro__waves')).display"), "none");
  assert.equal(await evaluate("document.querySelector('.portfolio-intro').getAnimations({ subtree: true }).length"), 0);
  await evaluate("document.querySelector('.portfolio-intro__disc-button').click()");
  await waitFor("document.querySelector('.portfolio-intro__greeting')");
  assert.equal(await evaluate("document.querySelector('.portfolio-intro').getAnimations({ subtree: true }).length"), 0, "Reduced-motion greetings do not bounce");
  assert.ok(await evaluate("[...document.querySelectorAll('.portfolio-intro__letter, .portfolio-intro__interests li, .portfolio-intro__actions')].every(element => getComputedStyle(element).opacity === '1')"));
  assert.deepEqual(pageErrors, []);
  const overflow = await evaluate(`(() => {
    const width = document.documentElement.scrollWidth;
    const hero = document.querySelector('.portfolio-intro');
    hero.style.display = 'none';
    const withoutHero = document.documentElement.scrollWidth;
    hero.style.removeProperty('display');
    return { width, withoutHero, viewport: innerWidth };
  })()`);
  console.log('Document overflow diagnostic:', overflow);
  console.log("Sound opt-in/mute, pause/resume and reduced motion passed; no browser exceptions.");
  await send("Browser.close");
} finally {
  socket?.close();
  chrome.kill();
  await server.close();
}
