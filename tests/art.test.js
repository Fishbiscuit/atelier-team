import test from "node:test";
import assert from "node:assert/strict";
import { brief, parseLayer, render } from "../art.js";
test("accepts a complete set of paths with optional widths", () => {
  assert.deepEqual(
    parseLayer('~~~json\n{"paths":[["#aAbBff","M2 2 L10 9 Z"]]}\n~~~'),
    [["#aAbBff", "M2 2 L10 9 Z", 0, 1]],
  );
});
test("rejects markup, invalid colors, extreme stroke weights and oversized layers", () => {
  for (const row of [
    ["red", "M0 0"],
    ["#badbad", "M1 2<script>"],
    ["#ffffff", "M2 4", 200],
    ["#ffffff", "M2 4", 0, -1],
  ])
    assert.throws(() => parseLayer(JSON.stringify({ paths: [row] })));
  assert.throws(() =>
    parseLayer(JSON.stringify({ paths: Array(101).fill(["#ff00aa", "M0 0"]) })),
  );
});
test("each teammate gets native routing, never file relays", () => {
  const crew = ["A", "B", "C", "D"].map((name, i) => ({
    name,
    id: "id-" + i,
    role: "ink",
  }));
  for (let i = 0; i < 4; i++) {
    const msg = brief(crew, i, "A spring garden", true);
    assert.match(msg, /tools.pi__agent_to_agent__messages__send/);
    assert.match(msg, /A spring garden/);
    assert.match(msg, /attached image/);
    assert.match(msg, i ? /back to id-0/ : /EACH teammate/);
    assert.doesNotMatch(msg, /Mona Lisa|\/Users\//);
  }
});
test("arrival order determines replay, layer order determines compositing", () => {
  const draws = [];
  globalThis.Path2D = class {
    constructor(d) {
      this.d = d;
    }
  };
  const c = {
    setTransform() {},
    fillRect() {},
    fill(p) {
      draws.push(p.d);
    },
  };
  const canvas = { width: 800, height: 600, getContext: () => c };
  const layers = [1, 0].map((z, start) => ({
    z,
    start,
    artist: z,
    paths: [["#ffffff", "M0 " + z, 0, 1]],
  }));
  render(canvas, layers, 1);
  assert.deepEqual(draws, ["M0 1"]);
  draws.length = 0;
  render(canvas, layers);
  assert.deepEqual(draws, ["M0 0", "M0 1"]);
});
