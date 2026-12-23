import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import { isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { owner, testServer, TEST_MODEL_PROVIDER } from "@earendil-works/pi-roam/v1/testing";
import { ProjectFolders } from "../plugin.ts";
import { createProject, privateSession } from "../team.js";

test("Pi places painting and private projects on the host filesystem", async () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const server = await testServer({ plugins: [root, TEST_MODEL_PROVIDER] }, context);
  try {
    const user = await owner(server, context);
    const client = await server.client(user, context);
    await client.root(async (ctx) => {
      const folders = await ctx.get(ProjectFolders, {});
      const folder = await folders.create({}, ctx);
      assert.ok(isAbsolute(folder));
      assert.ok((await stat(folder)).isDirectory());
      assert.notEqual(folder, await folders.create({}, ctx));
      assert.ok((await createProject(ctx, null, "Atelier · Test")).workspace);
      for (const name of ["Art Director", "Customize Atelier"]) {
        assert.ok((await privateSession(ctx, null, name)).workspace);
      }
    }, context);
    assert.deepEqual(server.errors, []);
  } finally {
    await server.close(context);
  }
});
