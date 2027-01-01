import type ModelCatalog from "./ModelCatalog";
import type ModelEntryDto from "./ModelEntryDto";
import ModelProviders from "./ModelProviders";

/** Where the catalog's entries send their requests, resolved as the answerers and Claude Code do. */
export default class ModelEndpoints {
  public constructor(private readonly _env: Record<string, string | undefined>) {}

  /** The base URLs, each once. */
  public urls(catalog: ModelCatalog): string[] {
    const urls: string[] = [];
    for (const entry of catalog.entries) {
      const url = this.urlOf(entry);
      if (!urls.includes(url)) {
        urls.push(url);
      }
    }

    return urls;
  }

  private urlOf(entry: ModelEntryDto): string {
    if (entry.baseUrl !== undefined) {
      return entry.baseUrl;
    }

    if (entry.provider === "openai-compatible") {
      return ModelProviders.OPENAI_BASE_URL;
    }

    return this._env.ANTHROPIC_BASE_URL || ModelProviders.ANTHROPIC_BASE_URL;
  }
}
