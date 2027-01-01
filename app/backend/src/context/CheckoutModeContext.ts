import AgentPromptBuilder from "../agent/AgentPromptBuilder";
import CheckoutToolPolicyFactory from "../agent/CheckoutToolPolicyFactory";
import WorkspaceToolGuard from "../agent/WorkspaceToolGuard";
import type AskStreamerInterface from "../ask/AskStreamerInterface";
import CheckoutFetcher from "../sessions/CheckoutFetcher";
import IdGenerator from "../sessions/IdGenerator";
import SessionPlanner from "../sessions/SessionPlanner";
import type AgentModeContext from "./AgentModeContext";
import type AskContext from "./AskContext";
import type DataContext from "./DataContext";

/** The `checkout` mode: Claude Code reads a worktree of the PR, fetched from Forgejo into the repo cache. */
export default class CheckoutModeContext {
  private static readonly FAILURE = "Could not check out the code. Check the backend's Forgejo URL and token.";

  public constructor(
    private readonly _data: DataContext,
    private readonly _ask: AskContext,
    private readonly _agent: AgentModeContext,
  ) {}

  public streamer(): AskStreamerInterface {
    const { system, repo, local, session } = this._data;
    const fetcher = new CheckoutFetcher(repo.repos, local.finder);
    const ids = new IdGenerator();
    const planner = new SessionPlanner(session.registry, fetcher, repo.worktrees, session.transcripts, ids, system.lock, session.targets);
    const toolGuard = new WorkspaceToolGuard(system.files);
    const policies = new CheckoutToolPolicyFactory(toolGuard);
    return this._agent.streamer(planner, this._ask.agentPrompts, policies, AgentPromptBuilder.SYSTEM, CheckoutModeContext.FAILURE);
  }
}
