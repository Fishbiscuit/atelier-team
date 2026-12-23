import { drawSketch } from "./composition.js";
import { cursor } from "./sketch.js";
import { distribute, marks } from "./subjects.js";
import { instructions, passes, sampler, dab } from "./oil.js";
import { artistColor } from "./art.js";
export async function studio(
  blob,
  canvas,
  artists,
  signal,
  update,
  style,
  show,
) {
  let width = 800, height = 600;
  if (blob) {
    const image = await createImageBitmap(blob);
    const ratio = 800 / Math.max(image.width, image.height);
    width = Math.max(1, Math.round(image.width * ratio));
    height = Math.max(1, Math.round(image.height * ratio));
    image.close();
  }
  signal.throwIfAborted();
  const w = canvas.width = width * 2, h = canvas.height = height * 2;
  let sample, tasks, groups, currentPass = -1, steps, stopped = false;
  const draft = document.createElement("canvas");
  let plan = { top: "#fbf4e4", bottom: "#e8dec9" }, ground;
  const previews = artists.map(() => ({ count: 0, last: 0 }));
  let dirty = false, drain, drawing = true;
  const sketchTips = {};
  function reveal(now) {
    let changed = dirty;
    dirty = false;
    const together = previews.every(p => p.layer);
    previews.forEach((entry, i) => {
      // Show first lines immediately, keeping the bulk of each sketch for the team.
      if (entry.final && !together && !drain && entry.count >= 2) return;
      if (!entry.layer || entry.count >= entry.layer.paths.length) return;
      if (now - entry.last < 84) return;
      entry.last = now;
      entry.count++;
      const { paths, lights } = entry.layer;
      const tip = cursor(paths[entry.count - 1], width, height);
      if (tip) sketchTips[i] = tip;
      artists[i].sketch = {
        paths: paths.slice(0, entry.count),
        lights: entry.count === paths.length ? lights : [],
      };
      changed = true;
    });
    if (changed) {
      drawSketch(draft, plan, artists.map(a => a.sketch).filter(Boolean), width, height, 1, ground);
      c.drawImage(draft, 0, 0, w, h);
      const counts = previews.map(p => p.count);
      const paths = counts.reduce((x,y) => x + y, 0);
      if (paths) {
        begin();
        draw(sketchTips, paths);
      }
      update({ total: 0, paths, tips: { ...sketchTips }, phase: "Sketching" });
      show();
    }
    if (drain && previews.every(p => !p.layer || p.count === p.layer.paths.length)) {
      update({total: 0, paths: previews.reduce((n,p) => n + p.count, 0), tips: {}});
      drain.resolve();
      drain = null;
    }
  }
  function begin() {
    if (active) return;
    active = true;
    try { recorder?.start(1000); }
    catch { stream?.getTracks().forEach(t => t.stop()); recorder = null; }
  }
  const c = canvas.getContext("2d");
  c.fillStyle = "#f6eedc";
  c.fillRect(0, 0, w, h);
  const lanes = artists.map(() => ({ job: null, count: 0 })),
    timeline = [],
    frames = [];
  const out = document.createElement("canvas");
  out.width = 1440;
  out.height = 1080;
  const g = out.getContext("2d"),
    scale = Math.min(1380 / w, 934 / h),
    ox = (1440 - scale * w) / 2,
    oy = 56 + (934 - scale * h) / 2;
  let recorder,
    stream,
    last = 0,
    timer,
    active = false,
    overlap = 0,
    all = 0;
  const chunks = [];
  const video = new Promise((resolve) => {
    try {
      stream = out.captureStream(24);
      recorder = new MediaRecorder(stream, { videoBitsPerSecond: 7200000 });
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        resolve(new Blob(chunks, { type: recorder.mimeType }));
      };
      recorder.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  function draw(tips, paths = 0) {
    g.fillStyle = "#151715";
    g.fillRect(0, 0, 1440, 1080);
    g.drawImage(canvas, ox, oy, w * scale, h * scale);
    g.font = "italic 32px Georgia";
    g.fillStyle = "#ffe6c9";
    g.fillText("Atelier Team   /   " + style, ox, 39);
    g.font = "20px system-ui";
    g.textAlign = "right";
    g.fillText(paths ? paths + " sketch paths" : timeline.length.toLocaleString() + " strokes", 1440 - ox, 37);
    g.textAlign = "left";
    lanes.forEach((lane, i) => {
      const count = paths ? previews[i].count : lane.count;
      const label = lanes.length > 12 ? String(i + 1) : artists[i].name,
        accent = artistColor(i),
        x = ox + (i * w * scale) / lanes.length;
      if (lanes.length > 8 && lanes.length <= 12) {
        const left = ox + ((i % 6) * w * scale) / 6;
        g.fillStyle = accent;
        g.font = "bold 23px system-ui";
        g.fillText(
          label + "  " + count.toLocaleString(),
          left,
          1022 + Math.floor(i / 6) * 36,
          (w * scale) / 6 - 9,
        );
      } else if (lanes.length > 12) {
        if (i === 0) {
          g.fillStyle = "#ffe6c9";
          g.font = "bold 25px system-ui";
          g.fillText(
            lanes.length + " artists · " + all + " shared frames",
            ox,
            1040,
          );
        }
      } else {
        g.fillStyle = accent;
        g.font = "bold 24px system-ui";
        g.fillText(label, x, 1028, (w * scale) / lanes.length - 12);
        g.fillStyle = "#dedacf";
        g.font = "19px system-ui";
        g.fillText(count.toLocaleString() + (paths ? " paths" : " strokes"), x, 1057);
      }
      if (!tips[i]) return;
      const [u, v] = tips[i],
        px = ox + (u * w * scale) / 800,
        py = oy + (v * h * scale) / 600;
      g.font = "bold 21px system-ui";
      const width = Math.min(175, g.measureText(label).width + 26);
      g.save();
      g.translate(px, py);
      const zoom = Math.min(
        1.55,
        Math.max(0.55, 3.7 / Math.sqrt(lanes.length)),
      );
      g.scale(zoom, zoom);
      g.fillStyle = accent;
      g.strokeStyle = "#171717";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(11, 32);
      g.lineTo(17, 18);
      g.lineTo(32, 12);
      g.closePath();
      g.fill();
      g.stroke();
      const dx = px + zoom * (width + 16) > 1440 ? -width : 15;
      g.beginPath();
      g.roundRect(dx, 20, width, 34, 9);
      g.fill();
      g.stroke();
      g.fillStyle = "#141414";
      g.fillText(label, dx + 13, 44, width - 22);
      g.restore();
    });
  }
  function tick() {
    if (stopped || signal.aborted) return;
    const now = performance.now();
    if (drawing) return reveal(now);
    if (!groups) return;
    const tips = {};
    if (!lanes.every(l => l.job)) return;
    for (const [i, lane] of lanes.entries()) {
      const job = lane.job;
      if (!job || job.done) continue;
      job.frame++;
      const target = job.frame >= steps ? job.size : Math.floor(job.frame * job.size / steps);
      while (job.painted < target) {
        const d = job.gen.next().value;
        dab(c, d);
        timeline.push(d);
        job.painted++;
        lane.count++;
        tips[i] = [(800 * d[0]) / w, (600 * d[1]) / h];
      }
      if (job.painted === job.size) job.done = true;
    }
    const n = Object.keys(tips).length;
    if (!n) return;
    if (n > 1) overlap++;
    if (n === artists.length) all++;
    frames.push({ end: timeline.length, tips });
    begin();
    draw(tips);
    const complete = lanes.every(l => l.job?.done);
    if (complete || now - last > 32) {
      last = now;
      update({ total: timeline.length, tips: complete ? {} : tips,
        phase: passes[currentPass], counts: lanes.map(l => l.count), overlap, all });
    }
    if (complete) {
      groups = null;
      for (const lane of lanes) {
        lane.job.resolve();
        lane.job = null;
      }
    }
  }
  const stop = (reason = signal.reason || Error("Studio stopped")) => {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    signal.removeEventListener("abort", abort);
    drain?.reject(reason);
    for (const lane of lanes) lane.job?.reject(reason);
    if (recorder?.state === "recording") recorder.stop();
    else stream?.getTracks().forEach(t => t.stop());
  };
  const abort = () => stop(signal.reason);
  signal.addEventListener("abort", abort, { once: true });
  timer = setInterval(() => {
    try { tick(); } catch (error) { stop(error); }
  }, 40);
  return {
    width, height,
    offer(i, layer, final = false) {
      if (stopped || !drawing) return;
      const entry = previews[i];
      if (!final && entry.layer?.paths.length >= layer.paths.length) return;
      entry.layer = layer;
      entry.final = final;
      if (final && entry.count >= layer.paths.length) {
        entry.count = layer.paths.length;
        artists[i].sketch = layer;
        dirty = true;
      }
    },
    flush() {
      if (stopped) return Promise.reject(signal.reason || Error("Sketch stopped"));
      return new Promise((resolve, reject) => { drain = { resolve, reject }; });
    },
    refine(nextPlan) {
      ground = document.createElement("canvas");
      ground.width = width;
      ground.height = height;
      ground.getContext("2d").drawImage(canvas, 0, 0, width, height);
      plan = nextPlan;
      update({ total: 0, tips: {} });
      previews.forEach((entry, i) => {
        entry.layer = null;
        entry.count = 0;
        delete artists[i].sketch;
        delete sketchTips[i];
      });
    },
    async prepare(study, assignments) {
      const image = await createImageBitmap(study);
      const temp = document.createElement("canvas");
      temp.width = w;
      temp.height = h;
      const input = temp.getContext("2d");
      input.drawImage(image, 0, 0, w, h);
      image.close();
      signal.throwIfAborted();
      sample = sampler(input.getImageData(0, 0, w, h).data, w, h);
      tasks = assignments;
      drawing = false;
      // Leave the artists' actual sketch on the canvas under the first glaze.
      c.fillStyle = "rgba(246,238,220,0.54)";
      c.fillRect(0, 0, w, h);
      update({ total: 0, tips: {} });
    },
    note(title, content) {
      if (!active || groups || lanes.length <= 8) return;
      draw({});
      g.fillStyle = "#151715";
      g.fillRect(0, 995, 1440, 85);
      g.fillStyle = "#ffaf82";
      g.font = "bold 23px system-ui";
      g.fillText(title, ox, 1023, 1440 - 2 * ox);
      g.fillStyle = "#fff5da";
      g.font = "24px system-ui";
      g.fillText(content, ox, 1060, 1440 - 2 * ox);
    },
    enqueue(i, pass, text) {
      const zones = instructions(text);
      if (stopped) throw signal.reason || Error("Painting stopped");
      if (!groups) {
        currentPass = pass;
        groups = distribute(sample, w, h, tasks, pass, style);
        steps = Math.min([166, 231, 420][pass], ...groups.map(g => g.length));
        if (!steps) throw Error("One assignment covered no paint. Try a more distinct subject.");
      }
      if (pass !== currentPass || lanes[i].job) throw Error("Unexpected brush pass");
      return new Promise((resolve, reject) => {
        lanes[i].job = { resolve, reject, frame: 0, painted: 0,
          size: groups[i].length, gen: marks(groups[i], zones, i, pass, style) };
      });
    },
    snapshot() {
      return new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.87),
      );
    },
    async finish() {
      draw({});
      update({
        total: timeline.length,
        tips: {},
        counts: lanes.map((l) => l.count),
        overlap,
        all,
      });
      if (active) await new Promise((r) => setTimeout(r, 850));
      stop();

      return { video: active && recorder ? await video : null, timeline, frames, w, h };
    },
    stop,
  };
}
