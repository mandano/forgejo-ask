import assert from "node:assert";
import { describe, it } from "node:test";
import ModelCatalog from "../../src/models/ModelCatalog";
import ModelEndpoints from "../../src/models/ModelEndpoints";
import type ModelEntryDto from "../../src/models/ModelEntryDto";
import CreateModelEntry from "./CreateModelEntry";

describe("ModelEndpoints", function () {
  const createEntry = new CreateModelEntry();

  function urlsOf(entry: ModelEntryDto, env: Record<string, string | undefined> = {}): string[] {
    const catalog = new ModelCatalog([entry], entry.id);
    return new ModelEndpoints(env).urls(catalog);
  }

  it("uses the entry's own base URL", function () {
    const entry = createEntry.run({ baseUrl: "https://gateway.example.org" });

    const urls = urlsOf(entry, { ANTHROPIC_BASE_URL: "http://localhost:8790" });

    assert.deepStrictEqual(urls, ["https://gateway.example.org"]);
  });

  it("uses ANTHROPIC_BASE_URL for an anthropic entry without one", function () {
    const entry = createEntry.run();

    const urls = urlsOf(entry, { ANTHROPIC_BASE_URL: "http://localhost:8790" });

    assert.deepStrictEqual(urls, ["http://localhost:8790"]);
  });

  it("falls back to Anthropic's API when ANTHROPIC_BASE_URL is empty", function () {
    const entry = createEntry.run();

    const urls = urlsOf(entry, { ANTHROPIC_BASE_URL: "" });

    assert.deepStrictEqual(urls, ["https://api.anthropic.com"]);
  });

  it("falls back to OpenAI's API for an openai-compatible entry, whatever ANTHROPIC_BASE_URL says", function () {
    const entry = createEntry.run({ provider: "openai-compatible" });

    const urls = urlsOf(entry, { ANTHROPIC_BASE_URL: "http://localhost:8790" });

    assert.deepStrictEqual(urls, ["https://api.openai.com/v1"]);
  });

  it("lists an endpoint several entries share once", function () {
    const first = createEntry.run({ id: "a" });
    const second = createEntry.run({ id: "b" });
    const catalog = new ModelCatalog([first, second], "a");

    const urls = new ModelEndpoints({}).urls(catalog);

    assert.deepStrictEqual(urls, ["https://api.anthropic.com"]);
  });
});
