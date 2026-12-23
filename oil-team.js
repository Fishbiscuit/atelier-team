import { opening, partialText } from "./sketch.js";
import { together, peerRoute } from "./roster.js";
import { assignSubjects } from "./subjects.js";
import { originalStudy } from "./composition.js";
import { until, withTicks, uuidv7 } from "@earendil-works/pi-roam/v1";
import { inputAuthor, saidParts } from "@earendil-works/pi-roam/v1/harness";
import { feed, attach } from "./team.js";
import { passes, instructions } from "./oil.js";
export async function paintOil(
  run,
  state,
  subject,
  reference,
  deadline,
  show,
  engine,
  style,
) {
  const team = state.team,
    n = team.length;
  const spec =
    'Reply only with JSON {"zones":[[1,12,1.1,0.1,0.92,0,0.8],[2,-15,1,0,1,0,0.6]]}. Each row controls one assigned motif in the order listed: [motif number starting at 1, stroke angle clockwise degrees from horizontal, length multiplier 0.6-1.7, bend -0.45..0.45, follow local image tangent 0..1, light shift -10..10, bristle roughness 0..1]. Use one row per motif, numbered sequentially and tailored to the specific forms. The oil brush samples local color from the study and executes thousands of strokes. Favor flow 0.85 to 1 for close fidelity. No prose.';
  const marks = team.map(() => 0);
  const nextIndex = peerRoute(n);
  const previous = nextIndex.map((_, i) => (i + n - 1) % n);
  let pending = 0,
    stage = -1;
  state.peaks = [0, 0, 0];
  // Queue plans independently. The shared clock advances every brush together.
  const each = fn => together(team, async (artist, i) => {
    const { pass, text } = await fn(artist, i);
    await engine.enqueue(i, pass, text);
    artist.status = pass === 2 ? "Finished" : "Pass complete";
    show();
  });
  async function turn(i, prompt, image, exchange = false, preview) {
    const a = team[i];
    return run(async (ctx) => {
      const f = await feed(ctx, a.id),
        read = withTicks(f, "read");
      const parts = [prompt];
      if (image) parts.push(await attach(ctx, a.id, image, deadline));
      await withTicks(f, "send").submit(
        { parts, whenBusy: "followUp", requestId: uuidv7() },
        ctx,
      );
      if (stage >= 0) {
        pending++;
        state.peaks[stage] = Math.max(state.peaks[stage], pending);
        show();
      }
      let answer,
        problem,
        peer = false;
      await until(
        read.view,
        (v) => {
          if (!v) return false;
          try {
            if (preview) preview(partialText(v));
            for (const e of v.entries.slice(marks[i])) {
              marks[i]++;
              const by = inputAuthor(e),
                msg = e.model?.[0];
              if (by?.kind === "agent") {
                const from = team.findIndex((t) => t.id === by.session);
                if (!exchange || peer || from !== previous[i])
                  throw Error(
                    "Unexpected message. Check the painting sessions.",
                  );
                state.notes.push({
                  from,
                  to: i,
                  content: saidParts(msg.content, e)
                    .map((p) => p.text || "")
                    .join(""),
                });
                engine.note(
                  team[from].name + " → " + a.name,
                  state.notes.at(-1).content,
                );
                peer = true;
                a.status = "Responding";
                show();
              }
              if (e.kind !== "pi.assistant" || !msg) continue;
              if (["error", "aborted"].includes(msg.stopReason))
                throw Error(
                  "Model request failed. Check the artist in Coding.",
                );
              if (
                msg.stopReason === "toolUse" ||
                msg.content.some((p) => p.type === "toolCall")
              )
                continue;
              const text = msg.content
                .filter((p) => p.type === "text")
                .map((p) => p.text)
                .join("")
                .trim();
              if (exchange && !peer) continue;
              answer = text;
              return true;
            }
          } catch (e) {
            problem = e;
            return true;
          }
          return false;
        },
        ctx,
      );
      if (stage >= 0) pending--;
      if (problem) throw problem;
      return answer;
    });
  }
  const study =
    style === "Cubism"
      ? await originalStudy(team, subject, turn, show, true, reference, style, engine)
      : reference ||
        (await originalStudy(team, subject, turn, show, false, null, style, engine));
  team.forEach(
    (a, i) => (a.status = i ? "Waiting for assignments" : "Assigning subjects"),
  );
  show();
  const director =
    "You are the coordinator for this " +
    style +
    " painting team. This medium overrides any conflicting medium in the brief. Study the attached composition for " +
    JSON.stringify(subject) +
    ". Assign each artist including yourself specific visual subjects and materials. Use the entire canvas together. No strips, quadrants or grid. Each artist should work on related motifs in multiple places. Aim for equal paint coverage per artist. Share the largest color masses and background across everyone through overlapping motifs (e.g. different currents, hues, shadow and light within the sky). Give each painter broad recurring forms plus small details. Never isolate a highlights-only painter. The studio balances each pass by matching spare strokes to teammates’ closest motifs. Roster in order: " +
    team.map((t) => t.name + " (" + t.role + ")").join(", ") +
    '. Return JSON only {"tasks":[{"task":"short concrete assignment, max 9 words","targets":[[42,53,10,18,"#ab8952"]]}]}. Exactly ' +
    n +
    ' tasks in roster order. Each has 4–7 targets [centerX,centerY,radiusX,radiusY,"#rrggbb"] using percentages 0..100 from upper left, dominant local pigment. Distribute workload. No tools.';
  const coordinate = send => assignSubjects(team, director, study, send, () => {
    team[0].status = "Rebuilding assignments";
    show();
  });

  const tasks = reference && style !== "Cubism"
    ? await opening(team, subject, study, style, turn, engine, show, coordinate)
    : await coordinate(turn);
  tasks.forEach((t, i) => {
    team[i].assignment = t.task;
    state.notes.push({ from: 0, to: i, content: t.task, assignment: true });
  });
  show();
  await engine.prepare(study, tasks);
  stage = 0;
  async function layer(i, pass, prompt, image) {
    const artist = team[i];
    artist.status = ["Studying reference", "Trading ideas", "Reviewing canvas"][
      pass
    ];
    show();
    let text = await turn(i, prompt, image, pass === 1);
    try {
      instructions(text);
    } catch {
      text = await turn(
        i,
        "Please correct your brush plan. No tools or messages. " + spec,
      );
      try {
        instructions(text);
      } catch {
        throw Error(
          artist.name +
            " returned an invalid brush plan twice during " +
            passes[pass] +
            ".",
        );
      }
    }
    artist.status = "Ready · " + passes[pass];
    show();
    return { i, pass, text };
  }
  await each((a, i) =>
    layer(
      i,
      0,
      "You are " +
        a.name +
        ", a painter specializing in " +
        a.role +
        ". Study the attached image visually. Your " +
        style +
        " assignment from the coordinator: " +
        tasks[i].task +
        ". Motifs as [x%,y%,radiusX%,radiusY%,red,green,blue]: " +
        JSON.stringify(tasks[i].targets) +
        ". Subject: " +
        subject +
        (style === "Cubism"
          ? ". Use contrasting angular planes, fractured perspectives, straight cuts and sharp directional changes. "
          : style === "Pointillism"
            ? ". Build optically mixed color with distinct dabs. "
            : "") +
        ". Plan broad underpainting. No tools. " +
        spec,
      study,
    ),
  );
  stage = 1;
  engine.note(
    "Studio conversation",
    "Exchanging brush suggestions across the team…",
  );
  await each((a, i) => {
    const next = team[nextIndex[i]];
    return layer(
      i,
      1,
      'Coordinate the next brush pass. Use code mode to call await tools.pi__agent_to_agent__messages__send({session:"' +
        next.id +
        '",message:"..."}) exactly once now. Tell ' +
        next.name +
        " one specific brush suggestion in under 18 words about their assignment: " +
        tasks[nextIndex[i]].task +
        ". No other tools. End this turn with SENT. When a teammate’s incoming message arrives, do not send back. Consider it and return your OWN medium brush plan as your final answer to that incoming message. " +
        spec,
    );
  });
  stage = 2;
  engine.note(
    "Final review",
    "Comparing the shared canvas with the reference…",
  );
  const snapshot = await engine.snapshot();
  await each((a, i) =>
    layer(
      i,
      2,
      "Here is the actual shared canvas after two passes. Compare your assigned motifs with the original. Correct lost edge directions, local contrast and missing detail in a final fine brush pass. No tools or messages. " +
        spec,
      snapshot,
    ),
  );
}
