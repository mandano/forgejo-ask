import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import BrowserStorage from "../../src/storage/BrowserStorage";
import LineContentGuard from "../../src/threads/LineContentGuard";
import OpenThreadsList from "../../src/threads/OpenThreadsList";
import ThreadGuard from "../../src/threads/ThreadGuard";
import ThreadModeRule from "../../src/threads/ThreadModeRule";
import ThreadScopeParser from "../../src/threads/ThreadScopeParser";
import ThreadStore from "../../src/threads/ThreadStore";
import WebStorage from "../storage/WebStorage";
import ResolveQueue from "./ResolveQueue";

type OpenThreadsListSetup = {
  list: OpenThreadsList;
  store: ThreadStore;
  storage: WebStorage;
  resolves: ResolveQueue;
};

/** The list over in-memory `localStorage`, with a resolve queue that records the sessions. */
export default class CreateOpenThreadsList {
  public static readonly PR_KEY = "forgejo-ask:spike/demo:1:src/a.ts:right3";
  public static readonly COMMIT_KEY = "forgejo-ask:spike/demo:commit:1a2b3c4d5e6f:commit";
  public static readonly FILE_KEY = "forgejo-ask:spike/demo:src:branch:main:src/a.ts:file";

  public run(storage = new WebStorage()): OpenThreadsListSetup {
    const modeRule = new ThreadModeRule();
    const guard = new ThreadGuard(new AskModeGuard(), modeRule, new LineContentGuard(), new ToolCallGuard());
    const store = new ThreadStore(new BrowserStorage(storage), guard);
    const resolves = new ResolveQueue();
    const list = new OpenThreadsList(store, new ThreadScopeParser(new RefKindGuard()), resolves);
    return { list, store, storage, resolves };
  }
}
