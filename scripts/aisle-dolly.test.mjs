import test from 'node:test';
import assert from 'node:assert/strict';
import { aisleFrame, dollyFrame, AISLE_VP } from '../src/lib/storeAisle.ts';
import { entryProgress, projectThreshold } from '../src/lib/storeThreshold.ts';

test('back-wall corners expand exactly from the common VP to the viewport',()=>{
  for(const portrait of [false,true]) {
    const first=aisleFrame(0,portrait)['back-wall'].scale;
    const last=aisleFrame(1,portrait)['back-wall'].scale;
    for(const corner of [{x:0,y:0},{x:1,y:1}]) for(const axis of ['x','y']) {
      const projected=AISLE_VP[axis]+(corner[axis]-AISLE_VP[axis])*first;
      const end=AISLE_VP[axis]+(projected-AISLE_VP[axis])*(last/first);
      assert.ok(Math.abs(end-corner[axis])<1e-12);
    }
    const frame=aisleFrame(1,portrait);
    assert.equal(frame['back-wall'].scale,1);
    assert.ok(Object.entries(frame).filter(([name])=>name!=='back-wall').every(([,s])=>s.opacity===0));
  }
});
test('the street glimpse and the first full-screen aisle use the same unwalked frame',()=>{
  assert.equal(dollyFrame(.12).push,0);assert.equal(dollyFrame(.12).walk,0);
  assert.equal(dollyFrame(.42).push,1);assert.equal(dollyFrame(.42).walk,0);
  assert.equal(dollyFrame(.42).streetOpacity,0);
  for(let i=0;i<=100;i++) assert.ok(dollyFrame(i/100).streetScale<=2.2);
});
test('near planes pass and disappear before far planes; final light is clear',()=>{
  const f=aisleFrame(.57,false);
  assert.equal(f['shelves-near'].opacity,0);
  assert.ok(f['shelves-mid'].opacity>0); assert.equal(f['shelves-far'].opacity,1);
  assert.ok(f['shelves-near'].scale>f['shelves-mid'].scale);
  assert.equal(dollyFrame(0).lightOpacity,0);
  assert.ok(dollyFrame(1).lightOpacity<1e-20);
});
test('click playback is monotonic and can resume from a partially scrolled timeline',()=>{
  for(const initial of [0,.35,.8]) {
    let prev=initial;
    for(let t=0;t<=1500;t+=10) {const p=entryProgress(t,1500,initial);assert.ok(p>=prev&&p<=1);prev=p;}
    assert.equal(entryProgress(1500,1500,initial),1);
  }
});
test('portal ends at an unscaled viewport on desktop and portrait',()=>{
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]) {
    const door={x:viewport.width*.45,y:viewport.height*.6,width:viewport.width*.1,height:viewport.height*.2};
    const end=projectThreshold(door,viewport,1);
    assert.equal(end.x,0);assert.equal(end.y,0);assert.equal(end.scale,1);
    assert.equal(end.width,viewport.width);assert.equal(end.height,viewport.height);
  }
});
