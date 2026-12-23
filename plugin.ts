import { FolderPath, method, obj, plugin, Server } from "@earendil-works/pi-roam/v1";
export const p = plugin("fishbiscuit.studio");

// Only the Pi host knows the native path of its scratch storage.
export const ProjectFolders = p.remote("project-folders", {
  version: 1,
  params: {},
  hostAddress: () => Server(),
  admission: obj({}),
  state: {},
  methods: { create: method(obj({}), FolderPath) },
});
