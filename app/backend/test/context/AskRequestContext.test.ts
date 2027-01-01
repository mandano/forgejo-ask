import assert from "node:assert";
import { describe, it } from "node:test";
import AskRequestContext from "../../src/context/AskRequestContext";
import AskBodyDecoder from "../../src/http/AskBodyDecoder";
import CreateBackendConfig from "../config/CreateBackendConfig";

describe("AskRequestContext", function () {
  it("builds the question body decoder", function () {
    const config = new CreateBackendConfig().run();
    const context = new AskRequestContext(config);

    const decoder = context.decoder();

    assert.ok(decoder instanceof AskBodyDecoder);
  });
});
