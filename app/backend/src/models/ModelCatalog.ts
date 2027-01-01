import type ModelEntryDto from "./ModelEntryDto";

/** The models the backend owner allows. A request may only pick one of these. */
export default class ModelCatalog {
  private readonly _default: ModelEntryDto;

  public constructor(
    private readonly _entries: readonly ModelEntryDto[],
    defaultId: string,
  ) {
    const entry = this.find(defaultId);
    if (entry === undefined) {
      throw new Error(`The default model "${defaultId}" is not in the model list`);
    }

    this._default = entry;
  }

  public get entries(): readonly ModelEntryDto[] {
    return this._entries;
  }

  /** The model of a request or thread that names none. */
  public get defaultEntry(): ModelEntryDto {
    return this._default;
  }

  public find(id: string): ModelEntryDto | undefined {
    for (const entry of this._entries) {
      if (entry.id === id) {
        return entry;
      }
    }

    return undefined;
  }

  /** The variables that hold the entries' keys, each once. */
  public keyEnvs(): string[] {
    const names: string[] = [];
    for (const entry of this._entries) {
      if (entry.keyEnv !== undefined && !names.includes(entry.keyEnv)) {
        names.push(entry.keyEnv);
      }
    }

    return names;
  }

  /** The entries' own base URLs; entries on their provider's default endpoint have none. */
  public baseUrls(): string[] {
    const urls: string[] = [];
    for (const entry of this._entries) {
      if (entry.baseUrl !== undefined) {
        urls.push(entry.baseUrl);
      }
    }

    return urls;
  }
}
