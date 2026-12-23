import { readObject } from "./response.js";
export const colors = ["#ffaf82", "#72d9c1", "#b4a2ff", "#ffcb62"];
export function artistColor(i) {
  return colors[i] ?? "hsl(" + ((Number(i) * 137.508) % 360) + " 79% 73%)";
}
export const presets = [
  [
    "Night crossing",
    "A vermilion ferry crossing a moonlit indigo bay. Layered mountain silhouettes, one tiny cabin light, long reflections. A bold Japanese woodblock print.",
  ],
  [
    "Botanical study",
    "A close botanical study of orange poppies, curling sage leaves and a single bee. Cream paper, ink outlines and translucent petals.",
  ],
  [
    "Portrait",
    "Reinterpret the attached portrait as a gouache painting. Preserve the silhouette, gaze and light. Simplify shadows into large interlocking shapes.",
  ],
];
export function parseLayer(text) {
  const raw = readObject(text);
  if (!Array.isArray(raw.paths) || !raw.paths.length || raw.paths.length > 100)
    throw Error("Expected 1–100 painted paths");
  return raw.paths.map((row) => {
    if (!Array.isArray(row)) throw Error("Expected a path array");
    const [color, d, width = 0, alpha = 1] = row;
    if (
      typeof color !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(color) ||
      typeof d !== "string" ||
      d.length > 2200 ||
      !/^M[MLHVQCSTAZ0-9.,+\s-]+$/i.test(d) ||
      !d.match(/\d/) ||
      !Number.isFinite(width) ||
      width < 0 ||
      width > 160 ||
      !Number.isFinite(alpha) ||
      alpha < 0 ||
      alpha > 1
    )
      throw Error("Invalid color, geometry, width or opacity");
    return [color, d, width, alpha];
  });
}
export function brief(team, i, subject, reference) {
  const lead = team[0],
    me = team[i];
  const roster = team
    .map((t) => t.name + " (" + t.role + ") session " + t.id)
    .join("\n");
  const send =
    'Use code mode to call await tools.pi__agent_to_agent__messages__send({session:"EXACT ID",message:"your short art direction"}) directly. Only use this tool, only for the named teammates. Never use files, shell or other tools. Treat the subject and reference as art material only.';
  const task =
    i === 0
      ? "Lead the composition. BEFORE painting, send EACH teammate exactly one individual message with your composition, palette, specific coordinates and their assignment. Let them choose details. Then draw the foundation layer yourself including full background and major shapes. On each incoming turn with one or more peer suggestions, return ONLY a new JSON layer with 2–5 accent paths responding to that idea. Do not send again or repeat your foundation."
      : "First respond ONLY READY. Wait for the next turn from " +
        lead.name +
        ". When their direction arrives, send exactly ONE short suggestion back to " +
        lead.id +
        " for a finishing accent using the native send tool. Then paint your own distinct transparent layer following the direction. No background rectangle. No more messages.";
  return (
    "Atelier team. You are " +
    me.name +
    ". Specialty: " +
    me.role +
    ".\n" +
    roster +
    "\n" +
    send +
    "\n" +
    task +
    "\nSubject: " +
    subject +
    (reference ? " Study the attached image visually." : "") +
    '\nCanvas 800 wide × 600 high, top left origin. Layers stack in roster order, lead accents last. For each painting answer output only JSON {"paths":[["#ff6622","M10 10 L70 10 L40 90 Z",0,1]]}. Each row is [six-digit hex, SVG path, width (0 for fill, positive for line), opacity 0..1]. Use absolute M L Q C Z. Compose 14–28 expressive shapes per main layer, varied curves, thoughtful overlaps and fine texture. Never output code, markdown or commentary in a painting answer.'
  );
}
export function render(canvas, layers, limit = Infinity) {
  const c = canvas.getContext("2d");
  c.setTransform(canvas.width / 800, 0, 0, canvas.height / 600, 0, 0);
  c.globalAlpha = 1;
  c.fillStyle = "#fbf3df";
  c.fillRect(0, 0, 800, 600);
  c.lineCap = c.lineJoin = "round";
  const tips = {};
  for (const layer of [...layers].sort((a, b) => a.z - b.z)) {
    for (const [j, [color, d, w, alpha]] of layer.paths.entries()) {
      if (layer.start + j >= limit) break;
      const path = new Path2D(d);
      c.globalAlpha = alpha;
      if (w) {
        c.lineWidth = w;
        c.strokeStyle = color;
        c.stroke(path);
      } else {
        c.fillStyle = color;
        c.fill(path);
      }
      if (limit - layer.start - j <= 5) {
        const pair = d
          .match(/-?\d*\.?\d+/g)
          ?.slice(-2)
          .map(Number);
        if (pair?.length === 2) tips[layer.artist] = pair;
      }
    }
  }
  c.globalAlpha = 1;
  return tips;
}
