import assert from "node:assert";
import { once } from "node:events";
import type { IncomingMessage, ServerResponse } from "node:http";
import { afterEach, describe, it } from "node:test";
import Deferred from "../Deferred";
import Gateway from "./Gateway";
import ReadText from "./ReadText";

describe("EgressProxy", function () {
  const readText = new ReadText();
  let gateway = new Gateway();

  afterEach(async function () {
    await gateway.stop();
    gateway = new Gateway();
  });

  function echo(request: IncomingMessage, response: ServerResponse): void {
    response.setHeader("X-Seen-Host", request.headers.host ?? "");
    response.write(`${request.method} ${request.url} `);
    request.pipe(response);
  }

  it("forwards a plain request with its body to an allowed host", async function () {
    await gateway.start(echo);

    const answer = await gateway.request(`http://127.0.0.1:${gateway.port}/a?b=1`, {}, "body");

    const text = await readText.run(answer);
    assert.strictEqual(text, "POST /a?b=1 body");
  });

  it("names the URL's host to the target, whatever the client's Host header says", async function () {
    await gateway.start(echo);

    const answer = await gateway.request(`http://127.0.0.1:${gateway.port}/`, { Host: "other.example" });

    answer.resume();
    assert.strictEqual(answer.headers["x-seen-host"], `127.0.0.1:${gateway.port}`);
  });

  it("refuses a plain request to another host", async function () {
    await gateway.start(echo);

    const answer = await gateway.request("http://example.org/secret-path");

    answer.resume();
    assert.strictEqual(answer.statusCode, 403);
  });

  it("logs a refused request by host and port only", async function () {
    await gateway.start(echo);

    const answer = await gateway.request("http://example.org/secret-path?token=1");

    answer.resume();
    assert.deepStrictEqual(gateway.logger.errors, ["denied example.org:80"]);
  });

  it("refuses a request that names no host, such as one meant for a web server", async function () {
    await gateway.start(echo);

    const answer = await gateway.request("/v1/capabilities");

    answer.resume();
    assert.strictEqual(answer.statusCode, 403);
  });

  it("refuses to forward an https URL in the clear", async function () {
    await gateway.start(echo);

    const answer = await gateway.request(`https://127.0.0.1:${gateway.port}/`);

    answer.resume();
    assert.strictEqual(answer.statusCode, 403);
  });

  it("checks the second request on the same connection too", async function () {
    await gateway.start(echo);
    const first = `GET http://127.0.0.1:${gateway.port}/ HTTP/1.1\r\nHost: a\r\n\r\n`;
    const second = "GET http://example.org/ HTTP/1.1\r\nHost: a\r\nConnection: close\r\n\r\n";

    const socket = gateway.send(first + second);

    const text = await readText.run(socket);
    const statuses = text.match(/HTTP\/1\.1 \d+/g);
    assert.deepStrictEqual(statuses, ["HTTP/1.1 200", "HTTP/1.1 403"]);
  });

  it("passes an answer on while it is still being written", async function () {
    let finish = function (): void {};
    await gateway.start(function (_request, response): void {
      response.write("first");
      finish = (): void => void response.end();
    });

    const answer = await gateway.request(`http://127.0.0.1:${gateway.port}/`);
    const [chunk] = await once(answer, "data");
    finish();

    assert.strictEqual(`${chunk}`, "first");
  });

  it("ends the request at the target when the client goes away", async function () {
    const closed = new Deferred<boolean>();
    await gateway.start(function (_request, response): void {
      response.write("first");
      response.on("close", () => closed.resolve(response.writableFinished));
    });

    const answer = await gateway.request(`http://127.0.0.1:${gateway.port}/`);
    answer.destroy();

    assert.strictEqual(await closed.promise, false);
  });

  it("answers 502 when an allowed host can't be reached", async function () {
    await gateway.start(echo, [{ host: "127.0.0.1", port: 1 }]);

    const answer = await gateway.request("http://127.0.0.1:1/");

    answer.resume();
    assert.strictEqual(answer.statusCode, 502);
  });

  it("passes bytes through a tunnel to an allowed host", async function () {
    await gateway.start(echo);
    const socket = gateway.send(`CONNECT 127.0.0.1:${gateway.port} HTTP/1.1\r\nHost: a\r\n\r\n`);
    const [established] = await once(socket, "data");

    socket.write("GET /inside HTTP/1.1\r\nHost: a\r\nConnection: close\r\n\r\n");
    const text = await readText.run(socket);

    assert.ok(`${established}`.startsWith("HTTP/1.1 200"));
    assert.ok(text.includes("GET /inside"));
  });

  it("refuses a tunnel to another host", async function () {
    await gateway.start(echo);

    const socket = gateway.send("CONNECT example.org:443 HTTP/1.1\r\nHost: a\r\n\r\n");

    const text = await readText.run(socket);
    assert.ok(text.startsWith("HTTP/1.1 403"));
  });

  it("logs a refused tunnel by host and port", async function () {
    await gateway.start(echo);

    const socket = gateway.send("CONNECT example.org:443 HTTP/1.1\r\nHost: a\r\n\r\n");

    await readText.run(socket);
    assert.deepStrictEqual(gateway.logger.errors, ["denied example.org:443"]);
  });

  it("answers 502 when a tunnel's host can't be reached", async function () {
    await gateway.start(echo, [{ host: "127.0.0.1", port: 1 }]);

    const socket = gateway.send("CONNECT 127.0.0.1:1 HTTP/1.1\r\nHost: a\r\n\r\n");

    const text = await readText.run(socket);
    assert.ok(text.startsWith("HTTP/1.1 502"));
  });

  it("closes a tunnel's far end when the client goes away", async function () {
    const closed = new Deferred<boolean>();
    await gateway.start(function (_request, response): void {
      response.write("first");
      response.on("close", () => closed.resolve(response.writableFinished));
    });
    const socket = gateway.send(`CONNECT 127.0.0.1:${gateway.port} HTTP/1.1\r\nHost: a\r\n\r\n`);
    await once(socket, "data");
    socket.write("GET / HTTP/1.1\r\nHost: a\r\n\r\n");
    await once(socket, "data");

    socket.destroy();

    assert.strictEqual(await closed.promise, false);
  });
});
