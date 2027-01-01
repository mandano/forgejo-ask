import { join } from "node:path";
import type ClockInterface from "@forgejo-ask/shared/ClockInterface";
import type DataPaths from "../files/DataPaths";
import type FileSystemInterface from "../files/FileSystemInterface";
import type RepoCacheRecordDto from "./RepoCacheRecordDto";
import type RepoCacheRecordGuard from "./RepoCacheRecordGuard";

/** One small JSON record per cached bare clone, so kept clones survive restarts and can expire. */
export default class RepoCacheIndex {
  public constructor(
    private readonly _files: FileSystemInterface,
    private readonly _paths: DataPaths,
    private readonly _guard: RepoCacheRecordGuard,
    private readonly _clock: ClockInterface,
  ) {}

  public async find(repo: string): Promise<RepoCacheRecordDto | undefined> {
    const path = this._paths.repoRecordFile(repo);
    const record = await this.read(path);
    return record?.repo === repo ? record : undefined;
  }

  /** Stamps the repository as used now, and whether its clone is kept. */
  public async markUsed(repo: string, keep: boolean): Promise<void> {
    const lastUsedAt = this._clock.now().toISOString();
    await this.save({ repo, keep, lastUsedAt });
  }

  public async save(record: RepoCacheRecordDto): Promise<void> {
    const path = this._paths.repoRecordFile(record.repo);
    const text = JSON.stringify(record);
    await this._files.writeText(path, text);
  }

  public async remove(repo: string): Promise<void> {
    const path = this._paths.repoRecordFile(repo);
    await this._files.remove(path);
  }

  public async all(): Promise<RepoCacheRecordDto[]> {
    const folder = this._paths.reposDir();
    const names = await this._files.list(folder);
    const records: RepoCacheRecordDto[] = [];
    for (const name of names) {
      if (!name.endsWith(".json")) {
        continue;
      }

      const path = join(folder, name);
      const record = await this.read(path);
      if (record !== undefined) {
        records.push(record);
      }
    }

    return records;
  }

  private async read(path: string): Promise<RepoCacheRecordDto | undefined> {
    const text = await this._files.readText(path);
    if (text === undefined) {
      return undefined;
    }

    const value = this.tryParse(text);
    return this._guard.check(value);
  }

  private tryParse(text: string): unknown {
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  }
}
