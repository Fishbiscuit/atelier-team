import test from "node:test";
import assert from "node:assert/strict";
import { sampler, instructions } from "../oil.js";
const recipe = instructions('{"zones":[[100,0,1,0,1,0,0]]}');
test("invalid brush requests are rejected and lengths are bounded", () => {
  assert.throws(() => instructions('{"zones":[["hello"]]}'));
  assert.equal(instructions('{"zones":[[100,15,99,0,1,0,0]]}')[0][2], 1.7);
});
test("a horizontal brightness ramp produces vertical tangents", () => {
  const rgba = Uint8ClampedArray.from(
    { length: 16 * 16 * 4 },
    (_, i) => (Math.floor(i / 4) % 16) * 10,
  );
  const sample = sampler(rgba, 16, 16);
  const [r, g, b, angle] = sample(8, 8, 1);
  assert.deepEqual([r, g, b], [80, 80, 80]);
  assert.equal(angle, Math.PI / 2);
});
import { assignments, distribute, marks, styles } from "../subjects.js";
import { readPlan, readDrawing, originalStudy } from "../composition.js";
test("artists reach opposite corners by subject and pigment, without strips", () => {
  const tasks = assignments(
    JSON.stringify({
      tasks: ["#000000", "#ffffff"].map((col) => ({
        task: col,
        targets: [[50, 50, 55, 55, col]],
      })),
    }),
    2,
  );
  const groups = distribute(
    (x, y) => {
      let c = x < 800 === y < 600 ? 0 : 255;
      return [c, c, c, 0, 1];
    },
    1600,
    1200,
    tasks,
    0,
    "Oil",
  );
  for (const [i, group] of groups.entries()) {
    assert.ok(group.some((p) => p.x < 100) && group.some((p) => p.x > 1500));
    assert.ok(group.every((p) => p.r === i * 255));
  }
  assert.throws(() => assignments('{"tasks":[]}', 4));
});
test("every style processes a dense canvas and preserves all four painters", () => {
  const tasks = [15, 35, 65, 85].map((x) => ({
    targets: [[x, 50, 15, 40, 120, 55, 0]],
  }));
  const groups = distribute(
    () => [120, 55, 0, 0, 1],
    1600,
    1200,
    tasks,
    2,
    "Oil",
  );
  assert.ok(groups.every((g) => g.length > 10000));
  const outputs = Object.keys(styles).map(
    (s) => marks(groups[0], recipe, 0, 2, s).next().value,
  );
  assert.equal(
    new Set(outputs.map((d) => d[4])).size,
    Object.keys(styles).length,
  );
  assert.ok(outputs.every((row) => row.every(Number.isFinite)));
});
test("text mode builds one shared plan and starts all four drawings before any finishes", async () => {
  let active = 0,
    peak = 0;
  const plan = {
    top: "#aaaaaa",
    bottom: "#000000",
    scene: "harbor",
    parts: ["sky", "water", "boat", "lights"],
  };
  const drawing = {
    paths: [["#123456", "M0 0L800 0L800 600Z", 0, 1]],
    lights: [[10, 10, 7, "#ffeedd", 0.3]],
  };
  assert.equal(readDrawing(JSON.stringify(drawing)).lights.length, 1);
  assert.throws(() => readPlan(JSON.stringify(plan), 3));
  const turn = async (i, prompt) => {
    if (prompt.includes("art director")) return JSON.stringify(plan);
    active++;
    peak = Math.max(active, peak);
    await Promise.resolve();
    active--;
    return JSON.stringify(drawing);
  };
  mockDrawing();
  const result = await originalStudy(
    plan.parts.map((name) => ({ name, role: name })),
    "harbor",
    turn,
    () => {},
  );
  assert.equal(result, "study");
  const ref = {};
  const calls = [];
  globalThis.createImageBitmap = async () => ({
    width: 500,
    height: 800,
    close() {},
  });
  try {
    peak = 0;
    await originalStudy(
      plan.parts.map((name) => ({ name, role: name })),
      "portrait",
      async (i, prompt, image) => {
        assert.equal(image, ref);
        assert.match(prompt, /500×800/);
        calls.push(prompt);
        return turn(i, prompt);
      },
      () => {},
      true,
      ref,
    );
    assert.match(calls[0], /Cubist/);
    assert.equal(calls.length, 5);
    assert.ok(calls.slice(1).every((p) => p.includes("multiple viewpoints")));
  } finally {
    delete globalThis.createImageBitmap;
  }
  assert.equal(peak, 4);
});
import { peerRoute, together, extraArtist } from "../roster.js";
import { artistColor } from "../art.js";
test("all painters plan concurrently and communicate around one ring", async () => {
  for (let n = 2; n <= 100; n++) {
    const ids = Array.from({ length: n }, (_, i) => i);
    assert.deepEqual(peerRoute(n), [...ids.slice(1), 0]);
  }
  let active = 0,
    peak = 0;
  const artists = Array.from({ length: 17 }, (_, i) => extraArtist(i + 4));
  const results = await together(artists, async (a, i) => {
    peak = Math.max(++active, peak);
    await Promise.resolve();
    active--;
    return [a.name, artistColor(i + 4)];
  });
  assert.equal(peak, 17);
  assert.equal(new Set(results.map((r) => r[0])).size, 17);
  assert.equal(new Set(results.map((r) => r[1])).size, 17);
});
test("one dominant color cannot capture a pass, and no marks are lost or duplicated", () => {
  for (const n of [2, 3, 4, 5, 9, 12, 16]) {
    const tasks = Array.from({ length: n }, (_, i) => ({
      targets: [[50, 50, 55, 55, i ? 255 : 0, 0, 0]],
    }));
    const lanes = distribute(
      () => [0, 0, 0, 0, 1],
      1600,
      1200,
      tasks,
      0,
      "Oil",
    );
    const sizes = lanes.map((l) => l.length);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1);
    const unique = new Set(lanes.flat().map((p) => p.offset));
    assert.equal(unique.size, lanes.flat().length);
    assert.equal(
      unique.size,
      Math.ceil(1600 / 17 / Math.sqrt(0.96)) *
        Math.ceil(1200 / 17 / Math.sqrt(0.96)),
    );
    for (const group of lanes)
      assert.ok(group.some((p) => p.x < 400) && group.some((p) => p.x > 1200));
  }
});
import { readRows } from "../subjects.js";
test("plain text recovery respects painter order and validates pigments", () => {
  const rows =
    "Blue wind | 12 55 22 14 #0011ff | 45 35 14 17 #55ddff\nGold | 85 16 14 17 #ffee11";
  assert.deepEqual(
    readRows(rows, 2)[1].targets[0],
    [85, 16, 14, 17, 255, 238, 17],
  );
  assert.throws(() => readRows(rows, 3));
  assert.throws(() => readRows(rows.replace("#ffee11", "invalid"), 2));
});
import { assignSubjects } from "../subjects.js";
test("an invalid 18-painter plan recovers all assignments in order from the same lead", async () => {
  const team = Array.from({ length: 18 }, (_, i) => ({
    name: "Name" + i,
    role: "Light",
  }));
  let reset = 0,
    calls = 0;
  const result = await assignSubjects(
    team,
    "first",
    "study",
    async (i, prompt, img) => {
      assert.equal(i, 0);
      calls++;
      if (img) return '{"tasks":[{"task":"blur"';
      return [...prompt.matchAll(/Name(\d+) \(Light\)/g)]
        .map((m) => "Tint " + m[1] + " | 31 26 23 28 #dd2200")
        .join("\n");
    },
    () => reset++,
  );
  assert.equal(reset, 1);
  assert.equal(calls, 5);
  assert.deepEqual(
    result.map((t) => t.task),
    team.map((_, i) => "Tint " + i),
  );
});

