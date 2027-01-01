import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import FakeAnswer from "../../src/model/FakeAnswer";
import FakeMessagesApi from "../../src/model/FakeMessagesApi";
import FakeToolCalls from "../../src/model/FakeToolCalls";
import StreamEventText from "../../src/model/StreamEventText";
import CreateAgentBody from "./CreateAgentBody";

describe("FakeMessagesApi", function () {
  const toolCalls = new FakeToolCalls(new FakeAnswer(), new StreamEventText());
  let api = new FakeMessagesApi(new FakeAnswer(), toolCalls, 0);
  let url = "";

  beforeEach(async function () {
    api = new FakeMessagesApi(new FakeAnswer(), toolCalls, 0);
    const port = await api.start(0);
    url = `http://127.0.0.1:${port}`;
  });

  afterEach(async function () {
    await api.stop();
  });

  it("answers a message request with the fake answer as JSON", async function () {
    const response = await fetch(`${url}/v1/messages`, { method: "POST", body: JSON.stringify({ model: "claude-test", messages: [] }) });
    const body: unknown = await response.json();

    assert.deepStrictEqual(Reflect.get(Object(body), "content"), [{ type: "text", text: "The line greets the caller by name." }]);
  });

  it("streams the fake answer as server-sent events when asked to", async function () {
    const response = await fetch(`${url}/v1/messages`, { method: "POST", body: JSON.stringify({ model: "claude-test", stream: true, messages: [] }) });
    const text = await response.text();
    const expected = new FakeAnswer().events("claude-test").join("");

    assert.strictEqual(text, expected);
  });

  it("streams the fake tool calls when the request offers tools", async function () {
    const body = new CreateAgentBody().run([{ role: "user", content: "Why?" }]);

    const response = await fetch(`${url}/v1/messages`, { method: "POST", body: JSON.stringify(body) });
    const text = await response.text();

    assert.strictEqual(text, toolCalls.events("claude-test").join(""));
  });

  it("sends the stream as text/event-stream", async function () {
    const response = await fetch(`${url}/v1/messages`, { method: "POST", body: JSON.stringify({ model: "claude-test", stream: true }) });
    await response.text();

    assert.strictEqual(response.headers.get("content-type"), "text/event-stream");
  });

  it("records each request with its headers and parsed body", async function () {
    await fetch(`${url}/v1/messages`, { method: "POST", headers: { "x-api-key": "dummy" }, body: JSON.stringify({ model: "claude-test" }) });

    const recorded = api.requests[0];
    if (recorded === undefined) {
      assert.fail("the request should have been recorded");
    }

    assert.deepStrictEqual([recorded.method, recorded.url, recorded.headers["x-api-key"], recorded.body], ["POST", "/v1/messages", "dummy", { model: "claude-test" }]);
  });

  it("lists the recorded requests on GET /__requests, without recording that call", async function () {
    await fetch(`${url}/v1/messages`, { method: "POST", body: JSON.stringify({ model: "claude-test" }) });

    const response = await fetch(`${url}${FakeMessagesApi.REQUESTS_PATH}`);
    const listed: unknown = await response.json();

    assert.strictEqual(Array.isArray(listed) ? listed.length : -1, 1);
  });

  it("answers as the script says once it got one", async function () {
    await fetch(`${url}${FakeMessagesApi.SCRIPT_PATH}`, { method: "PUT", body: JSON.stringify({ answer: "Scripted.", calls: [] }) });

    const response = await fetch(`${url}/v1/messages`, { method: "POST", body: JSON.stringify({ model: "claude-test" }) });
    const body: unknown = await response.json();

    assert.deepStrictEqual(Reflect.get(Object(body), "content"), [{ type: "text", text: "Scripted." }]);
  });

  it("makes the script's tool calls", async function () {
    const calls = [{ name: "Read", input: { file_path: "src/Other.ts" } }];
    await fetch(`${url}${FakeMessagesApi.SCRIPT_PATH}`, { method: "PUT", body: JSON.stringify({ answer: "Scripted.", calls }) });
    const body = new CreateAgentBody().run([{ role: "user", content: "Why?" }]);

    const response = await fetch(`${url}/v1/messages`, { method: "POST", body: JSON.stringify(body) });
    const text = await response.text();

    assert.ok(text.includes("src/Other.ts"));
  });

  it("answers 400 to a script without an answer", async function () {
    const response = await fetch(`${url}${FakeMessagesApi.SCRIPT_PATH}`, { method: "PUT", body: JSON.stringify({ calls: [] }) });

    assert.strictEqual(response.status, 400);
  });

  it("answers 404 to anything but messages", async function () {
    const response = await fetch(`${url}/v1/models`);

    assert.strictEqual(response.status, 404);
  });

  it("is listening between start and stop", function () {
    assert.strictEqual(api.isListening, true);
  });
});
