import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const docs = path.join(import.meta.dirname, "..", "..", "..", "docs");

describe("Showcase page", function () {
  const html = fs.readFileSync(path.join(docs, "index.html"), "utf8");
  const sources = [...html.matchAll(/(?:src|href)="(images\/[^"]+)"/g)].map((match) => match[1] ?? "");

  it("names only images that exist", function () {
    const missing = sources.filter((source) => !fs.existsSync(path.join(docs, source)));

    assert.deepStrictEqual(missing, []);
  });

  it("uses every image in docs/images", function () {
    const files = fs.readdirSync(path.join(docs, "images")).map((file) => `images/${file}`);
    const unused = files.filter((file) => !sources.includes(file));

    assert.deepStrictEqual(unused, []);
  });

  it("loads nothing from another site", function () {
    const loaded = [...html.matchAll(/(?:src="|<link[^>]*href="|url\(["']?)(https?:[^"')]+)/g)].map((match) => match[1]);

    assert.deepStrictEqual(loaded, []);
  });
});
