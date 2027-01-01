import AgentPromptBuilder from "../agent/AgentPromptBuilder";
import MovedCommitNote from "../agent/MovedCommitNote";
import CommitContextFormatter from "../ask/CommitContextFormatter";
import ContextFormatter from "../ask/ContextFormatter";
import DiffContextFormatter from "../ask/DiffContextFormatter";
import ErrorEventFactory from "../ask/ErrorEventFactory";
import FileContextFormatter from "../ask/FileContextFormatter";
import PrContextFormatter from "../ask/PrContextFormatter";
import type AppRuntime from "./AppRuntime";

/** What every mode needs to answer: the question's context as text, the agent prompts and the error events. */
export default class AskContext {
  private _formatter: ContextFormatter | undefined;
  private _agentPrompts: AgentPromptBuilder | undefined;
  private _errors: ErrorEventFactory | undefined;

  public constructor(private readonly _runtime: AppRuntime) {}

  /** One formatter per target kind: a PR, a commit page or a file view. */
  public get formatter(): ContextFormatter {
    if (this._formatter === undefined) {
      const diff = new DiffContextFormatter();
      const pr = new PrContextFormatter(diff);
      const commit = new CommitContextFormatter(diff);
      const file = new FileContextFormatter();
      this._formatter = new ContextFormatter(pr, commit, file);
    }

    return this._formatter;
  }

  public get agentPrompts(): AgentPromptBuilder {
    if (this._agentPrompts === undefined) {
      const movedCommit = new MovedCommitNote();
      this._agentPrompts = new AgentPromptBuilder(this.formatter, movedCommit);
    }

    return this._agentPrompts;
  }

  public get errors(): ErrorEventFactory {
    if (this._errors === undefined) {
      this._errors = new ErrorEventFactory(this._runtime.logger);
    }

    return this._errors;
  }
}