import { allowedModel, requireModel } from "../roster.js";
import { sessionModel } from "../roster.js";
test("Pi provider models including Luna can be selected, missing IDs cannot", () => {
  for (const model of [
    "gpt-5.6-luna",
    "vendor/local-7b",
    "claude",
    "gpt-6.3-astra",
  ]) {
    assert.ok(allowedModel(model));
    requireModel({ model, provider: "test" });
  }
  for (const model of [undefined, "", "  "])
    assert.throws(() => requireModel({ model, provider: "test" }));
});
test("use the requested thinking level only for reasoning models", () => {
  const levels = ["off", "low", "medium", "high", "max"];
  const opt = {
    model: { model: "any-model", provider: "any-provider" },
    reasoning: true,
  };
  for (const t of levels)
    assert.equal(sessionModel(opt, t, levels).thinking, t);
  assert.equal(
    sessionModel({ ...opt, reasoning: false }, "max", levels).thinking,
    "off",
  );
  assert.equal(sessionModel(opt, "unsupported", levels).thinking, "medium");
  assert.equal(sessionModel(undefined, "max", levels), undefined);
});
test("recover a missing ] for 18 artists without another turn or changing quoted text", async () => {
  const tasks = Array.from({ length: 18 }, (_, i) => ({
    task: 'Paint "blue" [} ' + i,
    targets: [[12, 45, 3, 6, "#abbccc"]],
  }));
  const text = JSON.stringify({ tasks });
  const broken = text.slice(0, -2) + "}";
  const result = await assignSubjects(
    tasks,
    "plan",
    "study",
    async () => broken,
    () => assert.fail("unexpected retry"),
  );
  assert.deepEqual(result, assignments(text, 18));
  assert.throws(() => assignments(broken, 19));
});
test("repair a brush array boundary but reject incomplete data", () => {
  assert.deepEqual(instructions('{"zones":[[100,0,1,0,1,0,0]}'), recipe);
  assert.throws(
    () => instructions('{"zones":[[100,0,1]}'),
    /Invalid brush zone/,
  );
  assert.throws(() => instructions('{"zones":[[100,0,1'), /incomplete/);
});
import { defaultModel } from "../roster.js";
test("prefer newest available Astra, then newest Sol, then other Pi models", () => {
  const pick = (...ids) =>
    defaultModel(ids.map((model) => ({ model: { model } })))?.model.model;
  assert.equal(
    pick("gpt-6.2-sol", "gpt-6-astra", "gpt-6.3-astra"),
    "gpt-6.3-astra",
  );
  assert.equal(
    pick("gpt-6.9-sol", "gpt-6.10-sol", "gpt-5.6-luna"),
    "gpt-6.10-sol",
  );
  assert.equal(pick("gpt-5.6-luna"), "gpt-5.6-luna");
});

