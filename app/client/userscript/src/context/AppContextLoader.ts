import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import CommitLocationParser from "../forgejo/CommitLocationParser";
import CommitShaReader from "../forgejo/CommitShaReader";
import FileCommitReader from "../forgejo/FileCommitReader";
import FileLocationReader from "../forgejo/FileLocationReader";
import FileViewPathParser from "../forgejo/FileViewPathParser";
import ForgejoSelectors from "../forgejo/ForgejoSelectors";
import PageLocationReader from "../forgejo/PageLocationReader";
import PrLocationParser from "../forgejo/PrLocationParser";
import AppContext from "./AppContext";
import type AppRuntime from "./AppRuntime";
import type ScriptPage from "./ScriptPage";

/** Reads which page this is and where its buttons go, and returns the userscript's context. */
export default class AppContextLoader {
  public constructor(private readonly _runtime: AppRuntime) {}

  public load(): AppContext {
    const page = this.readPage();
    return new AppContext(this._runtime, page);
  }

  private readPage(): ScriptPage {
    const document = this._runtime.document;
    const reader = this.locationReader();
    const location = reader.read(this._runtime.pathname, document);
    if (location === undefined) {
      return {};
    }

    // A diff's buttons go below its file list, a file view's into the file's box.
    const selector = location.kind === "file" ? ForgejoSelectors.FILE_VIEW_BOX : ForgejoSelectors.DIFF_ROOT;
    const root = document.querySelector(selector) ?? undefined;
    return { location, root };
  }

  private locationReader(): PageLocationReader {
    const refKinds = new RefKindGuard();
    const paths = new FileViewPathParser(refKinds);
    const fileCommits = new FileCommitReader();
    const files = new FileLocationReader(paths, fileCommits);
    const prs = new PrLocationParser();
    const commits = new CommitLocationParser();
    const shas = new CommitShaReader();
    return new PageLocationReader(prs, commits, shas, files);
  }
}
