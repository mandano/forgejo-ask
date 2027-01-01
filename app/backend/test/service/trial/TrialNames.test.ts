import assert from "node:assert";
import fs from "node:fs";
import { describe, it } from "node:test";
import ServiceNames from "../../../src/service/ServiceNames";
import TrialNames from "../../../src/service/trial/TrialNames";
import TrialWorld from "./TrialWorld";

describe("TrialNames", function () {
  const names = Object.values(TrialNames.PAIR);

  it("shares no name with the installed service, which a trial must not remove", function () {
    const installed = Object.values(ServiceNames.PAIR);

    assert.deepStrictEqual(names.filter((name) => installed.includes(name)), []);
  });

  it("are the names trial.sh removes", function () {
    const script = fs.readFileSync(TrialWorld.SCRIPT, "utf8");

    assert.deepStrictEqual(names.filter((name) => !script.includes(`="${name}"\n`)), []);
  });
});
