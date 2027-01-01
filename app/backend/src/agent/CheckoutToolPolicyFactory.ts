import CheckoutToolPolicy from "./CheckoutToolPolicy";
import type ToolPolicyFactoryInterface from "./ToolPolicyFactoryInterface";
import type ToolPolicyInterface from "./ToolPolicyInterface";
import type WorkspaceToolGuard from "./WorkspaceToolGuard";

/** One `CheckoutToolPolicy` per run, for its worktree. */
export default class CheckoutToolPolicyFactory implements ToolPolicyFactoryInterface {
  public constructor(private readonly _guard: WorkspaceToolGuard) {}

  public create(root: string): ToolPolicyInterface {
    return new CheckoutToolPolicy(this._guard, root);
  }
}
