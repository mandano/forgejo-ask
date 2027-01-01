import { join } from "node:path";
import type DataPaths from "../../../../src/files/DataPaths";
import NodeFileSystem from "../../../../src/files/NodeFileSystem";

/** Writes a transcript where Claude Code keeps it in a session's config folder. */
export default class CreateTranscript {
  public async run(paths: DataPaths, sessionId: string, text = '{"type":"user"}\n'): Promise<void> {
    const configDir = paths.agentConfigDir(sessionId);
    const transcript = join(configDir, "projects", "-data-worktrees-w1", `${sessionId}.jsonl`);
    await new NodeFileSystem().writeText(transcript, text);
  }
}
