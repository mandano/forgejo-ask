import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import ReadRuntimeInstructions from "./ReadRuntimeInstructions";

// The backend runs from two images: one built from a checkout, one from the npm package. What a
// container finds at run time has to be the same in both.
describe("Containerfile", function () {
  const root = path.join(import.meta.dirname, "../../../..");
  const readRuntimeInstructions = new ReadRuntimeInstructions();

  function read(name: string): string[] {
    const text = fs.readFileSync(path.join(root, name), "utf8");
    return readRuntimeInstructions.run(text);
  }

  it("gives the same runtime as the image built from a checkout", function () {
    const service = read("app/backend/src/service/Containerfile");
    const checkout = read("infrastructure/containerfiles/backend/Containerfile");

    assert.deepStrictEqual(service, checkout);
  });
});
