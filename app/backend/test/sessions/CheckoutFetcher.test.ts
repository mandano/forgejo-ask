import assert from "node:assert";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import CheckoutFetcher from "../../src/sessions/CheckoutFetcher";
import SessionUnavailableError from "../../src/sessions/SessionUnavailableError";
import CreateAskRequest from "../ask/CreateAskRequest";
import CreateTempDir from "../files/CreateTempDir";
import CreateLocalClone from "../git/CreateLocalClone";
import CreateOriginRepo from "../git/CreateOriginRepo";
import CreateRepoCache from "../git/CreateRepoCache";
import CreateRepoCacheIndex from "../git/CreateRepoCacheIndex";
import LocalRepoFinder from "../local/LocalRepoFinder";
import CreateSessionRecord from "./CreateSessionRecord";

describe("CheckoutFetcher", function () {
  const temp = new CreateTempDir();
  const createRequest = new CreateAskRequest();
  const localRepoId = "0123456789abcdef0123456789abcdef";

  afterEach(async function () {
    await temp.remove();
  });

  type Setup = { fetcher: CheckoutFetcher; head: string; origin: string; dataDir: string };

  async function setUp(localRepos = new LocalRepoFinder()): Promise<Setup> {
    const origin = await temp.run();
    const dataDir = await temp.run();
    const head = await new CreateOriginRepo().run(origin);
    const repos = new CreateRepoCache().run(dataDir, origin);
    return { fetcher: new CheckoutFetcher(repos, localRepos), head, origin, dataDir };
  }

  it("fetches a PR's head", async function () {
    const { fetcher, head } = await setUp();

    assert.strictEqual(await fetcher.fetchFor(createRequest.run()), head);
  });

  it("fetches a commit page's sha", async function () {
    const { fetcher, origin } = await setUp();
    const unnamed = await new CreateOriginRepo().addUnnamedCommit(origin);

    assert.strictEqual(await fetcher.fetchFor(createRequest.run({ target: createRequest.commitTarget(unnamed) })), unnamed);
  });

  it("fetches a file view's sha, not its branch", async function () {
    const { fetcher, head } = await setUp();

    assert.strictEqual(await fetcher.fetchFor(createRequest.run({ target: createRequest.fileTarget(head, "branch", "gone") })), head);
  });

  it("reports a sha Forgejo doesn't have in words the reviewer can act on", async function () {
    const { fetcher } = await setUp();
    const target = createRequest.commitTarget("f".repeat(40));

    await assert.rejects(fetcher.fetchFor(createRequest.run({ target })), SessionUnavailableError);
  });

  it("records whether the repository's clone is kept", async function () {
    const { fetcher, dataDir } = await setUp();

    await fetcher.fetchFor(createRequest.run({ keepRepoCache: true }));

    const record = await new CreateRepoCacheIndex().run(dataDir).find("http://localhost:3000/spike/demo");
    if (record === undefined) {
      assert.fail("the repository should have a record");
    }
    assert.strictEqual(record.keep, true);
  });

  it("borrows from the local clone the request names", async function () {
    const local = join(await temp.run(), "demo");
    const { fetcher, head, origin } = await setUp(new LocalRepoFinder([{ id: localRepoId, label: "demo", path: local }]));
    await new CreateLocalClone().run(origin, local);

    assert.strictEqual(await fetcher.fetchFor(createRequest.run({ target: createRequest.commitTarget(head), localRepoId })), head);
  });

  it("fetches a commit session's sha again", async function () {
    const { fetcher, origin } = await setUp();
    const unnamed = await new CreateOriginRepo().addUnnamedCommit(origin);
    const record = new CreateSessionRecord().run({ target: { kind: "commit", sha: unnamed }, sha: unnamed });

    await assert.doesNotReject(fetcher.fetchAgain(record));
  });

  it("fetches a PR session's head again", async function () {
    const { fetcher } = await setUp();
    const record = new CreateSessionRecord().run();

    await assert.doesNotReject(fetcher.fetchAgain(record));
  });
});
