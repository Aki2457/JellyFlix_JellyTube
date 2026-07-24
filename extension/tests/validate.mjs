import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const manifest = JSON.parse(await readFile("manifest.json", "utf8"));
const content = await readFile("src/content.js", "utf8");
const background = await readFile("src/background.js", "utf8");
const offline = await readFile("offline.js", "utf8");
const css = await readFile("src/jellytube.css", "utf8");

assert.equal(manifest.manifest_version, 3, "Manifest must use MV3");
assert.match(manifest.name, /JellyTube/, "Manifest should identify JellyTube");
assert.ok(
  manifest.content_scripts[0].js.includes("src/content.js"),
  "Content script must be registered"
);
assert.match(
  content,
  /\/UserItems\/\$\{itemId\}\/Rating/,
  "Like and dislike API must be present"
);
assert.match(content, /\/Playlists/, "Playlist API must be present");
assert.match(content, /Tags: "Shorts"/, "Shorts tag query must be present");
assert.match(content, /function extractTags/, "Hashtag extraction must be present");
assert.match(content, /function openTag/, "Hashtag results view must be present");
assert.match(content, /SAVE_OFFLINE/, "Offline action must be present");
assert.match(background, /caches\.open/, "Offline media must use Cache Storage");
assert.match(offline, /showModal/, "Offline player must open locally");
assert.match(css, /\.jellytube-shorts-feed/, "Shorts feed styling must exist");
assert.match(css, /\.jellytube-hashtag/, "Hashtag styling must exist");

console.log("JellyTube static validation passed.");
