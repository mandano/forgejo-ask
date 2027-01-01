import assert from "node:assert";
import { describe, it } from "node:test";
import AgentPromptBuilder from "../../src/agent/AgentPromptBuilder";
import CheckoutToolPolicyFactory from "../../src/agent/CheckoutToolPolicyFactory";
import WorkspaceToolGuard from "../../src/agent/WorkspaceToolGuard";
import AgentModeContext from "../../src/context/AgentModeContext";
import AskContext from "../../src/context/AskContext";
import DataContext from "../../src/context/DataContext";
import ModelCatalog from "../../src/models/ModelCatalog";
import ModelRouter from "../../src/models/ModelRouter";
import CheckoutFetcher from "../../src/sessions/CheckoutFetcher";
import IdGenerator from "../../src/sessions/IdGenerator";
import SessionPlanner from "../../src/sessions/SessionPlanner";
import CreateBackendConfig from "../config/CreateBackendConfig";
import CreateModelEntry from "../models/CreateModelEntry";
import CreateAppRuntime from "./CreateAppRuntime";

describe("AgentModeContext", function () {
  const runtime = new CreateAppRuntime().run();
  const ask = new AskContext(runtime);
  const ids = new IdGenerator();

  it("routes each question to its model's streamer", function () {
    const config = new CreateBackendConfig().run();
    const data = new DataContext(config, runtime);
    const { session, repo, local, system } = data;
    const fetcher = new CheckoutFetcher(repo.repos, local.finder);
    const planner = new SessionPlanner(session.registry, fetcher, repo.worktrees, session.transcripts, ids, system.lock, session.targets);
    const toolGuard = new WorkspaceToolGuard(system.files);
    const policies = new CheckoutToolPolicyFactory(toolGuard);
    const context = new AgentModeContext(config, runtime, data, ask);

    const streamer = context.streamer(planner, ask.agentPrompts, policies, AgentPromptBuilder.SYSTEM, "failed");

    assert.ok(streamer instanceof ModelRouter);
  });

  it("refuses an anthropic model without an effort", function () {
    const entry = new CreateModelEntry().run({ effort: undefined });
    const models = new ModelCatalog([entry], entry.id);
    const config = new CreateBackendConfig().run({ models });
    const data = new DataContext(config, runtime);
    const { session, repo, local, system } = data;
    const fetcher = new CheckoutFetcher(repo.repos, local.finder);
    const planner = new SessionPlanner(session.registry, fetcher, repo.worktrees, session.transcripts, ids, system.lock, session.targets);
    const toolGuard = new WorkspaceToolGuard(system.files);
    const policies = new CheckoutToolPolicyFactory(toolGuard);
    const context = new AgentModeContext(config, runtime, data, ask);

    assert.throws(() => context.streamer(planner, ask.agentPrompts, policies, AgentPromptBuilder.SYSTEM, "failed"), /has no effort/);
  });
});
