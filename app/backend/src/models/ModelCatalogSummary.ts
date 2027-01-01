import type ModelCatalog from "./ModelCatalog";
import type ModelEntryDto from "./ModelEntryDto";

/** One log line about the models: ids, providers and model names; of a base URL only the host, and never a key. */
export default class ModelCatalogSummary {
  public describe(catalog: ModelCatalog): string {
    const parts: string[] = [];
    for (const entry of catalog.entries) {
      const part = this.describeEntry(entry);
      parts.push(part);
    }

    return `models ${parts.join(", ")} (default ${catalog.defaultEntry.id})`;
  }

  private describeEntry(entry: ModelEntryDto): string {
    const details = [entry.provider, entry.model];
    if (entry.effort !== undefined) {
      details.push(`effort ${entry.effort}`);
    }
    if (entry.baseUrl !== undefined) {
      const url = new URL(entry.baseUrl);
      details.push(`at ${url.host}`);
    }

    return `${entry.id} (${details.join(", ")})`;
  }
}
