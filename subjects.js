import { readObject } from "./response.js";
import { clamp, random } from "./oil.js";
export const styles = {
  Oil: { size: 1, texture: 1, saturation: 1, glaze: 1 },
  Cubism: { size: 0.89, texture: 0.34, saturation: 1.18, glaze: 1, shape: 1 },
  Pointillism: {
    size: 1.15,
    texture: 0.7,
    saturation: 1.38,
    glaze: 0.96,
    shape: 2,
  },
  Impasto: { size: 1.42, texture: 1.48, saturation: 1.17, glaze: 0.96 },
  Watercolor: { size: 1.22, texture: 0.29, saturation: 0.93, glaze: 0.64 },
  Pastel: { size: 0.94, texture: 1.28, saturation: 1.13, glaze: 0.84 },
};
export function readRows(text, n) {
  const tasks = text
    .split(/\r?\n/)
    .filter((line) => line.includes("|"))
    .map((line) => {
      const [task, ...fields] = line.split("|");
      const targets = fields.map((field) => {
        const values = field.trim().split(/[ ,]+/);
        if (values.length !== 5)
          throw Error("Expected coordinates and pigment");
        return [...values.slice(0, 4).map(Number), values[4]];
      });
      return { task: task.trim(), targets };
    });
  return assignments(JSON.stringify({ tasks }), n);
}
export function assignments(text, n) {
  const { tasks } = readObject(text);
  if (!Array.isArray(tasks) || tasks.length !== n)
    throw Error("Expected one task per artist");
  return tasks.map(({ task, targets }) => {
    if (
      typeof task !== "string" ||
      !task.trim() ||
      !Array.isArray(targets) ||
      !targets.length ||
      targets.length > 12
    )
      throw Error("Expected subject and targets");
    return {
      task,
      targets: targets.map((t) => {
        if (
          !Array.isArray(t) ||
          t.length !== 5 ||
          !t.slice(0, 4).every(Number.isFinite) ||
          !/^#[a-f0-9]{6}$/i.test(t[4])
        )
          throw Error('Expected [x,y,rx,ry,"#rrggbb"]');
        return [
          clamp(t[0], 0, 100),
          clamp(t[1], 0, 100),
          clamp(t[2], 2, 60),
          clamp(t[3], 2, 60),
          ...[1, 3, 5].map((j) => parseInt(t[4].slice(j, j + 2), 16)),
        ];
      }),
    };
  });
}
// Score each dab against every artist's motifs, combining pigment and distance.
// Soft edges let several hands work on the same feature. Order small patches
// around focal points, travelling along arcs within each patch.
export function distribute(sample, w, h, tasks, pass, style) {
  const rng = random(738 + pass * 239),
    lanes = tasks.map(() => []);
  const count = tasks.length;
  const step = [17, 8, 3.7][pass] * Math.sqrt((w * h) / 2000000);
  const nx = Math.ceil(w / step),
    ny = Math.ceil(h / step);
  const costs = new Float32Array(nx * ny * count);
  const motifs = new Uint8Array(costs.length);
  costs.fill(Infinity);
  for (let row = 0; row < ny; row++)
    for (let col = 0; col < nx; col++) {
      const x = ((col + 0.1 + 0.8 * rng()) * w) / nx,
        y = ((row + 0.1 + 0.8 * rng()) * h) / ny;
      const [r, g, b, t, conf, contrast = 0] = sample(
        x,
        y,
        step * (pass === 2 ? 0.22 : 0.35),
      );
      const u = (100 * x) / w,
        v = (100 * y) / h;
      let best = Infinity,
        owner = 0,
        offset = (row * nx + col) * count;
      for (let i = 0; i < tasks.length; i++) {
        const targets = tasks[i].targets;
        for (let k = 0; k < targets.length; k++) {
          const [cx, cy, rx, ry, R, G, B] = targets[k],
            dx = (u - cx) / rx,
            dy = (v - cy) / ry;
          const d = Math.hypot(dx, dy),
            diff = Math.hypot(r - R, g - G, b - B) / 132;
          const score = Math.log1p(d * d) + diff * 0.94 + rng() * 0.38;
          if (score < costs[offset + i]) {
            costs[offset + i] = score;
            motifs[offset + i] = k;
          }
          if (score >= best) continue;
          best = score;
          owner = i;
        }
      }
      lanes[owner].push({ x, y, r, g, b, t, conf, contrast, offset, step });
    }

  // Leave near-even assignments alone. From overfull roles, hand off the
  // strokes with the smallest loss of subject fit first. Re-rank whenever
  // a recipient fills up. No coordinate boundaries or raster-order quotas.
  const fair = (nx * ny) / count;
  const budget = lanes.map((l) => l.length - Math.round(fair));
  if (budget.some((b) => Math.abs(b) > fair * 0.04)) {
    for (let i = 0; i < count; i++)
      budget[i] = lanes[i].length - Math.floor((nx * ny + i) / count);
    while (budget.some((b) => b > 0)) {
      const moves = [];
      for (let i = 0; i < count; i++) {
        if (budget[i] <= 0) continue;
        for (const point of lanes[i]) {
          let to = -1;
          const o = point.offset;
          for (let j = 0; j < count; j++)
            if (budget[j] < 0 && (to < 0 || costs[o + j] < costs[o + to]))
              to = j;
          moves.push({ point, i, to, loss: costs[o + to] - costs[o + i] });
        }
      }
      moves.sort((a, b) => a.loss - b.loss);
      for (const { point, i, to } of moves) {
        if (budget[i] <= 0 || budget[to] >= 0) continue;
        point.owner = to;
        lanes[to].push(point);
        budget[i]--;
        budget[to]++;
      }
      for (let i = 0; i < count; i++)
        lanes[i] = lanes[i].filter(
          (p) => p.owner === undefined || p.owner === i,
        );
    }
  }
  for (const [i, lane] of lanes.entries()) {
    const targets = tasks[i].targets;
    for (const p of lane) {
      const k = (p.zone = motifs[p.offset + i]);
      const [cx, cy, rx, ry] = targets[k];
      const dx = ((100 * p.x) / w - cx) / rx,
        dy = ((100 * p.y) / h - cy) / ry;
      const a = Math.atan2(dy, dx),
        ring = Math.floor(Math.hypot(dx, dy) * 8);
      p.order =
        ((k + pass) % targets.length) * 10000 + ring * 10 + (ring % 2 ? a : -a);
    }
  }
  return lanes.map((l) => l.sort((a, b) => a.order - b.order));
}
export function* marks(points, zones, i, pass, style) {
  const rng = random(412 + i * 157 + pass * 23),
    s = styles[style];
  for (const { x, y, r, g, b, t, conf, contrast = 0, zone, step } of points) {
    const [, angle, len, bend, flow, light, rough] = zones[zone % zones.length];
    const delta =
      0.5 * Math.atan2(Math.sin(2 * (t - angle)), Math.cos(2 * (t - angle)));
    // Keep pigment inside small high-contrast forms such as eyelids and toes.
    const detail = pass === 2 ? contrast : 0;
    const follow = flow * (0.58 + 0.42 * conf);
    const a =
      angle +
      delta * (follow + (1 - follow) * detail * conf * 0.8) +
      (rng() - 0.5) * (0.1 + rough * 0.37);
    const edge = pass === 2 ? 1 - 0.57 * conf : 1;
    const l = step * (3.4 + rng() * 2.4) * len * edge * s.size,
      thick =
        step *
        (1.9 + rng() * 1.03) *
        s.size *
        (0.8 + 0.2 * edge) *
        (1 - 0.38 * detail);
    const value = light * 0.66 + (rng() - 0.5) * (7 + rough * 17) * s.texture;
    const avg = (r + g + b) / 3;
    const tone = (v) =>
      avg +
      (v - avg) * s.saturation +
      value +
      (style === "Watercolor" ? 15 : style === "Pastel" ? 8 : 0);
    yield [
      x,
      y,
      a,
      l,
      thick,
      bend * l + (rng() - 0.5) * step * 0.4,
      tone(r),
      tone(g),
      tone(b),
      rough * s.texture,
      rng(),
      pass,
      s.glaze + (1 - s.glaze) * detail * 0.65,
      s.texture,
      s.shape || 0,
    ];
  }
}

