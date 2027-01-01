import DataPaths from "../../src/files/DataPaths";
import type ForgejoInstanceDto from "../../src/forgejo/ForgejoInstanceDto";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import BorrowedFetch from "../../src/git/BorrowedFetch";
import GitAuth from "../../src/git/GitAuth";
import GitRunner from "../../src/git/GitRunner";
import RepoCache from "../../src/git/RepoCache";
import type RepoCacheIndex from "../../src/git/RepoCacheIndex";
import Logger from "../logging/Logger";
import CreateRepoCacheIndex from "./CreateRepoCacheIndex";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

/**
 * A `RepoCache` on real git and files, with its data in `dataDir`, cloning from `file://{originDir}`.
 * Its records go to `index`, by default one below `dataDir` on the system clock.
 */
export default class CreateRepoCache {
  public run(dataDir: string, originDir: string, logger = new Logger(), index?: RepoCacheIndex, others: ForgejoInstanceDto[] = []): RepoCache {
    const git = new GitRunner(process.env);
    const files = new NodeFileSystem();
    const borrowed = new BorrowedFetch(git, files, logger);
    const paths = new DataPaths(dataDir);
    const auth = new GitAuth([]);
    const records = index ?? new CreateRepoCacheIndex().run(dataDir);
    return new RepoCache(git, files, paths, auth, borrowed, records, new CreateForgejoInstances().run(`file://${originDir}`, others));
  }
}
