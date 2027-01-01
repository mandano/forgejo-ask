import type AskMode from "@forgejo-ask/shared/AskMode";
import type AskStreamerInterface from "../ask/AskStreamerInterface";
import ModeRouter from "../ask/ModeRouter";
import AuditingAskStreamer from "../audit/AuditingAskStreamer";
import AuditLineFormatter from "../audit/AuditLineFormatter";
import AuditLog from "../audit/AuditLog";
import type BackendConfig from "../config/BackendConfig";
import AgentModeContext from "./AgentModeContext";
import type AppRuntime from "./AppRuntime";
import AskContext from "./AskContext";
import CheckoutModeContext from "./CheckoutModeContext";
import type DataContext from "./DataContext";
import DiffModeContext from "./DiffModeContext";
import WorkingCopyModeContext from "./WorkingCopyModeContext";

/** Answers a question in the mode it asks for. Only the allowed modes are wired, so a disabled mode needs none of its credentials. */
export default class ModesContext {
  private _streamer: AskStreamerInterface | undefined;

  public constructor(
    private readonly _config: BackendConfig,
    private readonly _runtime: AppRuntime,
    private readonly _data: DataContext,
  ) {}

  public get streamer(): AskStreamerInterface {
    if (this._streamer === undefined) {
      const streamers = this.modeStreamers();
      const router = new ModeRouter(this._config.defaultMode, streamers);
      this._streamer = this._config.audit ? this.audited(router) : router;
    }

    return this._streamer;
  }

  private audited(streamer: AskStreamerInterface): AuditingAskStreamer {
    const lines = new AuditLineFormatter();
    const log = new AuditLog(this._runtime.logger, lines);
    return new AuditingAskStreamer(streamer, log, this._config.defaultMode);
  }

  private modeStreamers(): Map<AskMode, AskStreamerInterface> {
    const config = this._config;
    const ask = new AskContext(this._runtime);
    const agent = new AgentModeContext(config, this._runtime, this._data, ask);
    const streamers = new Map<AskMode, AskStreamerInterface>();
    if (config.modes.includes("diff")) {
      const diff = new DiffModeContext(config, this._runtime, ask);
      const diffStreamer = diff.streamer();
      streamers.set("diff", diffStreamer);
    }
    if (config.modes.includes("checkout")) {
      const checkout = new CheckoutModeContext(this._data, ask, agent);
      const checkoutStreamer = checkout.streamer();
      streamers.set("checkout", checkoutStreamer);
    }
    if (config.modes.includes("working-copy")) {
      const workingCopy = new WorkingCopyModeContext(config, this._data, ask, agent);
      const workingCopyStreamer = workingCopy.streamer();
      streamers.set("working-copy", workingCopyStreamer);
    }

    return streamers;
  }
}
