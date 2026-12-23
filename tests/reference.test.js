import test from "node:test";
import assert from "node:assert/strict";
import { articles, chicago, proposal, localMatches } from "../reference.js";
test("director only proposes strings, never executes returned actions", () => {
  assert.deepEqual(
    proposal(
      '{"reply":"Dawn?","brief":"Quiet waves","query":"Hokusai","start":true}',
    ),
    { reply: "Dawn?", brief: "Quiet waves", query: "Hokusai" },
  );
  assert.equal(proposal("A shorter reply").brief, "");
});
test("use catalog IDs and approved image hosts only", () => {
  const page = {
    pageid: 123,
    index: 1,
    title: "Wave",
    thumbnail: {
      source: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/wave.jpg",
    },
  };
  assert.equal(
    articles([
      page,
      {
        ...page,
        thumbnail: {
          source: "https://thumb.wikimedia.org.example.org/wikipedia/x",
        },
      },
    ]).length,
    1,
  );
  const art = {
    id: 10,
    image_id: "12345678-0000-0000-0000-123456789abc",
    is_public_domain: true,
  };
  assert.equal(
    chicago([
      art,
      { ...art, is_public_domain: false },
      { ...art, image_id: "../private" },
    ]).length,
    1,
  );
});
test("search only includes local works with images", () => {
  const a = {
    title: "Mona Lisa",
    artist: "Leonardo da Vinci",
    match: /gioconda/i,
    jpeg: "image",
  };
  assert.deepEqual(localMatches("Mona Lisa", [a, { ...a, jpeg: null }]), [a]);
});
import { pearlHill } from "../demos.js";
test("the Singapore study is a complete JPEG in both local and public galleries", () => {
  const bytes = Buffer.from(pearlHill, "base64");
  assert.equal(bytes.readUInt16BE(0), 0xffd8);
  assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9);
  const start = bytes.indexOf(Buffer.from([255, 192]));
  assert.ok(start >= 0);
  assert.equal(bytes.readUInt16BE(start + 5), 318);
  assert.equal(bytes.readUInt16BE(start + 7), 480);
});
