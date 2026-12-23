import { defineFacet, uuidv7 } from "@earendil-works/pi-roam/v1";
import { ThisDevice, type MachineId } from "@earendil-works/pi-roam/v1/environments";
import { machineScratch } from "@earendil-works/pi-roam/v1/server/environments";
import { ProjectFolders } from "./plugin.ts";
import { Http, admitOwner, OneThing, Things } from "@earendil-works/pi-roam/v1/server";
// Only the two catalog endpoints and their image paths are used by Find a painting.
const images = [
  "https://www.artic.edu/iiif/2/",
  "https://upload.wikimedia.org/wikipedia/",
  "https://thumb.wikimedia.org/wikipedia/",
];
export default defineFacet((host, self) => {
  host.serve(
    ProjectFolders,
    () => ({
      create: async (_, ctx) => {
        const device = await ctx.get(OneThing, { kind: ThisDevice.name });
        const machine = device.thing.value;
        if (!machine) throw Error("Pi could not find the studio machine.");
        const folder = await machineScratch(
          await (await ctx.get(Things, {})).pi({}, ctx),
          machine as MachineId,
          "atelier-" + uuidv7(),
          ctx,
        );
        if (!folder) throw Error("Pi could not create a project folder on this machine.");
        return folder;
      },
    }),
    { admit: admitOwner },
  );
  self.contribute(Http, {
    csp: {
      "connect-src": [
        "https://api.artic.edu/api/v1/artworks/search",
        "https://en.wikipedia.org/w/api.php",
        ...images,
      ],
      "img-src": images,
    },
  });
});
