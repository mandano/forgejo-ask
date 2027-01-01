import type ThreadScopeDto from "../threads/ThreadScopeDto";
import type AskTargetLabel from "./AskTargetLabel";

/** The target labels of each page kind, so a listed thread reads as the badge on its page would name it. */
type ScopeTargetLabels = Record<ThreadScopeDto["kind"], AskTargetLabel>;

export default ScopeTargetLabels;
