import assert from "node:assert";
import { describe, it } from "node:test";
import AskBodyDecoder from "../../src/http/AskBodyDecoder";
import BodyReader from "../../src/http/BodyReader";
import JsonParser from "../../src/http/JsonParser";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import CreateAskBody from "./CreateAskBody";
import CreateAskRequestValidator from "./CreateAskRequestValidator";

async function* chunks(text: string): AsyncIterable<string> {
  yield text;
}

describe("AskBodyDecoder", function () {
  function decoder(maxBytes = 100_000): AskBodyDecoder<AskRequestDto> {
    const validator = new CreateAskRequestValidator().run();
    return new AskBodyDecoder(new BodyReader(maxBytes), new JsonParser(), validator);
  }

  it("decodes a valid body", async function () {
    const json = JSON.stringify(new CreateAskBody().run());

    const result = await decoder().decode(chunks(json));

    assert.strictEqual(result.valid, true);
  });

  it("answers 413 for a large body", async function () {
    const json = JSON.stringify(new CreateAskBody().run());

    const result = await decoder(10).decode(chunks(json));

    assert.deepStrictEqual(result, { valid: false, status: 413, error: "request body is too large" });
  });

  it("answers 400 for malformed JSON", async function () {
    const result = await decoder().decode(chunks("{"));

    assert.deepStrictEqual(result, { valid: false, status: 400, error: "body must be a JSON object" });
  });

  it("answers 400 for an invalid field", async function () {
    const json = JSON.stringify(new CreateAskBody().run({ question: 1 }));

    const result = await decoder().decode(chunks(json));

    assert.deepStrictEqual(result, { valid: false, status: 400, error: "question must be a string" });
  });
});
