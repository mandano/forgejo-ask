import WorkspaceToolGuard from "../agent/WorkspaceToolGuard";
import type AskStreamerInterface from "../ask/AskStreamerInterface";
import type BackendConfig from "../config/BackendConfig";
import PullHeadLookup from "../git/PullHeadLookup";
import TargetCommitLookup from "../git/TargetCommitLookup";
import IdGenerator from "../sessions/IdGenerator";
import WorkingCopyPlanner from "../sessions/WorkingCopyPlanner";
import LocalGitReader from "../workingcopy/LocalGitReader";
import TrackedFileLister from "../workingcopy/TrackedFileLister";
import WorkingCopyPromptBuilder from "../workingcopy/WorkingCopyPromptBuilder";
import WorkingCopyStateFormatter from "../workingcopy/WorkingCopyStateFormatter";
import WorkingCopyStateReader from "../workingcopy/WorkingCopyStateReader";
import WorkingCopyToolPolicyFactory from "../workingcopy/WorkingCopyToolPolicyFactory";
import type AgentModeContext from "./AgentModeContext";
import type AskContext from "./AskContext";
import type DataContext from "./DataContext";

/** The `working-copy` mode: Claude Code reads the reviewer's own folder, only the files git tracks. */
export default class WorkingCopyModeContext {
  private static readonly FAILURE = "Could not open the local working copy.";

  public constructor(
    private readonly _config: BackendConfig,
    private readonly _data: DataContext,
    private readonly _ask: AskContext,
    private readonly _agent: AgentModeContext,
  ) {}

  public streamer(): AskStreamerInterface {
    const { system, repo, local, session } = this._data;
    const localGit = new LocalGitReader(system.git);
    const ids = new IdGenerator();
    const planner = new WorkingCopyPlanner(session.registry, local.finder, session.transcripts, ids, session.targets);
    const toolGuard = new WorkspaceToolGuard(system.files);
    const trackedFiles = new TrackedFileLister(localGit);
    const policies = new WorkingCopyToolPolicyFactory(toolGuard, trackedFiles, system.files);
    const pullHeads = new PullHeadLookup(system.git, repo.auth, this._config.forgejo);
    const targetCommits = new TargetCommitLookup(pullHeads);
    const reader = new WorkingCopyStateReader(localGit, targetCommits);
    const stateFormatter = new WorkingCopyStateFormatter();
    const prompts = new WorkingCopyPromptBuilder(this._ask.agentPrompts, reader, stateFormatter);
    return this._agent.streamer(planner, prompts, policies, WorkingCopyPromptBuilder.SYSTEM, WorkingCopyModeContext.FAILURE);
  }
}
