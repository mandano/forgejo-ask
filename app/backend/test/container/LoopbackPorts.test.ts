import assert from "node:assert";
import { describe, it } from "node:test";
import LoopbackPorts from "../../src/container/LoopbackPorts";

describe("LoopbackPorts", function () {
  const ports = new LoopbackPorts();

  it("finds the port of a localhost URL", function () {
    const found = ports.find(["http://localhost:3000"]);

    assert.deepStrictEqual(found, [3000]);
  });

  it("finds the port of a 127.0.0.1 URL", function () {
    const found = ports.find(["http://127.0.0.1:4000/v1"]);

    assert.deepStrictEqual(found, [4000]);
  });

  it("finds the port of an IPv6 loopback URL", function () {
    const found = ports.find(["http://[::1]:5000"]);

    assert.deepStrictEqual(found, [5000]);
  });

  it("uses port 80 for a loopback http URL without a port", function () {
    const found = ports.find(["http://localhost/forgejo"]);

    assert.deepStrictEqual(found, [80]);
  });

  it("uses port 443 for a loopback https URL without a port", function () {
    const found = ports.find(["https://localhost"]);

    assert.deepStrictEqual(found, [443]);
  });

  it("skips a URL on another host", function () {
    const found = ports.find(["https://git.example.org:3000"]);

    assert.deepStrictEqual(found, []);
  });

  it("lists a port once", function () {
    const found = ports.find(["http://localhost:3000", "http://127.0.0.1:3000"]);

    assert.deepStrictEqual(found, [3000]);
  });

  it("keeps the order of the URLs", function () {
    const found = ports.find(["http://localhost:3000", "https://api.anthropic.com", "http://localhost:4000"]);

    assert.deepStrictEqual(found, [3000, 4000]);
  });
});
