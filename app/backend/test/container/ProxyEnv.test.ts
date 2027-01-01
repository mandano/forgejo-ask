import assert from "node:assert";
import { describe, it } from "node:test";
import ProxyEnv from "../../src/container/ProxyEnv";

describe("ProxyEnv", function () {
  const proxyEnv = new ProxyEnv();

  it("leads every client to the proxy port on the loopback", function () {
    const env = proxyEnv.build(8787);

    const url = "http://127.0.0.1:3128";
    assert.deepStrictEqual(env, {
      FORGEJO_ASK_PORT: "8787",
      FORGEJO_ASK_PROXY_PORT: "3128",
      NODE_USE_ENV_PROXY: "1",
      HTTP_PROXY: url,
      HTTPS_PROXY: url,
      http_proxy: url,
      https_proxy: url,
    });
  });

  it("takes another proxy port when the backend uses the usual one", function () {
    const env = proxyEnv.build(3128);

    assert.strictEqual(env.FORGEJO_ASK_PROXY_PORT, "3129");
  });
});
