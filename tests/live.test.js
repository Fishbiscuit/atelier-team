import test from "node:test";
import assert from "node:assert/strict";
import { opening, partialPaths, partialText } from "../sketch.js";
import { studio } from "../live.js";

const row = i => ["#624939", "M4 4L" + (20+i) + " 80", 3, 0.6];
const team = () => Array.from({length:12}, (_, i) => ({name:"Artist "+i, role:"Light"}));

test("partial output exposes only validated complete drawing rows from assistant text", () => {
  const text = '{"paths":[' + JSON.stringify(row(0)) + ',["#abcabc","M5';
  const view = {docs:{"pi.live":{generation:{message:{content:[
    {type:"thinking", text:"skip"}, {type:"text", text}, {type:"toolCall", text:"skip"},
  ]}}}}};
  assert.equal(partialText(view), text);
  assert.deepEqual(partialPaths(text), [row(0)]);
  assert.deepEqual(partialPaths(text.replace("M4","<g")), []);
});

test("12 sketches start before the director returns a plan and preview before submission ends", async () => {
  const artists = team(), previews = new Set();
  const gate = Promise.withResolvers();
  const send = async (i, prompt, image, exchange, preview) => {
    assert.equal(image, "ref");
    const text = JSON.stringify({paths:[row(i)],scene:"orchard"});
    preview(text.slice(0,-3));
    await gate.promise;
    return text;
  };
  const engine = {width:800,height:600,offer(i){previews.add(i)},async flush(){}};
  const run = opening(artists, "orchard", "ref", "Oil", send, engine, () => {},
    turn => turn(0, "Plan", "ref"));
  assert.equal(previews.size, 12);
  gate.resolve();
  assert.equal(JSON.parse(await run).scene, "orchard");
});

test("shared clock records the first sketch, draws 12 concurrent paths, and paints all 817 frames together", async t => {
  let tick, now = 1000, recorded = false, last, shared = 0;
  t.mock.method(globalThis, "setInterval", fn => { tick = fn; return 1; });
  t.mock.method(globalThis, "clearInterval", () => {});
  t.mock.method(performance, "now", () => now);
  const step = () => { now += 120; tick(); };
  const ctx = new Proxy({}, {get:(_,key) => ({
    measureText: () => ({width:40}),
    createLinearGradient: () => ({addColorStop(){}}),
    getImageData: (_,x,w,h) => ({data:new Uint8ClampedArray(w*h*4)}),
  }[key] || (() => {}))});
  globalThis.document = { createElement: () => ({
    getContext: () => ctx, captureStream: () => ({getTracks:()=>[]}),
  })};
  globalThis.createImageBitmap = async () => ({close(){}});
  globalThis.Path2D = class {};
  globalThis.MediaRecorder = class {
    start(){ recorded = true; this.state = "recording"; }
    stop(){ this.onstop(); }
  };
  const artists = team(), ctrl = new AbortController();
  const engine = await studio(null, document.createElement(), artists, ctrl.signal,
    value => { last = value; if(value.total) shared++; }, "Oil", () => {});
  const layer = {paths:[row(1),row(2),row(3)],lights:[]};
  engine.offer(1, layer);
  step();
  assert.ok(recorded);
  assert.equal(last.paths,1);
  artists.forEach((_,i) => engine.offer(i,layer,true));
  const done = engine.flush();
  step();
  assert.equal(Object.keys(last.tips).length,12);
  assert.deepEqual(artists.map(a=>a.sketch.paths.length), artists.map((_,i)=>i===1?2:1));
  step(); step(); await done;
  await engine.prepare("study", artists.map(()=>({targets:[[50,50,50,50,100,120,90]]})));
  for(const [pass,steps] of [166,231,420].entries()) {
    const work = artists.map((_,i) => {
      if (i === 11) {
        step();
        assert.equal(last.all || 0,shared);
      }
      return engine.enqueue(i,pass,'{"zones":[[1,0,1,0,1,0,0]]}');
    });
    for(let f=0;f<steps;f++) step();
    await Promise.all(work);
    assert.equal(last.all,shared);
  }
  assert.equal(last.all,817);
  assert.ok(last.counts.every(n=>n>10000));
  const fair = last.total / artists.length;
  assert.ok(last.counts.every(n => Math.abs(n - fair) <= 0.04 * fair + 3));
  ctrl.abort();
  await assert.rejects(engine.flush());
});
