import Clock from "@forgejo-ask/shared/test/Clock";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import GitRunner from "../../src/git/GitRunner";
import GitRemoteReader from "../../src/local/GitRemoteReader";
import LocalCloneCatalog from "../../src/local/LocalCloneCatalog";
import LocalRepoFinder from "../../src/local/LocalRepoFinder";
import LocalRepoIds from "../../src/local/LocalRepoIds";
import LocalRepoScanner from "../../src/local/LocalRepoScanner";
import RemoteUrlMatcher from "../../src/local/RemoteUrlMatcher";
import RemoteUrlParser from "../../src/local/RemoteUrlParser";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

/** The real finder over real folders below `roots`, for the Forgejo at `http://localhost:3000`. */
export default class CreateLocalRepoFinder {
  public static readonly SECRET = "0123456789abcdef";

  public run(roots: string[], clock = new Clock(new Date("2026-12-19T10:00:00Z"))): LocalRepoFinder {
    const scanner = new LocalRepoScanner(new NodeFileSystem(), roots);
    const remotes = new GitRemoteReader(new GitRunner(process.env));
    const catalog = new LocalCloneCatalog(scanner, remotes, clock);
    const matcher = new RemoteUrlMatcher(new RemoteUrlParser(), new CreateForgejoInstances().run());
    const ids = new LocalRepoIds(CreateLocalRepoFinder.SECRET);
    return new LocalRepoFinder(catalog, matcher, ids);
  }
}
