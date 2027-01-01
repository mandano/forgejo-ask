import { join } from "node:path";
import type TranscriptStoreInterface from "../../../agent/TranscriptStoreInterface";
import type DataPaths from "../../../files/DataPaths";
import type FileSystemInterface from "../../../files/FileSystemInterface";

/**
 * Each session runs Claude Code with its own config folder (`CLAUDE_CONFIG_DIR`), so its transcript
 * is `<config>/projects/<encoded cwd>/<id>.jsonl`. Removing a session deletes that whole folder: the
 * transcript, its project folder and whatever else Claude Code wrote there (plugin store, backups).
 * Nothing outside the data folder is touched, so another Claude Code session is never affected.
 */
export default class TranscriptStore implements TranscriptStoreInterface {
  public constructor(
    private readonly _files: FileSystemInterface,
    private readonly _paths: DataPaths,
  ) {}

  public async exists(sessionId: string): Promise<boolean> {
    const configDir = this._paths.agentConfigDir(sessionId);
    const projects = join(configDir, "projects");
    const folders = await this._files.list(projects);
    for (const folder of folders) {
      const transcript = join(projects, folder, `${sessionId}.jsonl`);
      if (await this.hasText(transcript)) {
        return true;
      }
    }

    return false;
  }

  public async remove(sessionId: string): Promise<void> {
    const configDir = this._paths.agentConfigDir(sessionId);
    await this._files.remove(configDir);
  }

  /** An empty transcript can't be resumed, so it counts as missing. */
  private async hasText(path: string): Promise<boolean> {
    const text = await this._files.readText(path);
    return text !== undefined && text.trim() !== "";
  }
}