export async function assignSubjects(team, director, study, turn, rebuilding) {
  async function assign(first, count, attempt = 0) {
    const roster = team
      .slice(first, first + count)
      .map((a) => a.name + " (" + a.role + ")")
      .join(", ");
    const prompt =
      attempt === 0
        ? director
        : "Keep the same painting and overall plan. Return only the assignments for these " +
          count +
          " painters, in this order: " +
          roster +
          ". Write exactly one plain line per painter, no JSON or tools. Each line should have a short subject assignment followed by three related motifs: task | x y radiusX radiusY #rrggbb | x y radiusX radiusY #rrggbb | x y radiusX radiusY #rrggbb. Example: Sky curls and reflected blue | 20 45 20 22 #112244 | 67 55 18 19 #235591 | 40 10 12 10 #223344";
    const reply = await turn(0, prompt, attempt === 0 ? study : null);
    try {
      return attempt === 0 ? assignments(reply, count) : readRows(reply, count);
    } catch {
      if (attempt === 0 && count > 5) {
        rebuilding();
        const parts = [];
        for (let i = 0; i < count; i += 5)
          parts.push(...(await assign(first + i, Math.min(5, count - i), 1)));
        return parts;
      }
      if (attempt < 2) return assign(first, count, attempt + 1);
      throw Error(
        "The coordinator could not produce valid assignments for " +
          roster +
          ". Try a different team model.",
      );
    }
  }
  return assign(0, team.length);
}
