# Atelier Team

Give a team of Pi Roam agents a painting brief. Watch them sketch, trade feedback and paint together on one canvas.

[![Four Pi artists painting the Mona Lisa in Cubism](examples/mona-cubism.jpg)](https://github.com/Fishbiscuit/atelier-team/releases/download/v0.1.1/Atelier-Team-Mona-Lisa.mp4)

[Watch the Mona Lisa recording](https://github.com/Fishbiscuit/atelier-team/releases/download/v0.1.1/Atelier-Team-Mona-Lisa.mp4) · [How the team paints](#how-the-team-paints) · [Customize with Pi](#customize-with-pi)

Four artists sketched the portrait and painted 184,996 strokes across 817 shared frames. The clip speeds up the brushwork and skips planning pauses.

## Install

[Pi Roam](https://pi.dev/roam) runs on Windows, macOS and Linux. Use the macOS desktop app or open your Pi server in a browser.

**Windows** — Install the [Pi Roam server for Windows](https://pi.dev/download) if needed. Run the plugin commands in PowerShell on the computer hosting Pi. Use the local machine in Pi. SSH hosts are unavailable on Windows.

Connect a tool-capable vision model in Pi and confirm it answers a normal message. Run as the owner of your own Pi. Leave the built-in Coding, Sessions, Files and Agent to agent plugins enabled.

Save any active painting before changing plugins. Review the source, then install the tagged release.

**Upgrading from a Git tag?** Run `pi-roam plugin remove git:github.com/Fishbiscuit/atelier-team@v0.1.1` first, substituting your installed tag. Skip this step for a fresh install. If you installed from a local folder, back up any customizations and update that folder instead.

```sh
pi-roam plugin install git:github.com/Fishbiscuit/atelier-team@v0.1.2
```

For a named Pi, add `--pi NAME` immediately after `pi-roam`. To edit the plugin with Pi, use a local copy instead. Unzip the release into a permanent folder and run these commands in the folder containing `plugin.json`.

```sh
pi-roam plugin check "$PWD"
pi-roam plugin install "$PWD"
```

## First painting

1. Press **⌘K** on Mac or **Ctrl+K** elsewhere, then choose **Switch app… → Atelier Team**.
2. To try the scene above, select **Mona Lisa**, **Cubism** and **4 artists**, then **Start painting**. Keep the tab open and save your recording before leaving.

### Other options

1. Under **Try a demo**, choose The Scream, The Starry Night, Mona Lisa or Singapore from Pearl’s Hill. A click selects the pictured reference. You can also type a brief, including The Night Watch. If a gallery suggestion appears, check the picture and artist. Choose **Use this painting** or **Paint from text**. You can also upload a PNG, JPEG or WebP. An upload takes priority over title matching.
2. Pick a style. Oil is the default with or without a reference. Cubism adds a planning round. The artists redraw the scene from multiple viewpoints in parallel and use their combined drawing as the brush guide. Pointillism builds up round dots of varying brightness. Impasto uses heavier bristles, Watercolor uses translucent washes and Pastel uses brighter textured marks. Vector is a separate, simplified illustration mode.
3. Choose any chat model Pi offers for new sessions. Atelier prefers the newest Astra, then Sol, then another listed model. Check that your model supports vision and Pi tools. Edit names and specialties. The first artist coordinates and paints. Select 2, 4, 8, 12 or 18, or use + and −. Select a name to edit that painter’s role or override the model. During a run, select a painter to inspect their assignment and messages, or open Conversation for the full feed. Vector supports up to four. Teammates inherit the first model unless you choose another.
4. Press **Start painting** and keep the page open. Each run uses your provider allowance. Watch the brush counters and Studio conversation. Use **Save PNG** and **Save live recording** before leaving. Pi keeps the sessions under **Coding → Atelier · …**. The recording lives in the page.

## Choose how much the team thinks

Set **Thinking** beside the team model in the studio or Art Director. Both controls change the same setting. Select a painter to override their model or thinking independently. The coordinator uses the team selection. Pi supplies the level names and adjusts the requested level to the model at request time. The picker shows the request, not a measurement. A non-reasoning model uses Off. Higher levels can increase latency and spend. Listing a model does not guarantee it can handle images, tool calls or the provider account in use.

## Customize with Pi

For one painting, use the studio controls. For a lasting change, choose **Customize**. Pick a starter or describe one change and what to preserve. For example, “Make the cursor labels larger during painting. Keep them out of the saved PNG.” Leave out credentials and private data. Examples fill the draft only.

Select **Request a proposal** when ready. Open **Review in Pi Coding** to see the response. You can also find the private session under **Coding → Atelier · Customize Atelier**. Only the change request and setup instructions are sent. This is separate from the painting team and the Art Director.

Use a writable local installation and a Pi Coding session with access to its source. The proposal asks Pi to show a diff before editing, run the tests and plugin check after approval, then ask again before applying. These are instructions to a coding agent with its usual permissions. Atelier does not enforce a sandbox or apply changes itself. Check which files will change and question new permissions, dependencies, network access or extra model costs. Review test results and ask how to undo the edit. Finish and save active paintings before approving a reload. Changes to the installed plugin affect everyone using that installation.

## Plan with the Art Director

Open **Ask the Art Director** beside the painting brief. The model picker inside the panel and the team picker share the same selection. Describe a scene, discuss alternatives and choose **Use this brief** when ready. The director uses a separate private Pi Coding session. It gets the selected reference title, current style, brief and conversation, without the image. Changing models starts a new session with recent conversation context. Pi retains these sessions. Only the painting brief and confirmed image go to the painting team. Choose the style separately. Except in Cubism, reference mode keeps the source palette and composition close, so use a text-only brief for major changes.

**Find a painting** works independently of chat. Review the suggested title, edit it and press **Search**. This sends the search term to Wikipedia and the Art Institute of Chicago. The server plugin adds the two catalog endpoints and their image paths to Pi’s page policy. Search results may include related works or artist portraits. Check the preview and source before clicking **Use as reference**. The studio imports a resized copy. If a catalog is offline or blocks requests, try the other results, an upload or a bundled image. Refresh the client once after installation if online results are unavailable.

## How the team paints

In all six brush styles, everyone sketches from the brief or reference while the lead also plans. Watch the shared canvas and each artist’s thumbnail. Completed lines appear as Pi streams them. If a provider returns a whole sketch at once, Atelier draws its paths in sequence alongside the other artists. Each teammate uses an extra opening turn, which can increase model usage.

For original scenes and Cubism the team then develops the composition together in depth order. Their combined study guides the brushwork. Other styles use the selected reference directly when available. Reasoning models start at Medium. The selected style takes priority over medium names in the brief.

The lead inspects the guide and assigns each artist subjects, colors and focal points that can overlap. The app routes those assignments to each session. Each artist chooses direction, curvature, bristles, length, brightness and how closely to follow contours. Before the second pass each sends a native Pi message to a teammate. Everyone sees the shared canvas before the final corrections.

The browser samples colors and contours from the guide and turns the artists’ plans into individual brushstrokes over the sketch. Each stroke goes to a painter based on pigment and proximity to their subjects. The coordinator spreads dominant pigments and repeated forms across the roster. If a painter deviates by more than 4% of their fair share, the studio moves strokes to the closest available alternative until counts balance within one stroke for that pass. This balances marks, not model usage. All painters contribute to every drawing update in each of three passes. The canvas pauses between passes while the models plan. The recording starts at the first mark and includes the colored pointers and counters. The PNG omits them and is 1600 pixels on its longest side.

## Larger brush teams

Each artist uses a separate Pi session. After the lead assigns subjects, Atelier submits every artist’s plan concurrently for each pass. The middle pass connects everyone in a single circle. Each painter sends one suggestion to the next and receives one from the previous painter. All brushes start together once every plan is ready.

Peak simultaneous Pi requests counts submitted turns still awaiting a result in each pass. Providers can queue requests internally. Shared frames counts canvas updates where every artist contributed. The video begins with the first sketch line. Recordings for nine or more artists show incoming peer notes between passes. Up to twelve artists get named video cursors, then the recording switches to numbers. The roster has no fixed brush-team cap. Practical limits include model context, session quotas, memory and available strokes. Try a small team first.

## Gallery

Title and artist keywords suggest a local study. Use **Find a painting** for online search or upload a reference.

- Edvard Munch, [The Scream](https://commons.wikimedia.org/wiki/File:Edvard_Munch_-_The_Scream.jpg), via Wikimedia Commons.
- John Turnbull Thomson, [Singapore Town from Pearl’s Hill Looking East](https://commons.wikimedia.org/wiki/File:John_Turnbull_Thomson_-_Singapore_Town_from_Pearl%27s_Hill_Looking_East.jpg), c. 1845. Monochrome historical study, 480 × 318 pixels. Wikimedia Commons marks this file as public domain.
- Rembrandt, [The Night Watch](https://commons.wikimedia.org/wiki/File:Rembrandt_-_Nachtwacht_-_SK-C-5.jpg), Rijksmuseum via Wikimedia Commons.
- Vincent van Gogh, [The Starry Night](https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg), Google Art Project via Wikimedia Commons.
- Leonardo da Vinci, [Mona Lisa](https://commons.wikimedia.org/wiki/File:Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg), C2RMF via Wikimedia Commons.

## Vector studies

Choose Vector and try **Night crossing**. The artists draw paths on an 800 × 600 landscape canvas, exported at 1600 × 1200. Use **Replay**, **Save PNG** or **Save timelapse** before leaving.

## What runs

- Each run creates a private Coding project with a fresh Agent to agent network. Sessions share that project with open inboxes inside its network and work in separate Pi scratch folders. Pi creates a separate scratch folder on the server for each painting, Art Director conversation and customization project. The app never writes coordination files.
- In vector mode the plugin gives each session one initial brief. Agents use Pi’s native send tool. The page reads Pi’s sender metadata, shows incoming messages, and draws JSON paths from finished model turns in layer order. The lead’s accents sit above the others. Replays animate the paths in arrival order. Pointers are derived from the paths. The timelapse records the canvas only, without chat or pointers.
- This is trusted plugin code. A private project limits sharing. It does not sandbox the models. Use a dedicated Pi with only the tools you trust. Use trusted briefs and images. An uploaded reference is resized to a JPEG up to 1200 pixels and uploaded to each session for its provider. Never include secrets.
- Stop team requests cancellation for the new sessions. The studio times out after ten minutes for every four artists, rounded up, in brush modes and five minutes in vector mode. Check Coding if disconnected. Sessions and attachments remain on your Pi, including incomplete attempts. Removing the plugin does not remove them.

## Troubleshooting

If the model rejects a request, test it in a normal chat on this same Pi. For ChatGPT sign-in choose a supported **OpenAI Codex** model. A listed model can still be unavailable to your account. Atelier repairs missing array brackets before a closing brace and checks every assignment. If a plan still fails validation, the coordinator retries in plain text in groups of up to five artists. If the team stalls, inspect each named session for tool permissions, failed messages or malformed JSON. Use a model that can call Pi tools and follow structured output instructions. A human session invite is unnecessary.

Video needs canvas capture and MediaRecorder. Use Pi in a desktop browser if the native client does not support downloads. For development run `npm test` with Node 22+. To test project creation, install the development dependencies with Node 26.15.1+ and run `npm run test:pi`. Run `pi-roam apply` after local changes. To uninstall, run `pi-roam plugin sources`, then `pi-roam plugin remove SOURCE` with the source shown and the same profile flag as at install.

## Example results

![Night crossing](examples/night-crossing.png)

Night crossing came from two GPT-6.3 Astra sessions. The lead placed the moon and shoreline and asked the second artist for a vermilion ferry. The second artist suggested ivory spray at the bow. They finished with 52 paths.

For this portrait, three GPT-6.3 Astra sessions used the bundled JPEG and a portrait brief with the default roles. The lead assigned the face and hands separately. Its two teammates suggested gold details on the veil and sash. Four agent messages, 81 paths. Your results will vary.

![Three-agent portrait study](examples/portrait.png)

The source code is MIT licensed. The historical references are credited above. Pi Roam and model services are separate.