import { readyLayers } from "../composition.js";
test("publish completed sketches immediately in depth order, even when foreground finishes first", async () => {
  mockDrawing();
  const team = [
    { name: "Lead", role: "sky" },
    { name: "Second", role: "subject" },
  ];
  let unblock;
  const sky = new Promise((resolve) => {
    unblock = resolve;
  });
  const frames = [];
  const layer = (color) =>
    JSON.stringify({ paths: [[color, "M0 0L30 0L30 30Z", 0, 1]] });
  await originalStudy(
    team,
    "Two frogs in oil",
    async (i, prompt) => {
      assert.match(prompt, /selected medium is Watercolor/);
      assert.match(prompt, /splayed toes/);
      if (prompt.includes("art director"))
        return JSON.stringify({
          scene: "pond",
          top: "#111111",
          bottom: "#aaaaaa",
          parts: ["sky", "frogs"],
        });
      if (i === 0) await sky;
      return layer(i ? "#00aa00" : "#004488");
    },
    () => {
      const layers = readyLayers(team);
      if (!layers.length) return;
      frames.push(layers.map((l) => l.paths[0][0]));
      if (layers.length === 1) {
        assert.equal(team[0].status, "Sketching");
        assert.equal(team[1].sketchTask, "frogs");
        unblock();
      }
    },
    false,
    null,
    "Watercolor",
  );
  assert.deepEqual(frames, [["#00aa00"], ["#004488", "#00aa00"]]);
});

function mockDrawing() {
  const ctx = new Proxy(
    {},
    {
      get: (_, k) =>
        k === "createLinearGradient" || k === "createRadialGradient"
          ? () => ({ addColorStop() {} })
          : () => {},
    },
  );
  globalThis.document = {
    createElement: () => ({
      getContext: () => ctx,
      toBlob: (cb) => cb("study"),
    }),
  };
  globalThis.Path2D = class {};
}

test("watercolor preserves fine contours without thinning broad washes", () => {
  const point = {
    x: 3,
    y: 4,
    r: 42,
    g: 90,
    b: 32,
    t: 1,
    conf: 1,
    zone: 0,
    step: 4,
  };
  const stroke = (contrast, pass) =>
    [...marks([{ ...point, contrast }], recipe, 0, pass, "Watercolor")][0];
  assert.deepEqual(stroke(0, 0), stroke(1, 0));
  assert.ok(stroke(1, 2)[4] < stroke(0, 2)[4]);
  assert.ok(stroke(1, 2)[12] > stroke(0, 2)[12]);
});
