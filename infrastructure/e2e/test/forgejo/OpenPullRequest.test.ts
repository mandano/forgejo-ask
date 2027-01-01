import assert from "node:assert";
import { describe, it } from "node:test";
import ForgejoApi from "../../src/forgejo/ForgejoApi";
import OpenPullRequest from "../../src/forgejo/OpenPullRequest";
import Poll from "../../src/process/Poll";
import CreateFetch from "../CreateFetch";

describe("OpenPullRequest", function () {
  const user = { name: "e2e", password: "pw" };
  const request = { repository: "demo", head: "feature", base: "main", title: "Title", body: "Body" };

  it("retries while Forgejo answers 404, then returns the PR's number", async function () {
    const notYet = function (): Response {
      return new Response("", { status: 404 });
    };
    const createFetch = new CreateFetch();
    const api = new ForgejoApi(createFetch.run([notYet, notYet, () => Response.json({ number: 3 })]), "http://127.0.0.1:3100", user);

    const number = await new OpenPullRequest(api, new Poll(5, 1)).run(request);

    assert.deepStrictEqual([number, createFetch.calls.length], [3, 3]);
  });

  it("gives up after the poll's last attempt", async function () {
    const api = new ForgejoApi(new CreateFetch().run([() => new Response("", { status: 404 })]), "http://127.0.0.1:3100", user);

    await assert.rejects(new OpenPullRequest(api, new Poll(2, 1)).run(request), /Gave up waiting for the PR from feature/);
  });
});
