import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { copyFile, mkdtemp, readdir, rm, stat } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { ids, owner, testServer, TEST_MODEL_PROVIDER, testModelProvider } from "@earendil-works/pi-roam/v1/testing";
import { ProjectFolders } from "../plugin.ts";
import { Things } from "@earendil-works/pi-roam/v1/server";
import { paint, direct, proposeChange } from "../team.js";

test("Pi places painting and private projects on the host filesystem", async (t) => {
  // The SDK includes built-in plugins. Pi forbids nested plugins, so load
  // the same top-level runtime files in a clean folder outside node_modules.
  const source = fileURLToPath(new URL("../", import.meta.url));
  const root = await mkdtemp(join(tmpdir(), "atelier-team-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const file of await readdir(source, { withFileTypes: true })) {
    if (file.isFile() && /\.(js|tsx?|css|json)$/.test(file.name))
      await copyFile(join(source, file.name), join(root, file.name));
  }
  const server = await testServer({
    plugins: [root, TEST_MODEL_PROVIDER],
    // Pi does not support SSH hosts on Windows. Atelier uses This Device only.
    leaveOut: process.platform === "win32" ? ["ssh"] : [],
  }, context);
  try {
    const user = await owner(server, context);
    const client = await server.client(user, context);
    await client.root(async (ctx) => {
      const folders = await ctx.get(ProjectFolders, {});
      const folder = await folders.create({}, ctx);
      assert.ok(isAbsolute(folder));
      assert.ok((await stat(folder)).isDirectory());
      assert.notEqual(folder, await folders.create({}, ctx));
    }, context);
    const workspace = await server.host.root(async (ctx) =>
      (await ctx.get(Things, {})).pi({}, ctx), context);
    const provider = await testModelProvider(server, {
      workspace, by: user, script: ["Ready to paint."],
    }, context);
    const model = { provider, model: ids.model("faux-1"), thinking: "off" };
    const signal = AbortSignal.timeout(60000);
    const artists = ["Siena", "Arno"].map(name => ({ name, model }));
    // Stop at the renderer boundary. No external model or browser is needed.
    let started = false;
    await paint(client, artists, "A garden", null, signal, () => {}, async (_, state) => {
      assert.ok(state.team.every(artist => artist.id));
      assert.equal(new Set(state.team.map(artist => artist.id)).size, 2);
      started = true;
    });
    assert.ok(started);
    assert.equal(await direct(client, model, {}, "A garden", signal), "Ready to paint.");
    assert.ok(await proposeChange(client, model, "Enlarge the brushes"));
    assert.deepEqual(server.errors, []);
  } finally {
    await server.close(context);
  }
});
