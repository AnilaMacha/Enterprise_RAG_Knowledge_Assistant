import { search } from "./dist/search.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const docs = JSON.parse(readFileSync("dist/data.json"));
for (const [q, i, p] of [
  ["remote work policy", 0, 1],
  ["equipment calibration steps", 1, 2],
  ["request software access", 2, 1],
]) {
  const hit = search(docs, q).sources[0];
  assert.equal(hit.name, docs[i].name);
  assert.equal(hit.page, p);
}
assert.equal(search(docs, "remote", docs[2].name).sources.length, 0);
assert.equal(search(docs, "galaxy").sources.length, 0);
