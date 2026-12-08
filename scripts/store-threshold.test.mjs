import assert from "node:assert/strict";
import test from "node:test";
import { entryProgress, entryLightOpacity, projectThreshold } from "../src/lib/storeThreshold.ts";

for (const duration of [1050, 1500]) {
  test(`entry traverses the shared opening, push and walk timeline (${duration}ms)`, () => {
    assert.equal(entryProgress(0, duration), 0);
    assert.ok(entryProgress(duration*.19, duration) > 0);
    assert.ok(entryProgress(duration*.5, duration) > 0);
    assert.equal(entryProgress(duration, duration), 1);
    assert.equal(entryProgress(duration*2, duration), 1);
    let previous = .35;
    for (let elapsed = 0; elapsed <= duration; elapsed += 10) {
      const progress = entryProgress(elapsed, duration, .35);
      assert.ok(progress >= previous && progress <= 1);
      previous = progress;
    }
  });
}

test('entry light fills the aperture then clears for an exact arrival frame', () => {
  assert.equal(entryLightOpacity(0), 0);
  assert.equal(entryLightOpacity(1), 0);
  assert.ok(entryLightOpacity(.68) > .7);
  for (let step = 0; step <= 100; step++) assert.ok(entryLightOpacity(step/100) >= 0 && entryLightOpacity(step/100) <= .8);
});

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 844, height: 390 }]) {
  const door = { x: viewport.width * .51, y: viewport.height * .6, width: viewport.width * .06, height: viewport.height * .2 };
  test(`door-to-interior projection at ${viewport.width} × ${viewport.height}`, () => {
    const start = projectThreshold(door, viewport, 0);
    assert.deepEqual({ x: start.x, y: start.y, width: start.width, height: start.height }, door);
    const end = projectThreshold(door, viewport, 1);
    assert.deepEqual(end, { x: 0, y: 0, width: viewport.width, height: viewport.height, scale: 1, contentX: 0, contentY: 0, streetScale: 1 });
    let previousScale = 0;
    for (let step = 0; step <= 100; step++) {
      const frame = projectThreshold(door, viewport, step / 100);
      assert.ok(frame.scale >= previousScale && frame.scale <= 1);
      assert.equal(frame.streetScale, 1);
      assert.ok(viewport.width * frame.scale + .001 >= frame.width);
      assert.ok(viewport.height * frame.scale + .001 >= frame.height);
      previousScale = frame.scale;
    }
    assert.deepEqual(projectThreshold(door, viewport, -2), start);
    assert.deepEqual(projectThreshold(door, viewport, 2), end);
  });
}
