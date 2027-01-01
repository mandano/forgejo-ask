import ModelCatalog from "./ModelCatalog";
import type ModelEntryDto from "./ModelEntryDto";
import type ModelEntryParser from "./ModelEntryParser";

/**
 * Builds the model catalog from `FORGEJO_ASK_MODELS` (a JSON list) and `FORGEJO_ASK_DEFAULT_MODEL`.
 * Without a list, `FORGEJO_ASK_MODEL` and `FORGEJO_ASK_EFFORT` make a single Anthropic entry, so older `.env` files keep working.
 */
export default class ModelCatalogLoader {
  private static readonly FALLBACK_MODEL = "claude-opus-5-5";

  public constructor(private readonly _parser: ModelEntryParser) {}

  public load(env: Record<string, string | undefined>): ModelCatalog {
    const list = env.FORGEJO_ASK_MODELS?.trim() ?? "";
    const entries = list === "" ? this.fallbackEntries(env) : this.listedEntries(list, env);
    const [first] = entries;
    if (first === undefined) {
      throw new Error("FORGEJO_ASK_MODELS must be a JSON list with at least one entry");
    }

    const defaultId = env.FORGEJO_ASK_DEFAULT_MODEL || first.id;
    const ids = this.ids(entries);
    if (!ids.includes(defaultId)) {
      throw new Error(`FORGEJO_ASK_DEFAULT_MODEL "${defaultId}" must be one of the model ids (${ids.join(", ")})`);
    }

    return new ModelCatalog(entries, defaultId);
  }

  private fallbackEntries(env: Record<string, string | undefined>): ModelEntryDto[] {
    const model = env.FORGEJO_ASK_MODEL || ModelCatalogLoader.FALLBACK_MODEL;
    const raw = { id: model, provider: "anthropic", model, effort: env.FORGEJO_ASK_EFFORT || undefined };
    const entry = this._parser.parse(raw, "FORGEJO_ASK_MODEL / FORGEJO_ASK_EFFORT");
    return [entry];
  }

  private listedEntries(list: string, env: Record<string, string | undefined>): ModelEntryDto[] {
    if (env.FORGEJO_ASK_MODEL || env.FORGEJO_ASK_EFFORT) {
      throw new Error("FORGEJO_ASK_MODEL and FORGEJO_ASK_EFFORT only apply without FORGEJO_ASK_MODELS; set model and effort in its entries");
    }

    const parsed = this.parseJson(list);
    if (!Array.isArray(parsed)) {
      throw new Error("FORGEJO_ASK_MODELS must be a JSON list with at least one entry");
    }

    const entries: ModelEntryDto[] = [];
    for (const [index, raw] of parsed.entries()) {
      const entry = this._parser.parse(raw, `FORGEJO_ASK_MODELS entry ${index + 1}`);
      const ids = this.ids(entries);
      if (ids.includes(entry.id)) {
        throw new Error(`FORGEJO_ASK_MODELS lists the id "${entry.id}" twice`);
      }
      entries.push(entry);
    }

    return entries;
  }

  private ids(entries: readonly ModelEntryDto[]): string[] {
    const ids: string[] = [];
    for (const entry of entries) {
      ids.push(entry.id);
    }

    return ids;
  }

  /** The parser's own message quotes the input, which may hold a key pasted by mistake, so it is dropped. */
  private parseJson(list: string): unknown {
    try {
      return JSON.parse(list);
    } catch {
      throw new Error("FORGEJO_ASK_MODELS is not valid JSON");
    }
  }
}
