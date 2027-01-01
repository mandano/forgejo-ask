import type ToolPolicyFactoryInterface from "../agent/ToolPolicyFactoryInterface";
import type ToolPolicyInterface from "../agent/ToolPolicyInterface";
import type WorkspaceToolGuard from "../agent/WorkspaceToolGuard";
import type FileSystemInterface from "../files/FileSystemInterface";
import GrepContentFilter from "./GrepContentFilter";
import LazyTrackedFiles from "./LazyTrackedFiles";
import SearchResultFilter from "./SearchResultFilter";
import type TrackedFileLister from "./TrackedFileLister";
import TrackedPathCheck from "./TrackedPathCheck";
import WorkingCopyToolPolicy from "./WorkingCopyToolPolicy";

/** Wires one `WorkingCopyToolPolicy` per run; the tracked files are listed again for every run. */
export default class WorkingCopyToolPolicyFactory implements ToolPolicyFactoryInterface {
  public constructor(
    private readonly _guard: WorkspaceToolGuard,
    private readonly _lister: TrackedFileLister,
    private readonly _files: FileSystemInterface,
  ) {}

  public create(root: string): ToolPolicyInterface {
    const tracked = new LazyTrackedFiles(this._lister, root);
    const check = new TrackedPathCheck(this._files, tracked, root);
    const content = new GrepContentFilter(check, this._files, root);
    const results = new SearchResultFilter(check, content);
    return new WorkingCopyToolPolicy(this._guard, check, results, root);
  }
}
