import { drawSketch, readyLayers } from "./composition.js";
import { CodingApp } from "@earendil-works/pi-roam/v1/coding";
import { Director } from "./director.tsx";
import { scream, pearlHill } from "./demos.js";
import { night, lisa } from "./masters.js";
import { styles as paints } from "./subjects.js";
import { starry } from "./study.js";
import {
  defineFacet,
  PI_WORKSPACE,
  Translations,
} from "@earendil-works/pi-roam/v1";
import {
  appView,
  GroupIcon,
  homePath,
  useHost,
  useLinks,
  useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { homePart } from "@earendil-works/pi-roam/v1/web/home";
import { THINKING_LEVELS } from "@earendil-works/pi-roam/v1/harness";
import { useSessionModels } from "@earendil-works/pi-roam/v1/web/providers";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { p } from "./plugin.ts";
import { paint, proposeChange } from "./team.js";
import {
  extraArtist,
  allowedModel,
  defaultModel,
  sessionModel,
} from "./roster.js";
import { colors, artistColor, presets, render } from "./art.js";
import { paintOil } from "./oil-team.js";
import { studio } from "./live.js";
const singapore = {
  title: "Singapore Town from Pearl’s Hill Looking East",
  source: "Wikimedia Commons",
  artist: "John Turnbull Thomson",
  date: "c. 1845",
  url: "https://commons.wikimedia.org/wiki/File:John_Turnbull_Thomson_-_Singapore_Town_from_Pearl%27s_Hill_Looking_East.jpg",
  jpeg: pearlHill,
  match: /singapore town|pearl['’]?s? hill|turnbull thomson/i,
};
const references = [
  singapore,
  {
    title: "The Scream",
    source: "Wikimedia Commons",
    url: "https://commons.wikimedia.org/wiki/File:Edvard_Munch_-_The_Scream.jpg",
    artist: "Edvard Munch",
    jpeg: scream,
    match: /the scream|munch/i,
  },
  {
    title: "The Night Watch",
    source: "Wikimedia Commons",
    url: "https://commons.wikimedia.org/wiki/File:Rembrandt_-_Nachtwacht_-_SK-C-5.jpg",
    artist: "Rembrandt",
    jpeg: night,
    match: /night[ -]?watch|nachtwacht|rembrandt/i,
  },
  {
    title: "The Starry Night",
    source: "Wikimedia Commons",
    url: "https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg",
    artist: "Vincent van Gogh",
    jpeg: starry,
    match: /starry night|van gogh/i,
  },
  {
    title: "Mona Lisa",
    source: "Wikimedia Commons",
    url: "https://commons.wikimedia.org/wiki/File:Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg",
    artist: "Leonardo da Vinci",
    jpeg: lisa,
    match: /mona lisa|gioconda|da vinci/i,
  },
];
const demos = [
  "The Scream",
  "The Starry Night",
  "Mona Lisa",
  singapore.title,
].map((title) => references.find((g) => g.title === title));
const messages = p.messages({ en: { title: "Atelier Team" } });
function Tile({ onTile }) {
  useLayoutEffect(() => {
    onTile({
      title: "Atelier Team",
      path: homePath([], p.app("studio")),
      glyph: {
        columns: 5,
        cells: [
          [0, 4, "coral"],
          [1, 3, "coral"],
          [2, 2, "yellow"],
          [3, 1, "cyan"],
          [4, 0, "cyan"],
          [4, 2, "yellow"],
          [2, 4, "cyan"],
        ],
      },
    });
  }, [onTile]);
  return null;
}
import styles from "./studio.module.css";
const defaults = ["Siena", "Arno", "Luca", "Iris"].map((name, i) => ({
  name,
  role: [
    "Composition & light",
    "Subject & silhouette",
    "Texture & detail",
    "Highlights",
  ][i],
  choice: "",
}));
function LayerThumbnail({ layer, layout }) {
  const canvas = useRef(null);
  useLayoutEffect(() => {
    drawSketch(
      canvas.current,
      { top: "#55554a", bottom: "#373833" },
      [layer],
      layout.width,
      layout.height,
      0.22,
    );
  }, [layer, layout]);
  return <canvas ref={canvas} aria-label="Individual sketch" />;
}
function SketchPreview({ team }) {
  const preview = useRef(null);
  const [start] = useState(() => Date.now());
  const [seconds, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(
      () => tick(Math.floor((Date.now() - start) / 1000)),
      1000,
    );
    return () => clearInterval(timer);
  }, [start]);
  const layout = team[0].layout;
  const done = team.filter((a) => a.sketch).length;
  const planning = layout && done < team.length;
  const ready = team.filter((a) => a.status.startsWith("Ready")).length;
  useLayoutEffect(() => {
    if (done && layout)
      drawSketch(
        preview.current,
        layout.plan,
        readyLayers(team),
        layout.width,
        layout.height,
      );
  }, [done, layout]);
  const label = planning
    ? done + " of " + team.length + " sketches ready"
    : ready
      ? ready + " of " + team.length + " brushes ready"
      : team[0].status;
  return (
    <div className={styles.waiting}>
      {done > 0 && <canvas aria-label="Combined draft" ref={preview} />}
      <div className={done ? styles.sketchCaption : styles.sketchCenter}>
        <span role="status">{label}</span>
        <small>
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}{" "}
          elapsed ·{" "}
          {planning
            ? "Layers appear as artists finish"
            : done
              ? "Draft · preparing live brushes"
              : "Preparing the shared canvas"}
        </small>
      </div>
    </div>
  );
}
function save(blob, name) {
  if (!blob) return;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
async function study(file) {
  if (
    !file ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 12000000
  )
    throw Error("Choose a JPEG, PNG or WebP under 12 MB.");
  const img = await createImageBitmap(file);
  const c = document.createElement("canvas"),
    ratio = Math.min(1, 1200 / Math.max(img.width, img.height));
  c.width = Math.max(1, img.width * ratio);
  c.height = Math.max(1, img.height * ratio);
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return new Promise((resolve, reject) =>
    c.toBlob(
      (b) => (b ? resolve(b) : reject(Error("Image conversion failed"))),
      "image/jpeg",
      0.9,
    ),
  );
}
const changeExamples = [
  [
    "Charcoal",
    "Add a Charcoal style with soft shadows and visible paper highlights. Keep Oil as the default and leave the other styles unchanged.",
  ],
  [
    "Larger cursors",
    "Make the artists’ cursor labels 25% larger on the live canvas. Keep them inside the canvas and out of saved PNGs.",
  ],
  [
    "Team preset",
    "Add a four-artist Landscape preset with roles for sky, terrain, water and light. Keep the current team as the default.",
  ],
];
function Customize({ host, model, busy, wait }) {
  const modal = useRef(null);
  const links = useLinks();
  const [request, write] = useState(""),
    [workspace, openReview] = useState(null),
    [error, fail] = useState("");
  async function submit() {
    if (!model || !request.trim() || busy) return;
    wait(true);
    fail("");
    try {
      openReview(await proposeChange(host, model, request));
    } catch (e) {
      fail(
        e.message ||
          "Could not start Pi Coding. Check the Coding app before retrying.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button
        className={styles.configure}
        disabled={busy}
        onClick={() => modal.current.showModal()}
      >
        Customize
      </button>
      <dialog
        ref={modal}
        className={styles.customize}
        aria-label="Customize with Pi"
      >
        <div className={styles.row}>
          <h2>Customize with Pi</h2>
          <button
            aria-label="Close setup"
            onClick={() => modal.current.close()}
          >
            ×
          </button>
        </div>
        <p>
          Changes here affect <strong>everyone on this installation</strong>.
          For one painting, choose a style, model or team in the studio.
        </p>
        <label htmlFor="atelier-request">
          <strong>Describe one change</strong>
        </label>
        <small>
          Say what should stay the same. Leave out passwords, API keys and
          private data.
        </small>
        {!workspace && (
          <div className={styles.choices} aria-label="Example requests">
            {changeExamples.map(([label, text]) => (
              <button
                key={label}
                disabled={
                  busy ||
                  (!!request.trim() &&
                    !changeExamples.some(([, example]) => example === request))
                }
                title={text}
                aria-pressed={request === text}
                onClick={() => write(text)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <textarea
          id="atelier-request"
          disabled={busy || !!workspace}
          aria-label="Plugin change"
          placeholder="Choose an example or describe your idea…"
          rows={4}
          maxLength={3000}
          value={request}
          onChange={(e) => write(e.target.value)}
        />
        <small>
          Private Coding session ·{" "}
          {model
            ? model.model + " · " + model.thinking
            : "Select a team model first"}
        </small>
        <p>
          Pi has its usual Coding permissions. We ask it to show the changes
          before editing and ask again before reloading.
        </p>
        <details>
          <summary>What should I check before approving?</summary>
          <ol>
            <li>
              Read the proposed changes in Pi Coding. Ask Pi to explain any
              unfamiliar files or changes outside Atelier.
            </li>
            <li>
              Question new permissions, downloads, external services or extra
              model calls. Ask for a smaller change if needed.
            </li>
            <li>
              After editing, check the test results and ask how to undo the
              change. Save your paintings before approving a reload.
            </li>
          </ol>
        </details>
        {error && <p role="alert">{error}</p>}
        {workspace ? (
          <div className={styles.row}>
            <a
              href={links.href(
                { kind: "workspace", workspace },
                { kind: "app", app: CodingApp, piece: [] },
              )}
            >
              Review in Pi Coding ↗
            </a>
            <button
              onClick={() => {
                openReview(null);
                write("");
              }}
            >
              New request
            </button>
          </div>
        ) : (
          <button
            className={styles.primary}
            disabled={!request.trim() || !model || busy}
            onClick={submit}
          >
            {busy ? "Opening session…" : "Request a proposal"}
          </button>
        )}
      </dialog>
    </>
  );
}
function Studio() {
  const host = useHost(),
    root = useWorkspace(PI_WORKSPACE, ["info"]),
    models = useSessionModels(
      root.kind === "ready" ? root.held.data.info.workspace : undefined,
      "new",
    );
  const options =
    models.kind === "ready"
      ? models.rows.flatMap((r) =>
          r.models
            .filter((m) => allowedModel(m.model))
            .map((m) => ({
              label: m.name + " · " + r.name,
              key: r.provider + "/" + m.model,
              reasoning: m.reasoning,
              model: {
                provider: r.provider,
                model: m.model,
              },
            })),
        )
      : [];
  const [picked, pick] = useState(0),
    [chat, talk] = useState(false);
  const [subject, edit] = useState(""),
    [people, set] = useState(defaults.slice(0, 2)),
    [ref, attach] = useState(null),
    [busy, wait] = useState(false);
  const [state, show] = useState(null),
    [error, fail] = useState(""),
    [running, run] = useState(false),
    [index, seek] = useState(0),
    [tips, point] = useState({}),
    [recording, record] = useState(false);
  const canvas = useRef(null),
    ctrl = useRef(null),
    movie = useRef(null);
  const lead = people[0].choice
    ? options.find((o) => o.key === people[0].choice)
    : defaultModel(options);
  const level = people[0].thinking || "medium";
  const choiceAt = (i) =>
    i && people[i].choice
      ? options.find((o) => o.key === people[i].choice)
      : lead;
  const sessionAt = (i) =>
    sessionModel(choiceAt(i), people[i].thinking || level, THINKING_LEVELS);
  const briefField = useRef(null);
  const change = (i, key, value) =>
    set(people.map((a, j) => (i === j ? { ...a, [key]: value } : a)));
  const [style, chooseStyle] = useState("Oil"),
    [ignore, skip] = useState(""),
    [marks, display] = useState(null),
    [result, finish] = useState(null);
  const live = style !== "Vector";
  const candidate =
    !ref &&
    ignore !== subject &&
    references.find((g) => g.jpeg && g.match.test(subject));
  const selectSubject = (t) => {
    edit(t);
    skip("");
    if (ref?.master && !t.trim()) attach(null);
  };
  const savedArtists = useRef([]);
  const resize = (n) => {
    if (!Number.isInteger(n) || n < 2 || (!live && n > 4)) return;
    people.forEach((a, i) => (savedArtists.current[i] = a));
    const next = people.slice(0, n);
    for (let i = next.length; i < n; i++)
      next.push(savedArtists.current[i] ?? defaults[i] ?? extraArtist(i));
    set(next);
    pick(Math.min(picked, n - 1));
  };
  const confirmStudy = (g) =>
    attach({
      name: g.title,
      master: g,
      blob: new Blob([Uint8Array.from(atob(g.jpeg), (v) => v.charCodeAt(0))], {
        type: "image/jpeg",
      }),
    });
  const modelPicker = (i) => (
    <div className={styles.modelControls}>
      <label>
        {i ? "Artist model" : "Team model"}
        <select
          aria-label={i ? "Model " + (i + 1) : "Team model"}
          value={i ? people[i].choice : lead?.key || ""}
          disabled={!options.length || busy}
          onChange={(e) => change(i, "choice", e.target.value)}
        >
          {i ? (
            <option value="">Use team model</option>
          ) : (
            !lead && (
              <option value="">
                {models.kind === "ready"
                  ? "Choose a Pi model"
                  : "Loading models…"}
              </option>
            )
          )}
          {options.map((o) => (
            <option key={o.key} value={o.key}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Thinking
        <select
          aria-label={i ? "Thinking for artist " + (i + 1) : "Team thinking"}
          disabled={busy || !choiceAt(i)?.reasoning}
          value={
            choiceAt(i)?.reasoning
              ? i
                ? people[i].thinking || ""
                : level
              : "off"
          }
          onChange={(e) => change(i, "thinking", e.target.value)}
        >
          {!choiceAt(i)?.reasoning ? (
            <option value="off">Off</option>
          ) : (
            <>
              {i > 0 && <option value="">Team · {level}</option>}
              {THINKING_LEVELS.map((t) => (
                <option key={t} value={t}>
                  {t === "xhigh"
                    ? "Extra high"
                    : t.charAt(0).toUpperCase() + t.slice(1)}
                </option>
              ))}
            </>
          )}
        </select>
      </label>
    </div>
  );
  const roster = (members, watching = false) => (
    <div className={styles.roster}>
      {members.map((a, i) => (
        <button
          type="button"
          key={i}
          aria-pressed={picked === i}
          onClick={() => pick(i)}
          title={a.assignment || a.role}
        >
          <i style={{ background: artistColor(i) }} />
          {watching && members.length > 8 ? i + 1 + " · " : ""}
          {a.name}
          {watching && (
            <small>
              {live && marks?.tips?.[i] ? marks.phase : a.status}
              {live && marks?.counts?.[i]
                ? " · " + marks.counts[i].toLocaleString()
                : ""}
            </small>
          )}
        </button>
      ))}
    </div>
  );
  const total = live ? marks?.total || 0 : state?.count || 0;
  useEffect(
    () => () => {
      ctrl.current?.abort();
      movie.current?.stop();
    },
    [],
  );
  useEffect(() => {
    if (!state || live) return;
    point(render(canvas.current, state.layers, index));
    if (index < total) {
      const timer = setTimeout(
        () => seek(index + 1),
        Math.min(220, 16000 / total),
      );
      return () => clearTimeout(timer);
    }
    if (movie.current) {
      const timer = setTimeout(() => movie.current?.stop(), 700);
      return () => clearTimeout(timer);
    }
  }, [index, state, recording]);
  async function start() {
    if (subject === presets[2][1] && !ref)
      return fail("Attach a portrait or write your own brief.");
    const artists = people.map((a, i) => ({
      ...a,
      name: a.name.trim(),
      model: sessionAt(i),
    }));
    if (
      (!subject.trim() && !ref) ||
      artists.some((a) => !a.name || !a.model) ||
      new Set(artists.map((a) => a.name.toLowerCase())).size !== artists.length
    )
      return fail("Choose a model, a subject and distinct artist names.");
    ctrl.current = new AbortController();
    talk(false);
    pick(0);
    run(true);
    fail("");
    seek(0);
    display(null);
    finish(null);
    let brush;
    try {
      const signal = ctrl.current.signal;
      const oilRun = async (...args) => {
        await paintOil(
          ...args,
          async (studyBlob, tasks) => {
            brush = await studio(
              studyBlob,
              canvas.current,
              artists,
              signal,
              display,
              tasks,
              style,
            );
            return brush;
          },
          style,
        );
        finish(await brush.finish());
      };
      await paint(
        host,
        artists,
        subject.trim() || "Reinterpret the attached reference.",
        ref?.blob,
        signal,
        show,
        live ? oilRun : undefined,
      );
    } catch (e) {
      fail(e.message || String(e));
    } finally {
      brush?.stop();
      ctrl.current = null;
      run(false);
    }
  }
  function film() {
    try {
      const stream = canvas.current.captureStream(24),
        rec = new MediaRecorder(stream),
        chunks = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        movie.current = null;
        record(false);
        save(
          new Blob(chunks, { type: rec.mimeType }),
          "atelier." + (rec.mimeType.includes("mp4") ? "mp4" : "webm"),
        );
      };
      rec.start();
      movie.current = rec;
      record(true);
      seek(0);
    } catch (e) {
      fail(
        "Video capture unavailable in this client. Try a browser with MediaRecorder.",
      );
    }
  }
  return (
    <div className={styles.atelier}>
      <main>
        <header>
          <h1>
            Atelier <i style={{ color: colors[0] }}>Team</i>
          </h1>
          {state ? (
            <small>
              {state.title} ·{" "}
              {running ? "Live" : error ? "Session ended" : "Session complete"}
            </small>
          ) : (
            <div className={styles.start}>
              <small>
                {busy
                  ? "Working…"
                  : !lead
                    ? "Waiting for a model"
                    : candidate
                      ? "Confirm your reference"
                      : !subject.trim() && !ref
                        ? "Pick a demo or add a brief"
                        : !live && people.length > 4
                          ? "Choose 2–4 artists"
                          : people.length + " artists · " + style}
              </small>
              <button
                className={styles.primary}
                disabled={
                  (!live && people.length > 4) ||
                  (!subject.trim() && !ref) ||
                  busy ||
                  !!candidate ||
                  !people.every((a) =>
                    options.some((o) => o.key === (a.choice || lead?.key)),
                  )
                }
                onClick={start}
              >
                Start painting ↗
              </button>
            </div>
          )}
        </header>
        {error && (
          <p role="alert" style={{ color: colors[0] }}>
            {error}
          </p>
        )}
        {!state ? (
          <div>
            <div className={styles.demoHeading}>
              <h2>Try a demo</h2>
              <Customize
                host={host}
                model={sessionAt(0)}
                busy={busy}
                wait={wait}
              />
            </div>
            <div className={styles.gallery}>
              {demos.map((g) => (
                <button
                  key={g.title}
                  disabled={busy}
                  aria-pressed={ref?.master === g}
                  onClick={() => {
                    selectSubject(g.title);
                    confirmStudy(g);
                  }}
                >
                  <img
                    alt=""
                    src={"data:image/jpeg;base64," + g.jpeg}
                    style={{
                      objectPosition:
                        g.jpeg === lisa
                          ? "50% 28%"
                          : g.jpeg === scream
                            ? "50% 58%"
                            : "center",
                    }}
                  />
                  <strong>
                    {g === singapore ? "Singapore from Pearl’s Hill" : g.title}
                  </strong>
                  <small>
                    {g.artist}
                    {g === singapore && " · c. 1845"}
                  </small>
                </button>
              ))}
            </div>
            <section className={styles.split}>
              <div>
                <div className={styles.briefHeading}>
                  <h2>Painting brief</h2>
                  <Director
                    host={host}
                    model={sessionAt(0)}
                    picker={modelPicker(0)}
                    subject={subject}
                    style={style}
                    reference={ref?.master?.title}
                    collection={references}
                    active={wait}
                    apply={(text) => {
                      edit(text);
                      skip("");
                      requestAnimationFrame(() =>
                        briefField.current?.focus({ preventScroll: true }),
                      );
                    }}
                    choose={async (item, signal) => {
                      if (item.jpeg) confirmStudy(item);
                      else {
                        let blob;
                        try {
                          const response = await fetch(item.image, {
                            signal: AbortSignal.any([
                              signal,
                              AbortSignal.timeout(18000),
                            ]),
                            credentials: "omit",
                            referrerPolicy: "no-referrer",
                          });
                          if (!response.ok) throw Error();
                          blob = await study(await response.blob());
                        } catch {
                          throw Error(
                            "Could not import this image. Try another match or upload your own copy.",
                          );
                        }
                        attach({ name: item.title, master: item, blob });
                      }
                      if (!subject.trim() || subject === ref?.name)
                        edit(item.title);
                    }}
                  />
                </div>
                <textarea
                  ref={briefField}
                  aria-label="Painting brief"
                  rows={2}
                  placeholder="Describe a scene or name a painting…"
                  maxLength={1500}
                  value={subject}
                  onChange={(e) => selectSubject(e.target.value)}
                />
                {candidate && (
                  <div className={styles.study}>
                    <img
                      alt={candidate.title}
                      src={"data:image/jpeg;base64," + candidate.jpeg}
                    />
                    <div>
                      <small>Did you mean this painting?</small>
                      <b>{candidate.title}</b> · {candidate.artist}
                      {candidate && (
                        <div className={styles.row}>
                          <button
                            className={styles.primary}
                            onClick={() => confirmStudy(candidate)}
                          >
                            Use this painting
                          </button>
                          <button onClick={() => skip(subject)}>
                            Paint from text
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                <h2>Style</h2>
                <div className={styles.choices}>
                  {[...Object.keys(paints), "Vector"].map((t) => (
                    <button
                      key={t}
                      aria-pressed={style === t}
                      onClick={() => chooseStyle(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {style === "Cubism" && (
                  <small className={styles.hint}>
                    Artists redraw the scene from multiple viewpoints before
                    painting. This adds a planning round.
                  </small>
                )}
                <label className={styles.upload}>
                  {!ref && <span>＋ Upload reference</span>}
                  <small>
                    Images go to each artist’s model and stay in the Pi
                    sessions.
                  </small>
                  <input
                    className={styles.file}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={busy}
                    hidden={!!ref}
                    key={ref?.name || "none"}
                    onChange={async (e) => {
                      const f = e.target.files[0];
                      if (!f) return;
                      wait(true);
                      fail("");
                      try {
                        attach({ name: f.name, blob: await study(f) });
                      } catch (e) {
                        attach(null);
                        fail(e.message);
                      } finally {
                        wait(false);
                      }
                    }}
                  />
                </label>
                {ref?.master && (
                  <small>
                    Reference ·{" "}
                    <a href={ref.master.url} target="_blank" rel="noreferrer">
                      {ref.master.title} ↗
                    </a>
                  </small>
                )}
                {ref && (
                  <button
                    onClick={() => {
                      skip(subject);
                      attach(null);
                    }}
                  >
                    Remove {ref.name}
                  </button>
                )}
              </div>
              <div>
                <div className={styles.teamHeading}>
                  <h2>Artists · {people.length}</h2>
                  <small>{people.length} Pi sessions</small>
                </div>
                <div className={styles.choices}>
                  {(live ? [2, 4, 8, 12, 18] : [2, 3, 4]).map((n) => (
                    <button
                      key={n}
                      aria-label={n + " artists"}
                      aria-pressed={people.length === n}
                      onClick={() => resize(n)}
                    >
                      {n}
                    </button>
                  ))}
                  <button
                    aria-label="Remove last artist"
                    disabled={
                      people.length <= 2 || (!live && people.length > 5)
                    }
                    onClick={() => resize(people.length - 1)}
                  >
                    −
                  </button>
                  <button
                    aria-label="Add artist"
                    disabled={!live && people.length >= 4}
                    onClick={() => resize(people.length + 1)}
                  >
                    +
                  </button>
                </div>
                {!live && people.length > 4 && (
                  <small>Choose 2–4 artists for Vector.</small>
                )}
                {modelPicker(0)}
                {lead && (
                  <small>
                    {lead.reasoning
                      ? "Pi adjusts thinking to each model’s supported range. Higher levels can take longer and use more credits."
                      : "This model has no adjustable thinking level."}
                  </small>
                )}
                {!options.length && (
                  <small>Connect a model in Pi Settings to start.</small>
                )}
                {roster(people)}
                <div className={styles.inspector}>
                  <small>
                    {picked === 0 ? "Coordinator" : "Artist " + (picked + 1)} ·
                    Edit name and specialty
                  </small>
                  <div className={styles.row}>
                    <input
                      aria-label="Artist name"
                      maxLength={26}
                      value={people[picked].name}
                      onChange={(e) => change(picked, "name", e.target.value)}
                    />
                    <input
                      aria-label="Specialty"
                      maxLength={100}
                      value={people[picked].role}
                      onChange={(e) => change(picked, "role", e.target.value)}
                    />
                  </div>
                  {picked !== 0 && modelPicker(picked)}
                </div>
                <small>
                  Painting uses your model plan. Keep this tab open.
                </small>
              </div>
            </section>
          </div>
        ) : (
          <section className={styles.split}>
            <div>
              <div style={{ position: "relative", overflow: "hidden" }}>
                <canvas width={1600} height={1200} ref={canvas} />
                {live && running && !marks?.total && (
                  <SketchPreview team={state.team} />
                )}
                {(live ? running : index < total) &&
                  Object.entries(live ? marks?.tips || {} : tips).map(
                    ([i, xy]) => (
                      <span
                        className={styles.tag}
                        data-left={xy[0] > 570 ? "yes" : "no"}
                        key={i}
                        style={{
                          background: artistColor(i),
                          transform:
                            xy[0] > 570
                              ? "translate(calc(-100% - 8px), 17px)"
                              : undefined,
                          "--ink": artistColor(i),
                          left: Math.max(1, Math.min(96, xy[0] / 8)) + "%",
                          top: Math.max(1, Math.min(89, xy[1] / 6)) + "%",
                        }}
                      >
                        {people.length > 8 ? Number(i) + 1 : people[i].name}
                      </span>
                    ),
                  )}
              </div>
              <nav>
                {running ? (
                  <button onClick={() => ctrl.current?.abort()}>
                    Stop team
                  </button>
                ) : (
                  <>
                    {live && total > 0 && (
                      <>
                        <button
                          onClick={() =>
                            canvas.current.toBlob((b) =>
                              save(b, "atelier-oil.png"),
                            )
                          }
                        >
                          Save PNG
                        </button>
                        {result?.video && (
                          <button
                            onClick={() =>
                              save(
                                result.video,
                                "atelier-live." +
                                  (result.video.type.includes("mp4")
                                    ? "mp4"
                                    : "webm"),
                              )
                            }
                          >
                            Save live recording
                          </button>
                        )}
                      </>
                    )}
                    {!live && total > 0 && (
                      <>
                        <button disabled={recording} onClick={() => seek(0)}>
                          Replay
                        </button>
                        <button
                          disabled={index < total || recording}
                          onClick={() =>
                            canvas.current.toBlob((b) => save(b, "atelier.png"))
                          }
                        >
                          Save PNG
                        </button>
                        <button
                          disabled={index < total || recording}
                          onClick={film}
                        >
                          {recording ? "Recording…" : "Save timelapse"}
                        </button>
                      </>
                    )}
                    <button
                      disabled={recording}
                      onClick={() => {
                        show(null);
                        fail("");
                      }}
                    >
                      New painting
                    </button>
                  </>
                )}
                <small>
                  {live && running && !total
                    ? "Waiting for the first brush pass"
                    : live
                      ? total.toLocaleString() +
                        " strokes · " +
                        (marks?.all || 0) +
                        " shared frames"
                      : index + " / " + total + " marks"}
                </small>
              </nav>
              <p>
                {subject.trim() || ref?.name} · {style}
                {state.peaks && !!total && (
                  <small>
                    Peak simultaneous Pi requests by pass ·{" "}
                    {state.peaks.join(" / ")}
                  </small>
                )}
              </p>
            </div>
            <div>
              <div className={styles.choices}>
                <button aria-pressed={!chat} onClick={() => talk(false)}>
                  Artists · {state.team.length}
                </button>
                <button aria-pressed={chat} onClick={() => talk(true)}>
                  Conversation · {state.notes.length}
                </button>
              </div>
              {!chat ? (
                <div>
                  {roster(state.team, true)}
                  {live && running && !total && state.team[0].layout ? (
                    <div className={styles.sketchList}>
                      {state.team.map((a, i) => (
                        <div className={styles.note} key={i}>
                          {a.sketch && (
                            <LayerThumbnail
                              layer={a.sketch}
                              layout={state.team[0].layout}
                            />
                          )}
                          <b style={{ color: artistColor(i) }}>{a.name}</b> ·{" "}
                          {a.sketch
                            ? a.sketch.paths.length + " paths drawn"
                            : a.status}
                          <small>{a.assignment || a.sketchTask}</small>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className={styles.inspector}>
                      <b style={{ color: artistColor(picked) }}>
                        {state.team[picked].name}
                      </b>{" "}
                      · {state.team[picked].role}
                      <p>{state.team[picked].assignment}</p>
                      <small>
                        {state.team[picked].model.model}
                        {" · Thinking " + state.team[picked].model.thinking}
                        {live &&
                          " · " +
                            (marks?.counts?.[picked] || 0).toLocaleString() +
                            " strokes"}
                      </small>
                    </div>
                  )}
                  {state.notes
                    .filter(
                      (n) =>
                        !n.assignment && (n.from === picked || n.to === picked),
                    )
                    .map((n, j) => (
                      <div key={j} className={styles.note}>
                        <b>
                          {people[n.from].name} → {people[n.to].name}
                        </b>
                        <div>{n.content}</div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className={styles.chat}>
                  {!state.notes.length && (
                    <small>Waiting for the first native message…</small>
                  )}
                  {[...state.notes].reverse().map((n, j) => (
                    <div className={styles.note} key={j}>
                      <b style={{ color: artistColor(n.from) }}>
                        {n.assignment
                          ? "Assignment · " + people[n.to].name
                          : people[n.from].name + " → " + people[n.to].name}
                      </b>
                      <div>{n.content}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
export default defineFacet((_host, self) => {
  appView(self, {
    id: p.app("studio"),
    title: messages.message("title"),
    icon: GroupIcon,
    component: Studio,
  });
  homePart(self, { slot: "tile", part: p.id("studio"), component: Tile });
  self.contribute(Translations, messages.translations);
});
