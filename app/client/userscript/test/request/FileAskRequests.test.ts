import assert from "node:assert";
import { describe, it } from "node:test";
import type AskRequestResultDto from "../../src/app/AskRequestResultDto";
import type QuestionDto from "../../src/app/QuestionDto";
import FileAskRequestBuilder from "../../src/request/FileAskRequestBuilder";
import FileAskRequests from "../../src/request/FileAskRequests";
import FileContentLoader from "../../src/request/FileContentLoader";
import TextFileGet from "../forgejo/TextFileGet";
import CreateFileLocation from "./CreateFileLocation";

describe("FileAskRequests", function () {
  const location = new CreateFileLocation().run();
  const question: QuestionDto = { target: { filePath: "src/lib/math.ts" }, question: "Why?", history: [], mode: "diff" };

  function requests(http: TextFileGet): FileAskRequests {
    return new FileAskRequests(new FileContentLoader(http, location, 1000), new FileAskRequestBuilder(location));
  }

  function sentText(result: AskRequestResultDto): string | undefined {
    if (!("request" in result)) {
      assert.fail("a request should have been created");
    }
    const target = result.request.target;
    if (target.kind !== "file") {
      assert.fail("the target should be a file");
    }
    return target.text?.text;
  }

  it("sends the file's text in the diff mode", async function () {
    const result = await requests(new TextFileGet({ [CreateFileLocation.RAW_URL]: "a\n" })).create(question);

    assert.strictEqual(sentText(result), "a\n");
  });

  it("sends the file's text when no mode is settled", async function () {
    const result = await requests(new TextFileGet({ [CreateFileLocation.RAW_URL]: "a\n" })).create({ ...question, mode: undefined });

    assert.strictEqual(sentText(result), "a\n");
  });

  it("neither loads nor sends the file in the checkout mode", async function () {
    const http = new TextFileGet({ [CreateFileLocation.RAW_URL]: "a\n" });

    const result = await requests(http).create({ ...question, mode: "checkout" });

    assert.deepStrictEqual([sentText(result), http.urls.length], [undefined, 0]);
  });

  it("neither loads nor sends the file in the working-copy mode", async function () {
    const http = new TextFileGet({ [CreateFileLocation.RAW_URL]: "a\n" });

    const result = await requests(http).create({ ...question, mode: "working-copy" });

    assert.deepStrictEqual([sentText(result), http.urls.length], [undefined, 0]);
  });

  it("asks for the checkout mode when the file can't be sent", async function () {
    const result = await requests(new TextFileGet({ [CreateFileLocation.RAW_URL]: false })).create(question);

    assert.deepStrictEqual(result, { error: FileAskRequests.NOT_SENDABLE });
  });

  it("reports a file that could not be loaded", async function () {
    const result = await requests(new TextFileGet({})).create(question);

    assert.deepStrictEqual(result, { error: FileAskRequests.LOAD_FAILED });
  });
});
