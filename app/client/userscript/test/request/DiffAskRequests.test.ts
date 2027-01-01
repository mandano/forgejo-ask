import assert from "node:assert";
import { describe, it } from "node:test";
import type QuestionDto from "../../src/app/QuestionDto";
import DiffAskRequests from "../../src/request/DiffAskRequests";
import CreateAskRequestBuilder from "./CreateAskRequestBuilder";
import CreatePrContext from "./CreatePrContext";
import DiffContextSource from "./DiffContextSource";

describe("DiffAskRequests", function () {
  const builder = new CreateAskRequestBuilder().run();
  const question: QuestionDto = { target: { filePath: "src/Greeter.ts", line: { side: "right", number: 2 } }, question: "Why?", history: [] };

  it("builds the request from the loaded diff", async function () {
    const requests = new DiffAskRequests(new DiffContextSource(new CreatePrContext().run()), builder);

    const result = await requests.create(question);

    if (!("request" in result)) {
      assert.fail("a request should have been created");
    }
    assert.deepStrictEqual([result.request.question, result.request.filePath, result.request.target.kind], ["Why?", "src/Greeter.ts", "pr"]);
  });

  it("keeps the settled mode and model", async function () {
    const requests = new DiffAskRequests(new DiffContextSource(new CreatePrContext().run()), builder);

    const result = await requests.create({ ...question, mode: "diff", model: "local" });

    if (!("request" in result)) {
      assert.fail("a request should have been created");
    }
    assert.deepStrictEqual([result.request.mode, result.request.model], ["diff", "local"]);
  });

  it("reports a diff that could not be loaded", async function () {
    const requests = new DiffAskRequests(new DiffContextSource(undefined), builder);

    assert.deepStrictEqual(await requests.create(question), { error: DiffAskRequests.LOAD_FAILED });
  });
});
