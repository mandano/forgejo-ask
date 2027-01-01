import AnswerService from "../../src/app/AnswerService";
import AskController from "../../src/app/AskController";
import QuestionSettler from "../../src/app/QuestionSettler";
import AskTargetMatcher from "../../src/request/AskTargetMatcher";
import DiffAskRequests from "../../src/request/DiffAskRequests";
import type AskClient from "../backend/AskClient";
import CreateAskRequestBuilder from "../request/CreateAskRequestBuilder";
import CreatePrContext from "../request/CreatePrContext";
import DiffContextSource from "../request/DiffContextSource";
import WebStorage from "../storage/WebStorage";
import CreateThreadRepository from "../threads/CreateThreadRepository";
import ResolveQueue from "../threads/ResolveQueue";
import CreatePanelViewFactory from "../ui/CreatePanelViewFactory";
import Panel from "../ui/Panel";
import ThreadIndicators from "../ui/ThreadIndicators";
import CreateThreadLifecycle from "./CreateThreadLifecycle";
import CreateThreadModes from "./CreateThreadModes";
import LeaveWarning from "./LeaveWarning";
import type BackendCapabilities from "../../src/app/BackendCapabilities";
import type RepoSettingsStore from "../../src/settings/RepoSettingsStore";
import type CapabilitiesClient from "../backend/CapabilitiesClient";

type ControllerSetup = {
  controller: AskController;
  panel: Panel;
  indicators: ThreadIndicators;
  storage: WebStorage;
  resolves: ResolveQueue;
  /** Unknown until a test sets `capabilitiesClient.reply` and awaits `capabilities.refresh()`. */
  capabilities: BackendCapabilities;
  capabilitiesClient: CapabilitiesClient;
  repoSettings: RepoSettingsStore;
};

/** A controller over in-memory storage, a fixed PR context and the given client double. */
export default class CreateAskController {
  public run(client: AskClient, storage = new WebStorage()): ControllerSetup {
    const repository = new CreateThreadRepository().run(storage);
    const resolves = new ResolveQueue();
    const threads = new CreateThreadLifecycle().run(repository, resolves);
    const builder = new CreateAskRequestBuilder().run();
    const context = new DiffContextSource(new CreatePrContext().run());
    const modes = new CreateThreadModes().run();
    const answers = new AnswerService(new DiffAskRequests(context, builder), client, new LeaveWarning());
    const settler = new QuestionSettler(modes.modes, modes.models);
    const panel = new Panel();
    const indicators = new ThreadIndicators();
    const views = new CreatePanelViewFactory().run(modes);
    const controller = new AskController(threads, answers, settler, panel, views, indicators, new AskTargetMatcher());
    modes.capabilities.listen(controller);
    return {
      controller,
      panel,
      indicators,
      storage,
      resolves,
      capabilities: modes.capabilities,
      capabilitiesClient: modes.client,
      repoSettings: modes.repoSettings,
    };
  }
}
