import { homedir } from "node:os";
import { query } from "@anthropic-ai/claude-agent-sdk";
import SystemClock from "@forgejo-ask/shared/SystemClock";
import AppContextLoader from "./context/AppContextLoader";
import type AppRuntime from "./context/AppRuntime";
import ConsoleLogger from "./logging/ConsoleLogger";
import CommandRunner from "./secrets/CommandRunner";

const clock = new SystemClock();
const logger = new ConsoleLogger(console, clock);
const runtime: AppRuntime = {
  env: process.env,
  home: homedir(),
  clock,
  logger,
  query,
  fetch: globalThis.fetch,
};
const commands = new CommandRunner();
const loader = new AppContextLoader(runtime, commands);
const context = await loader.load();
await context.start();

async function shutdown(): Promise<void> {
  await context.stop();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
