import { readObject } from "./response.js";
// The reference lives only in the sampler. The painting starts on blank linen.
export const passes = ["Block in", "Model forms", "Detail"];
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export function instructions(text) {
  const plan = readObject(text);
  if (
    !Array.isArray(plan.zones) ||
    !plan.zones.length ||
    plan.zones.length > 12
  )
    throw Error("Expected a brush plan with 1–12 zones.");
  return plan.zones
    .map((row) => {
      if (
        !Array.isArray(row) ||
        row.length !== 7 ||
        !row.every(Number.isFinite)
      )
        throw Error("Invalid brush zone");
      const [y, angle, length, bend, flow, light, rough] = row;
      return [
        clamp(y, 0, 100),
        (angle * Math.PI) / 180,
        clamp(length, 0.6, 1.7),
        clamp(bend, -0.45, 0.45),
        clamp(flow, 0, 1),
        clamp(light, -10, 10),
        clamp(rough, 0, 1),
      ];
    })
    .sort((a, b) => a[0] - b[0]);
}
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function sampler(data, w, h) {
  const gray = new Float32Array(w * h);
  for (let i = 0; i < gray.length; i++)
    gray[i] =
      data[i * 4] * 0.25 + data[i * 4 + 1] * 0.55 + data[i * 4 + 2] * 0.2;
  const index = (x, y) =>
    clamp(Math.round(y), 0, h - 1) * w + clamp(Math.round(x), 0, w - 1);
  const lum = (x, y) => gray[index(x, y)];
  return function sample(x, y, s) {
    let xx = 0,
      xy = 0,
      yy = 0,
      r = 0,
      g = 0,
      b = 0;
    // Aggregate local gradients into a tangent along the painted form.
    for (let j = -1; j <= 1; j++)
      for (let k = -1; k <= 1; k++) {
        const u = x + j * s,
          v = y + k * s,
          i = index(u, v) * 4;
        const a = lum(u + s, v) - lum(u - s, v),
          d = lum(u, v + s) - lum(u, v - s);
        xx += a * a;
        xy += a * d;
        yy += d * d;
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
      }
    return [
      r / 9,
      g / 9,
      b / 9,
      0.5 * Math.atan2(2 * xy, xx - yy) + Math.PI / 2,
      Math.hypot(xx - yy, 2 * xy) / (xx + yy + 1),
      clamp((Math.sqrt((xx + yy) / 9) - 12) / 50, 0, 1),
    ];
  };
}
export function dab(
  c,
  [
    x,
    y,
    a,
    l,
    w,
    bend,
    r,
    g,
    b,
    grain,
    j,
    pass,
    glaze = 1,
    texture = 1,
    shape = 0,
  ],
) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  const ink = (d) =>
    "rgb(" +
    Math.round(r + d) +
    " " +
    Math.round(g + d) +
    " " +
    Math.round(b + d) +
    ")";
  c.globalAlpha = [0.95, 0.93, 0.86][pass] * glaze;
  c.fillStyle = ink(0);
  c.beginPath();
  if (shape === 1) {
    c.moveTo(-l * 0.52, -w * 0.4);
    c.lineTo(l * 0.36, -w * 0.6);
    c.lineTo(l * 0.5, w * 0.41);
    c.lineTo(-l * 0.34, w * 0.56);
    c.closePath();
    c.fill();
    c.restore();
    return;
  }
  if (shape === 2) {
    c.ellipse(0, 0, w * (0.4 + 0.14 * j), w * 0.43, 0, 0, Math.PI * 2);
    c.fillStyle = ink((j - 0.5) * 54);
    c.fill();
    c.restore();
    return;
  }
  c.moveTo(-l * 0.53, 0);
  c.quadraticCurveTo(-l * 0.28, bend - w * 0.92, l * 0.44, -w * 0.29);
  c.lineTo(l * 0.54, w * 0.12);
  c.quadraticCurveTo(l * 0.03, bend + w * 0.98, -l * 0.49, w * 0.28);
  c.closePath();
  c.fill();
  c.lineWidth = Math.max(0.55, w * 0.087);
  c.globalAlpha = Math.min(0.9, (0.23 + grain * 0.26) * texture);
  for (let k = 0; k < 3; k++) {
    const v = (k - 1) * w * 0.23;
    c.strokeStyle = ink(k === 1 ? -31 : 28);
    c.beginPath();
    c.moveTo(-l * (0.47 - j * 0.12), v * 0.67);
    c.quadraticCurveTo(
      -l * 0.06,
      bend + v * 1.45,
      l * (0.34 + j * 0.15),
      v * 0.65,
    );
    c.stroke();
  }
  c.restore();
}
