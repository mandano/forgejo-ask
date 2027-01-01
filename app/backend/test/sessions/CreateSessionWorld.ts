import Clock from "@forgejo-ask/shared/test/Clock";
import DataPaths from "../../src/files/DataPaths";
import KeyedLock from "../../src/files/KeyedLock";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import GitRunner from "../../src/git/GitRunner";
import type RepoCache from "../../src/git/RepoCache";
import type RepoCacheIndex from "../../src/git/RepoCacheIndex";
import WorktreeManager from "../../src/git/WorktreeManager";
import CheckoutFetcher from "../../src/sessions/CheckoutFetcher";
import SessionCleaner from "../../src/sessions/SessionCleaner";
import SessionPlanner from "../../src/sessions/SessionPlanner";
import type SessionRegistry from "../../src/sessions/SessionRegistry";
import SessionTargets from "../../src/sessions/SessionTargets";
import WorkingCopyPlanner from "../../src/sessions/WorkingCopyPlanner";
import TranscriptStore from "../agent/TranscriptStore";
import CreateOriginRepo from "../git/CreateOriginRepo";
import CreateRepoCache from "../git/CreateRepoCache";
import CreateRepoCacheIndex from "../git/CreateRepoCacheIndex";
import LocalRepoFinder from "../local/LocalRepoFinder";
import CreateSessionRegistry from "./CreateSessionRegistry";
import IdGenerator from "./IdGenerator";

export type SessionWorld = {
  planner: SessionPlanner;
  workingCopy: WorkingCopyPlanner;
  cleaner: SessionCleaner;
  registry: SessionRegistry;
  worktrees: WorktreeManager;
  transcripts: TranscriptStore;
  paths: DataPaths;
  repos: RepoCache;
  repoIndex: RepoCacheIndex;
  lock: KeyedLock;
  /** The commit PR 1's head points at; a commit target may name it too. */
  headSha: string;
  /** The folder of the origin repository, for `CreateOriginRepo.addUnnamedCommit`. */
  originDir: string;
  /** The clock of the repo cache records and of the sessions' `lastUsedAt`; starts at `CreateSessionWorld.START`. */
  clock: Clock;
};

/**
 * Wires the planners and the cleaner the way the mode contexts do, on real git and files: an origin
 * repository with PR 1 in `originDir` (its head is `headSha`), the backend data in `dataDir`. Transcripts stay in memory.
 * Both planners hand out ids from the same list.
 */
export default class CreateSessionWorld {
  public static readonly IDS = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"];
  public static readonly START = new Date("2026-12-20T10:00:00.000Z");

  public async run(
    originDir: string,
    dataDir: string,
    transcripts = new TranscriptStore(),
    localRepos = new LocalRepoFinder(),
  ): Promise<SessionWorld> {
    const headSha = await new CreateOriginRepo().run(originDir);
    const git = new GitRunner(process.env);
    const files = new NodeFileSystem();
    const paths = new DataPaths(dataDir);
    const lock = new KeyedLock();
    const clock = new Clock(CreateSessionWorld.START);
    const registry = new CreateSessionRegistry().run(dataDir, clock);
    const repoIndex = new CreateRepoCacheIndex().run(dataDir, clock);
    const repos = new CreateRepoCache().run(dataDir, originDir, undefined, repoIndex);
    const worktrees = new WorktreeManager(git, files, paths);
    const ids = new IdGenerator([...CreateSessionWorld.IDS]);
    const targets = new SessionTargets();
    const fetcher = new CheckoutFetcher(repos, localRepos);
    const planner = new SessionPlanner(registry, fetcher, worktrees, transcripts, ids, lock, targets);
    const workingCopy = new WorkingCopyPlanner(registry, localRepos, transcripts, ids, targets);
    const cleaner = new SessionCleaner(registry, transcripts, worktrees, repos, lock);
    return { planner, workingCopy, cleaner, registry, worktrees, transcripts, paths, repos, repoIndex, lock, headSha, originDir, clock };
  }
}
