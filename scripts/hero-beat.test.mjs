import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const source = await readFile(new URL("../src/lib/heroBeat.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
});
const { HeroBeat, HERO_LOOP_SECONDS, HERO_WAVE_GAP_SECONDS } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

class Param {
  value = 0;
  events = [];
  cancelScheduledValues(time) { this.events.push({ type: "cancel", time }); }
  setValueAtTime(value, time) { this.events.push({ type: "set", value, time }); }
  linearRampToValueAtTime(value, time) { this.events.push({ type: "linear", value, time }); }
  exponentialRampToValueAtTime(value, time) { this.events.push({ type: "exponential", value, time }); }
  setTargetAtTime(value, time) { this.events.push({ type: "target", value, time }); }
}

class Node {
  gain = new Param();
  frequency = new Param();
  detune = new Param();
  Q = new Param();
  stops = [];
  disconnected = false;
  connect() {}
  disconnect() { this.disconnected = true; }
  start(time) { this.startedAt = time; }
  stop(time) { this.stops.push(time); }
}

class Context {
  currentTime = 100;
  sampleRate = 44100;
  destination = new Node();
  sources = [];
  gains = [];
  createGain() { const node = new Node(); this.gains.push(node); return node; }
  createBuffer(channels, length) { return { getChannelData: () => new Float32Array(length) }; }
  createBiquadFilter() { return new Node(); }
  createOscillator() { const node = new Node(); this.sources.push(node); return node; }
  createBufferSource() { const node = new Node(); node.instrument = "hat"; this.sources.push(node); return node; }
}

function setup(t) {
  const callbacks = new Map();
  let timerId = 0;
  t.mock.method(globalThis, "setInterval", (callback) => { callbacks.set(++timerId, callback); return timerId; });
  t.mock.method(globalThis, "clearInterval", (id) => callbacks.delete(id));
  const context = new Context();
  const beat = new HeroBeat(context);
  t.after(() => beat.dispose());
  return { context, beat, callbacks, tick: () => [...callbacks.values()].forEach((callback) => callback()) };
}

test("initialization is silent and starts no scheduler", (t) => {
  const { context, callbacks } = setup(t);
  assert.equal(context.sources.length, 0);
  assert.equal(callbacks.size, 0);
  assert.equal(context.gains[0].gain.value, 0);
});

test("the two bass hits follow the wave pair across a loop boundary", (t) => {
  const { context, beat, tick } = setup(t);
  beat.start(HERO_LOOP_SECONDS - 0.06);
  const first = context.sources.find((source) => source.type === "sine");
  assert.ok(Math.abs(first.startedAt - 100.09) < 0.000001);
  context.currentTime = 100.33;
  tick();
  const kicks = context.sources.filter((source) => source.type === "sine");
  assert.equal(kicks.length, 2);
  assert.ok(Math.abs(kicks[1].startedAt - kicks[0].startedAt - HERO_WAVE_GAP_SECONDS) < 0.000001);
});

test("joining mid-wave does not replay the first bass hit", (t) => {
  const { context, beat, tick } = setup(t);
  beat.start(0.14);
  assert.equal(context.sources.filter((source) => source.type === "sine").length, 0);
  context.currentTime = 100.12;
  tick();
  const kicks = context.sources.filter((source) => source.type === "sine");
  assert.equal(kicks.length, 1);
  assert.ok(Math.abs(kicks[0].startedAt - (100.03 - 0.14 + HERO_WAVE_GAP_SECONDS)) < 0.000001);
});

test("muting cancels the timer and notes scheduled ahead of the audio clock", (t) => {
  const { context, beat, callbacks } = setup(t);
  beat.start(HERO_LOOP_SECONDS - 0.06);
  assert.ok(context.sources.length > 0);
  beat.stop();
  assert.equal(callbacks.size, 0);
  context.sources.forEach((source) => assert.ok(source.stops.at(-1) < source.startedAt));
  assert.equal(context.gains[0].gain.events.at(-1).value, 0);
});

test("delayed callbacks skip missed notes instead of playing a catch-up burst", (t) => {
  const { context, beat, tick } = setup(t);
  beat.start(0);
  const initialCount = context.sources.length;
  context.currentTime = 119.18;
  tick();
  const newSources = context.sources.slice(initialCount);
  assert.ok(newSources.length <= 5);
  newSources.forEach((source) => assert.ok(source.startedAt >= context.currentTime));
});

test("restarting keeps one scheduler and disposing disconnects the output", (t) => {
  const { context, beat, callbacks } = setup(t);
  beat.start(0);
  beat.start(2);
  assert.equal(callbacks.size, 1);
  beat.dispose();
  assert.equal(callbacks.size, 0);
  assert.equal(context.gains[0].disconnected, true);
});

test("the groove includes bass and chord voices and releases every voice", (t) => {
  const { context, beat, tick } = setup(t);
  beat.start(0);
  for (let elapsed = 0.025; elapsed < HERO_LOOP_SECONDS - 0.12; elapsed += 0.025) {
    context.currentTime = 100 + elapsed;
    tick();
  }
  const synth = context.sources.filter((source) => source.type === "sawtooth");
  assert.equal(synth.length, 28);
  assert.ok(synth.some((note) => note.frequency.events[0].value < 100), "Bass anchors the groove");
  const chords = synth.filter((note) => Math.abs(note.detune.value) === 5);
  assert.equal(chords.length, 16);
  assert.equal(new Set(chords.map((note) => note.startedAt)).size, 4, "Four chord stabs per loop");
  context.sources.forEach((source) => {
    assert.ok(source.stops[0] > source.startedAt);
    assert.ok(source.stops[0] - source.startedAt < 0.4);
    source.onended();
    assert.equal(source.disconnected, true);
  });
  assert.ok(context.gains.slice(1).every((gain) => gain.disconnected));
});
