import assert from "node:assert";
import { describe, it } from "node:test";
import GitAuth from "../../src/git/GitAuth";
import GitRunner from "../../src/git/GitRunner";

describe("GitAuth", function () {
  const own = { origin: "http://localhost:3000", url: "http://localhost:3000", token: "t0k3n" };
  const codeberg = { origin: "https://codeberg.org", url: "https://codeberg.org", token: "0th3r" };
  const withoutToken = { origin: "https://git.example.org", url: "https://git.example.org" };

  /** What git itself sends to `url`: the token, or `undefined` when it sends no header. */
  async function tokenFor(auth: GitAuth, url: string): Promise<string | undefined> {
    const git = new GitRunner(process.env);
    const env = auth.env();
    let header: string;
    try {
      header = await git.run(["config", "--get-urlmatch", "http.extraHeader", url], env);
    } catch {
      return undefined;
    }

    const encoded = header.replace("Authorization: Basic ", "");
    return Buffer.from(encoded, "base64").toString().replace("forgejo-ask:", "");
  }

  it("adds nothing without a token", function () {
    assert.deepStrictEqual(new GitAuth([withoutToken]).env(), {});
  });

  it("sends an instance its own token", async function () {
    const auth = new GitAuth([own, codeberg]);

    assert.strictEqual(await tokenFor(auth, "http://localhost:3000/spike/demo.git"), "t0k3n");
  });

  it("sends a second instance its own token", async function () {
    const auth = new GitAuth([own, withoutToken, codeberg]);

    assert.strictEqual(await tokenFor(auth, "https://codeberg.org/spike/demo.git"), "0th3r");
  });

  it("sends no token to an instance without one", async function () {
    const auth = new GitAuth([own, withoutToken]);

    assert.strictEqual(await tokenFor(auth, "https://git.example.org/spike/demo.git"), undefined);
  });

  it("sends no token to another port of the same host", async function () {
    const auth = new GitAuth([own]);

    assert.strictEqual(await tokenFor(auth, "http://localhost:3012/spike/demo.git"), undefined);
  });
});
