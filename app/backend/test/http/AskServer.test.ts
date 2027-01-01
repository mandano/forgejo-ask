import assert from "node:assert";
import { afterEach, describe, it, mock } from "node:test";
import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type AskServer from "../../src/http/AskServer";
import SseKeepAlive from "../../src/http/SseKeepAlive";
import Answerer from "../ask/Answerer";
import SilentAnswerer from "../ask/SilentAnswerer";
import LocalRepoFinder from "../local/LocalRepoFinder";
import Logger from "../logging/Logger";
import SessionCleaner from "../sessions/SessionCleaner";
import SessionCheck from "../sessions/SessionCheck";
import CreateAskBody from "./CreateAskBody";
import CreateAskServer from "./CreateAskServer";

describe("AskServer", function () {
  const createServer = new CreateAskServer();
  const body = JSON.stringify(new CreateAskBody().run());
  const sessionId = "0f8fad5b-d9cb-469f-a165-70867728950e";
  let server: AskServer | undefined;

  afterEach(async function () {
    mock.timers.reset();
    await server?.close();
    server = undefined;
  });

  async function start(
    answerer = new Answerer(["Hel", "lo"]),
    logger = new Logger(),
    cleaner = new SessionCleaner(),
    localRepos = new LocalRepoFinder(),
    sessionChecks = new SessionCheck(),
  ): Promise<string> {
    server = createServer.run(answerer, logger, cleaner, localRepos, sessionChecks);
    const port = await server.listen(0, "127.0.0.1");
    return `http://127.0.0.1:${port}`;
  }

  it("logs the address it listens on", async function () {
    const logger = new Logger();
    server = createServer.run(new Answerer([]), logger, new SessionCleaner(), new LocalRepoFinder(), new SessionCheck());

    const port = await server.listen(0, "0.0.0.0");

    assert.deepStrictEqual(logger.infos, [`listening on http://0.0.0.0:${port}`]);
  });

  it("answers on loopback when it listens on all addresses", async function () {
    server = createServer.run(new Answerer(["a"]), new Logger(), new SessionCleaner(), new LocalRepoFinder(), new SessionCheck());
    const port = await server.listen(0, "0.0.0.0");

    const response = await fetch(`http://127.0.0.1:${port}/v1/questions`, { method: "POST", headers: headers(), body });
    await response.text();

    assert.strictEqual(response.status, 200);
  });

  function headers(extra: Record<string, string> = {}): Record<string, string> {
    return { "content-type": "application/json", "x-forgejo-ask-secret": CreateAskServer.SECRET, ...extra };
  }

  it("streams the answer as SSE", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body });
    const text = await response.text();

    assert.strictEqual(
      text,
      'data: {"type":"protocol","version":1}\n\ndata: {"type":"delta","text":"Hel"}\n\ndata: {"type":"delta","text":"lo"}\n\ndata: {"type":"done"}\n\n',
    );
  });

  it("keeps the stream alive while the answer is silent", async function () {
    mock.timers.enable({ apis: ["setInterval"] });
    const answerer = new SilentAnswerer(() => mock.timers.tick(SseKeepAlive.INTERVAL_MS));
    const base = await start(answerer);

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body });
    const text = await response.text();

    assert.strictEqual(
      text,
      'data: {"type":"protocol","version":1}\n\n: keep-alive\n\ndata: {"type":"delta","text":"late"}\n\ndata: {"type":"done"}\n\n',
    );
  });

  it("starts the stream with the protocol version", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body });
    const text = await response.text();

    assert.ok(text.startsWith(`data: {"type":"protocol","version":${AskProtocol.VERSION}}\n\n`), text);
  });

  it("sends the event-stream content type", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body });
    await response.text();

    assert.match(response.headers.get("content-type") ?? "", /^text\/event-stream/);
  });

  it("answers the preflight with CORS headers for Forgejo", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/questions`, { method: "OPTIONS", headers: { origin: CreateAskServer.ORIGIN } });

    assert.strictEqual(response.status, 204);
    assert.strictEqual(response.headers.get("access-control-allow-origin"), CreateAskServer.ORIGIN);
  });

  it("rejects a foreign origin", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/questions`, {
      method: "POST",
      headers: headers({ origin: "http://evil.example" }),
      body,
    });
    await response.text();

    assert.strictEqual(response.status, 403);
  });

  it("rejects a wrong secret", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/questions`, {
      method: "POST",
      headers: headers({ "x-forgejo-ask-secret": "wrong-secret-value" }),
      body,
    });
    await response.text();

    assert.strictEqual(response.status, 401);
  });

  it("does not call the answerer with a wrong secret", async function () {
    const answerer = new Answerer([]);
    const base = await start(answerer);

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers({ "x-forgejo-ask-secret": "x" }), body });
    await response.text();

    assert.strictEqual(answerer.prompts.length, 0);
  });

  it("answers 404 for another path", async function () {
    const base = await start();

    const response = await fetch(`${base}/other`, { method: "POST", headers: headers(), body });
    await response.text();

    assert.strictEqual(response.status, 404);
  });

  it("answers 400 with the validation error", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body: "{}" });
    const json: unknown = await response.json();

    assert.strictEqual(response.status, 400);
    assert.deepStrictEqual(json, { error: "question must be a string" });
  });

  it("answers 400 for a client with another protocol version", async function () {
    const base = await start();
    const newer = JSON.stringify({ ...new CreateAskBody().run(), protocol: AskProtocol.VERSION + 1 });

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body: newer });
    const json: unknown = await response.json();

    assert.deepStrictEqual([response.status, json], [
      400,
      { error: `the client speaks protocol version ${AskProtocol.VERSION + 1}, this backend version ${AskProtocol.VERSION}: update the backend` },
    ]);
  });

  it("does not call the answerer for a client with another protocol version", async function () {
    const answerer = new Answerer([]);
    const base = await start(answerer);
    const newer = JSON.stringify({ ...new CreateAskBody().run(), protocol: AskProtocol.VERSION + 1 });

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body: newer });
    await response.text();

    assert.strictEqual(answerer.prompts.length, 0);
  });

  it("answers a client that sends its protocol version", async function () {
    const base = await start();
    const current = JSON.stringify({ ...new CreateAskBody().run(), protocol: AskProtocol.VERSION });

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body: current });
    await response.text();

    assert.strictEqual(response.status, 200);
  });

  it("answers 400 for a follow-up in another mode than its session", async function () {
    const base = await start(undefined, undefined, undefined, undefined, new SessionCheck("mode diff doesn't match"));

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body });
    const json: unknown = await response.json();

    assert.deepStrictEqual([response.status, json], [400, { error: "mode diff doesn't match" }]);
  });

  it("doesn't call the answerer for a follow-up in another mode", async function () {
    const answerer = new Answerer(["a"]);
    const base = await start(answerer, undefined, undefined, undefined, new SessionCheck("mismatch"));

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body });
    await response.text();

    assert.strictEqual(answerer.prompts.length, 0);
  });

  it("answers 413 for a large body", async function () {
    const base = await start();
    const large = JSON.stringify(new CreateAskBody().run({ diff: "x".repeat(20_000) }));

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body: large });
    await response.text();

    assert.strictEqual(response.status, 413);
  });

  it("logs no question or answer text", async function () {
    const logger = new Logger();
    const base = await start(new Answerer(["secret answer"]), logger);

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body });
    await response.text();

    const lines = [...logger.infos, ...logger.errors].join("\n");
    assert.doesNotMatch(lines, /secret answer|Why is this needed/);
  });

  it("passes the session id of the path on to the core", async function () {
    const sessionChecks = new SessionCheck();
    const base = await start(undefined, undefined, undefined, undefined, sessionChecks);

    const response = await fetch(`${base}/v1/sessions/${sessionId}/questions`, { method: "POST", headers: headers(), body });
    await response.text();

    assert.deepStrictEqual(sessionChecks.requests.map((request) => request.sessionId), [sessionId]);
  });

  it("asks a first question without a session id", async function () {
    const sessionChecks = new SessionCheck();
    const base = await start(undefined, undefined, undefined, undefined, sessionChecks);

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body });
    await response.text();

    assert.deepStrictEqual(sessionChecks.requests.map((request) => request.sessionId), [undefined]);
  });

  it("answers 400 for a follow-up whose session id is not a UUID", async function () {
    const answerer = new Answerer(["a"]);
    const base = await start(answerer);

    const response = await fetch(`${base}/v1/sessions/not-a-uuid/questions`, { method: "POST", headers: headers(), body });
    await response.text();

    assert.deepStrictEqual([response.status, answerer.prompts.length], [400, 0]);
  });

  it("answers 400 for a session id in the question body", async function () {
    const base = await start();
    const withSession = JSON.stringify(new CreateAskBody().run({ sessionId }));

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body: withSession });
    const json: unknown = await response.json();

    assert.deepStrictEqual([response.status, json], [400, { error: "sessionId belongs in the path: POST /v1/sessions/{sessionId}/questions" }]);
  });

  it("deletes a session", async function () {
    const cleaner = new SessionCleaner();
    const base = await start(undefined, undefined, cleaner);

    const response = await fetch(`${base}/v1/sessions/${sessionId}`, { method: "DELETE", headers: headers() });

    assert.deepStrictEqual([response.status, cleaner.cleaned], [204, [sessionId]]);
  });

  it("requires the secret to delete a session", async function () {
    const cleaner = new SessionCleaner();
    const base = await start(undefined, undefined, cleaner);

    const response = await fetch(`${base}/v1/sessions/${sessionId}`, { method: "DELETE", headers: headers({ "x-forgejo-ask-secret": "wrong" }) });
    await response.text();

    assert.deepStrictEqual([response.status, cleaner.cleaned], [401, []]);
  });

  it("answers 400 for deleting a session id that is not a UUID", async function () {
    const cleaner = new SessionCleaner();
    const base = await start(undefined, undefined, cleaner);

    const response = await fetch(`${base}/v1/sessions/not-a-uuid`, { method: "DELETE", headers: headers() });
    await response.text();

    assert.deepStrictEqual([response.status, cleaner.cleaned], [400, []]);
  });

  it("allows DELETE in the preflight", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/sessions/${sessionId}`, { method: "OPTIONS", headers: { origin: CreateAskServer.ORIGIN } });

    assert.match(response.headers.get("access-control-allow-methods") ?? "", /DELETE/);
  });

  it("answers the capabilities for a repository", async function () {
    const localRepos = new LocalRepoFinder([{ id: "0123456789abcdef0123456789abcdef", label: "projects/demo", path: "/home/me/projects/demo" }]);
    const base = await start(undefined, undefined, undefined, localRepos);

    const response = await fetch(`${base}/v1/repos/spike/demo/capabilities`, { headers: headers() });
    const json: unknown = await response.json();

    assert.deepStrictEqual(json, {
      ...CreateAskServer.OFFER,
      localRepos: [{ id: "0123456789abcdef0123456789abcdef", label: "projects/demo" }],
    });
  });

  it("lists the target kinds in the capabilities", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/repos/spike/demo/capabilities`, { headers: headers() });
    const json: unknown = await response.json();

    const targets = typeof json === "object" && json !== null ? Reflect.get(json, "targets") : undefined;
    assert.deepStrictEqual(targets, ["pr", "commit", "file"]);
  });

  it("passes a commit question's target on to the core", async function () {
    const sessionChecks = new SessionCheck();
    const base = await start(undefined, undefined, undefined, undefined, sessionChecks);
    const commit = JSON.stringify(new CreateAskBody().commit());

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body: commit });
    await response.text();

    assert.deepStrictEqual(sessionChecks.requests.map((request) => request.target.kind), ["commit"]);
  });

  it("answers a question from an older client, without a target", async function () {
    const base = await start();
    const legacy = JSON.stringify(new CreateAskBody().legacy());

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body: legacy });
    await response.text();

    assert.strictEqual(response.status, 200);
  });

  it("lists the models with their modes in the capabilities", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/repos/spike/demo/capabilities`, { headers: headers() });
    const json: unknown = await response.json();

    const models = typeof json === "object" && json !== null ? Reflect.get(json, "models") : undefined;
    assert.deepStrictEqual(models, [
      { id: "opus", label: "Opus", retention: "Anthropic API", modes: ["diff", "checkout"] },
      { id: "local", label: "Qwen", retention: "local, nothing leaves this machine", modes: ["diff"] },
    ]);
  });

  it("answers 400 for a model that can't answer in the question's mode", async function () {
    const base = await start();
    const checkoutLocal = JSON.stringify(new CreateAskBody().run({ mode: "checkout", model: "local" }));

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body: checkoutLocal });
    const json: unknown = await response.json();

    assert.deepStrictEqual([response.status, json], [400, { error: "model local can't answer in mode checkout; pick a model whose modes list it" }]);
  });

  it("passes the default model on to the core for a question that names none", async function () {
    const sessionChecks = new SessionCheck();
    const base = await start(undefined, undefined, undefined, undefined, sessionChecks);

    const response = await fetch(`${base}/v1/questions`, { method: "POST", headers: headers(), body });
    await response.text();

    assert.deepStrictEqual(sessionChecks.requests.map((request) => request.model), ["opus"]);
  });

  it("looks for local clones of the repository asked about", async function () {
    const localRepos = new LocalRepoFinder();
    const base = await start(undefined, undefined, undefined, localRepos);

    const response = await fetch(`${base}/v1/repos/spike/demo/capabilities`, { headers: headers() });
    await response.text();

    assert.deepStrictEqual(localRepos.repos, ["http://localhost:3000/spike/demo"]);
  });

  it("tells the browser not to cache the capabilities", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/repos/spike/demo/capabilities`, { headers: headers() });
    await response.text();

    assert.strictEqual(response.headers.get("cache-control"), "no-store");
  });

  it("answers 400 for capabilities without a valid repository", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/repos/spike/-x/capabilities`, { headers: headers() });
    const json: unknown = await response.json();

    assert.deepStrictEqual([response.status, json], [400, { error: "repo must be owner/name" }]);
  });

  it("requires the secret for the capabilities", async function () {
    const localRepos = new LocalRepoFinder();
    const base = await start(undefined, undefined, undefined, localRepos);

    const response = await fetch(`${base}/v1/repos/spike/demo/capabilities`, { headers: headers({ "x-forgejo-ask-secret": "wrong" }) });
    await response.text();

    assert.deepStrictEqual([response.status, localRepos.repos], [401, []]);
  });

  it("answers 405 for a GET of the questions path", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/questions`, { headers: headers() });
    await response.text();

    assert.strictEqual(response.status, 405);
  });

  it("names the allowed methods with a 405", async function () {
    const base = await start();

    const response = await fetch(`${base}/v1/sessions/${sessionId}`, { method: "POST", headers: headers(), body });
    await response.text();

    assert.strictEqual(response.headers.get("allow"), "DELETE");
  });

  it("answers 404 for the old unversioned ask path", async function () {
    const base = await start();

    const response = await fetch(`${base}/ask`, { method: "POST", headers: headers(), body });
    await response.text();

    assert.strictEqual(response.status, 404);
  });

  it("answers 404 for the old unversioned resolve path", async function () {
    const cleaner = new SessionCleaner();
    const base = await start(undefined, undefined, cleaner);

    const response = await fetch(`${base}/resolve`, { method: "POST", headers: headers(), body: JSON.stringify({ sessionId }) });
    await response.text();

    assert.deepStrictEqual([response.status, cleaner.cleaned], [404, []]);
  });

  it("answers 500 when the session could not be deleted", async function () {
    const base = await start(undefined, undefined, new SessionCleaner(new Error("disk")));

    const response = await fetch(`${base}/v1/sessions/${sessionId}`, { method: "DELETE", headers: headers() });
    await response.text();

    assert.strictEqual(response.status, 500);
  });
});
