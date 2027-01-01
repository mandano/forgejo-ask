import type ModelBaseUrlPolicy from "./ModelBaseUrlPolicy";
import type ModelEffort from "./ModelEffort";
import type ModelEntryDto from "./ModelEntryDto";
import type ModelProviderDto from "./ModelProviderDto";
import type ModelProviders from "./ModelProviders";

/**
 * Turns one untrusted entry of `FORGEJO_ASK_MODELS` into a `ModelEntryDto`, filling in the provider's defaults.
 * Errors name the entry and the field, never a value, so a key pasted by mistake doesn't reach the log.
 */
export default class ModelEntryParser {
  public static readonly ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$/;
  private static readonly KEY_ENV_PATTERN = /^[A-Z_][A-Z0-9_]*$/;
  private static readonly FIELDS: readonly string[] = ["id", "label", "provider", "model", "effort", "baseUrl", "keyEnv", "retention"];

  public constructor(
    private readonly _providers: ModelProviders,
    private readonly _baseUrls: ModelBaseUrlPolicy,
  ) {}

  public parse(raw: unknown, where: string): ModelEntryDto {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      throw new Error(`${where} must be an object`);
    }

    this.checkFields(raw, where);
    const id = this.id(raw, where);
    const provider = this.provider(raw, where);
    const model = this.requiredText(raw, "model", where);
    const baseUrl = this.baseUrl(raw, where);
    return {
      id,
      label: this.optionalText(raw, "label", where) ?? model,
      provider: provider.name,
      model,
      effort: this.effort(raw, provider, where),
      baseUrl,
      keyEnv: this.keyEnv(raw, provider, where),
      retention: this.retention(raw, provider, baseUrl, where),
    };
  }

  private checkFields(raw: object, where: string): void {
    for (const field of Object.keys(raw)) {
      if (!ModelEntryParser.FIELDS.includes(field)) {
        throw new Error(`${where} has an unknown field "${field}"; allowed are ${ModelEntryParser.FIELDS.join(", ")}`);
      }
    }
  }

  private id(raw: object, where: string): string {
    const id = this.requiredText(raw, "id", where);
    if (!ModelEntryParser.ID_PATTERN.test(id)) {
      throw new Error(`${where}: id must be letters, digits and . _ : - (at most 100), starting with a letter or digit`);
    }

    return id;
  }

  private provider(raw: object, where: string): ModelProviderDto {
    const value = "provider" in raw ? raw.provider : undefined;
    const provider = this._providers.find(value);
    if (provider === undefined) {
      const names = this._providers.names();
      throw new Error(`${where}: provider must be one of ${names.join(", ")}`);
    }

    return provider;
  }

  private effort(raw: object, provider: ModelProviderDto, where: string): ModelEffort | undefined {
    const value = this.optionalText(raw, "effort", where);
    if (value === undefined) {
      return provider.defaultEffort;
    }

    for (const effort of provider.efforts) {
      if (effort === value) {
        return effort;
      }
    }

    throw new Error(`${where}: effort for provider ${provider.name} must be one of ${provider.efforts.join(", ")}`);
  }

  private baseUrl(raw: object, where: string): string | undefined {
    const value = this.optionalText(raw, "baseUrl", where);
    if (value === undefined) {
      return undefined;
    }

    return this._baseUrls.check(value, where);
  }

  /** JSON `null` means the endpoint needs no key, as a local server doesn't. */
  private keyEnv(raw: object, provider: ModelProviderDto, where: string): string | undefined {
    if ("keyEnv" in raw && raw.keyEnv === null) {
      return undefined;
    }

    const name = this.optionalText(raw, "keyEnv", where) ?? provider.defaultKeyEnv;
    if (!ModelEntryParser.KEY_ENV_PATTERN.test(name)) {
      throw new Error(`${where}: keyEnv must be the name of an environment variable, such as OPENAI_API_KEY, or null`);
    }

    // The backend's own secrets must never be sent to a model provider.
    if (name.startsWith("FORGEJO_ASK_")) {
      throw new Error(`${where}: keyEnv must not name a FORGEJO_ASK_ variable`);
    }

    return name;
  }

  /** The provider's default holds only for its own endpoint; another base URL may send the data anywhere. */
  private retention(raw: object, provider: ModelProviderDto, baseUrl: string | undefined, where: string): string {
    const value = this.optionalText(raw, "retention", where);
    if (value !== undefined) {
      return value;
    }

    if (baseUrl === undefined && provider.defaultRetention !== undefined) {
      return provider.defaultRetention;
    }

    throw new Error(`${where}: retention must say where the data goes, for example "local, nothing leaves this machine"`);
  }

  private requiredText(raw: object, field: string, where: string): string {
    const value = this.optionalText(raw, field, where);
    if (value === undefined) {
      throw new Error(`${where}: ${field} must be set`);
    }

    return value;
  }

  private optionalText(raw: object, field: string, where: string): string | undefined {
    const value: unknown = Reflect.get(raw, field);
    if (value === undefined) {
      return undefined;
    }

    if (typeof value !== "string" || value.trim() === "") {
      throw new Error(`${where}: ${field} must be a non-empty string`);
    }

    return value.trim();
  }
}
