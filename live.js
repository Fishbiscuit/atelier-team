import { distribute, marks } from "./subjects.js";
import { instructions, passes, sampler, dab } from "./oil.js";
import { artistColor } from "./art.js";
export async function studio(
  blob,
  canvas,
  artists,
  signal,
  update,
  tasks,
  style,
) {
  const image = await createImageBitmap(blob);
  const w = (canvas.width = Math.round(
    (1600 * image.width) / Math.max(image.width, image.height),
  ));
  const h = (canvas.height = Math.round(
    (1600 * image.height) / Math.max(image.width, image.height),
  ));
  const temp = document.createElement("canvas");
  temp.width = w;
  temp.height = h;
  const input = temp.getContext("2d");
  input.drawImage(image, 0, 0, w, h);
  image.close();
  const sample = sampler(input.getImageData(0, 0, w, h).data, w, h);
  const c = canvas.getContext("2d");
  c.fillStyle = "#f6eedc";
  c.fillRect(0, 0, w, h);
  const lanes = artists.map(() => ({ queue: [], count: 0 })),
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
  function draw(tips) {
    g.fillStyle = "#151715";
    g.fillRect(0, 0, 1440, 1080);
    g.drawImage(canvas, ox, oy, w * scale, h * scale);
    g.font = "italic 32px Georgia";
    g.fillStyle = "#ffe6c9";
    g.fillText("Atelier Team   /   " + style, ox, 39);
    g.font = "20px system-ui";
    g.textAlign = "right";
    g.fillText(timeline.length.toLocaleString() + " strokes", 1440 - ox, 37);
    g.textAlign = "left";
    lanes.forEach((lane, i) => {
      const label = lanes.length > 12 ? String(i + 1) : artists[i].name,
        accent = artistColor(i),
        x = ox + (i * w * scale) / lanes.length;
      if (lanes.length > 8 && lanes.length <= 12) {
        const left = ox + ((i % 6) * w * scale) / 6;
        g.fillStyle = accent;
        g.font = "bold 23px system-ui";
        g.fillText(
          label + "  " + lane.count.toLocaleString(),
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
        g.fillText(lane.count.toLocaleString() + " strokes", x, 1057);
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
  let playing = false,
    frame = 0,
    steps = 0;
  const tick = () => {
    if (!playing) {
      if (!lanes.every((l) => l.queue.length)) return;
      const pass = lanes[0].queue[0].pass;
      const groups = distribute(sample, w, h, tasks, pass, style);
      steps = Math.min([166, 231, 420][pass], ...groups.map((g) => g.length));
      if (!steps) {
        for (const l of lanes)
          l.queue
            .shift()
            .reject(
              Error(
                "One assignment covered no paint. Try a more distinct subject.",
              ),
            );
        return;
      }
      lanes.forEach((lane, i) => {
        const job = lane.queue[0];
        job.gen = marks(groups[i], job.zones, i, pass, style);
        job.size = groups[i].length;
      });
      frame = 0;
      playing = true;
    }
    if (signal.aborted) return;
    const pass = lanes[0].queue[0]?.pass;
    const tips = {},
      now = performance.now();
    for (const [i, lane] of lanes.entries()) {
      const job = lane.queue[0];
      if (!job) continue;
      if (!active) {
        active = true;
        if (recorder) recorder.start(1000);
      }
      const amount =
        Math.floor(((frame + 1) * job.size) / steps) -
        Math.floor((frame * job.size) / steps);
      for (let k = 0; k < amount; k++) {
        const next = job.gen.next();
        const d = next.value;
        dab(c, d);
        timeline.push(d);
        lane.count++;
        tips[i] = [(800 * d[0]) / w, (600 * d[1]) / h];
      }
    }
    frame++;
    if (frame === steps) {
      for (const lane of lanes) lane.queue.shift().resolve();
    }
    if (lanes.every((l) => !l.queue.length)) {
      playing = false;
      update({
        total: timeline.length,
        tips: {},
        counts: lanes.map((l) => l.count),
        overlap,
        all,
      });
    }
    if (Object.keys(tips).length) {
      if (Object.keys(tips).length > 1) overlap++;
      if (Object.keys(tips).length === artists.length) all++;
      frames.push({ end: timeline.length, tips });
      draw(tips);
      if (playing && now - last > 32) {
        last = now;
        update({
          total: timeline.length,
          tips,
          phase: passes[pass],
          counts: lanes.map((l) => l.count),
          overlap,
          all,
        });
      }
    }
  };
  timer = setInterval(tick, 40);
  const stop = () => {
    clearInterval(timer);
    if (recorder?.state === "recording") recorder.stop();
    else stream?.getTracks().forEach((t) => t.stop());
  };
  signal.addEventListener("abort", stop, { once: true });
  return {
    note(title, content) {
      if (!active || playing || lanes.length <= 8) return;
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
      return new Promise((resolve, reject) => {
        const abort = () => reject(signal.reason);
        signal.addEventListener("abort", abort, { once: true });
        lanes[i].queue.push({
          pass,
          zones,
          reject,
          resolve() {
            signal.removeEventListener("abort", abort);
            resolve();
          },
        });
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
      signal.removeEventListener("abort", stop);
      return { video: active ? await video : null, timeline, frames, w, h };
    },
    stop,
  };
}
