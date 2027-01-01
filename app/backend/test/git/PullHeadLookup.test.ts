import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import GitAuth from "../../src/git/GitAuth";
import GitRunner from "../../src/git/GitRunner";
import PullHeadLookup from "../../src/git/PullHeadLookup";
import CreateTempDir from "../files/CreateTempDir";
import CreateOriginRepo from "./CreateOriginRepo";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";
import { createServer } from "node:http";
import ForgejoInstances from "../../src/forgejo/ForgejoInstances";
import GetServerPort from "../http/GetServerPort";
describe("PullHeadLookup", function () {
  const temp = new CreateTempDir();
  const git = new GitRunner(process.env);

  afterEach(async function () {
    await temp.remove();
  });

  it("finds the PR head's commit", async function () {
    const origin = await temp.run();
    const sha = await new CreateOriginRepo().run(origin);

    const found = await new PullHeadLookup(git, new GitAuth([]), new CreateForgejoInstances().run(`file://${origin}`)).sha("spike/demo", 1);

    assert.strictEqual(found, sha);
  });

  it("finds nothing for a PR that doesn't exist", async function () {
    const origin = await temp.run();
    await new CreateOriginRepo().run(origin);

    const found = await new PullHeadLookup(git, new GitAuth([]), new CreateForgejoInstances().run(`file://${origin}`)).sha("spike/demo", 2);

    assert.strictEqual(found, undefined);
  });

  it("finds nothing when Forgejo can't be reached", async function () {
    const origin = await temp.run();

    const found = await new PullHeadLookup(git, new GitAuth([]), new CreateForgejoInstances().run(`file://${origin}`)).sha("spike/demo", 1);

    assert.strictEqual(found, undefined);
  });

  it("sends an instance its own token and no other", async function () {
    const authorizations: (string | undefined)[] = [];
    const server = createServer(function (request, response) {
      authorizations.push(request.headers.authorization);
      response.writeHead(404).end();
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = new GetServerPort().run(server);
    const other = { origin: "http://codeberg.example", url: `http://127.0.0.1:${port}`, token: "0th3r" };
    const instances = new ForgejoInstances([{ origin: "http://localhost:3000", url: "http://localhost:3000", token: "t0k3n" }, other]);

    await new PullHeadLookup(git, new GitAuth(instances.all), instances).sha("http://codeberg.example/spike/demo", 1);
    await new Promise((resolve) => server.close(resolve));

    const expected = `Basic ${Buffer.from("forgejo-ask:0th3r").toString("base64")}`;
    assert.deepStrictEqual([...new Set(authorizations)], [expected]);
  });
});
