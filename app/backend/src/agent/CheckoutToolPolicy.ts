import type ToolPolicyInterface from "./ToolPolicyInterface";
import type WorkspaceToolGuard from "./WorkspaceToolGuard";

/** `checkout` mode: the read-only tools on paths inside the PR worktree; everything in it may be read. */
export default class CheckoutToolPolicy implements ToolPolicyInterface {
  public constructor(
    private readonly _guard: WorkspaceToolGuard,
    private readonly _root: string,
  ) {}

  public async before(toolName: string, input: unknown): Promise<string | undefined> {
    const reason = await this._guard.check(toolName, input, this._root);
    return reason;
  }

  public async after(): Promise<unknown> {
    return undefined;
  }
}
