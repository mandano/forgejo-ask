import type ForgejoInstanceDto from "../forgejo/ForgejoInstanceDto";
import ForgejoInstances from "../forgejo/ForgejoInstances";
import PerOriginSetting from "./PerOriginSetting";

type Environment = Record<string, string | undefined>;

/** Reads the Forgejo instances: the allowed origins, and for each its clone URL and its token. */
export default class ForgejoInstancesLoader {
  private static readonly ORIGINS = "FORGEJO_ASK_ALLOWED_ORIGIN";
  private static readonly URLS = "FORGEJO_ASK_FORGEJO_URL";
  private static readonly TOKENS = "FORGEJO_ASK_FORGEJO_TOKEN";

  public constructor(private readonly _env: Environment) {}

  public load(): ForgejoInstances {
    const origins = this.origins();
    const urls = this.values(ForgejoInstancesLoader.URLS, origins);
    const tokens = this.values(ForgejoInstancesLoader.TOKENS, origins);
    const instances: ForgejoInstanceDto[] = [];
    for (const origin of origins) {
      const rawUrl = urls.get(origin) ?? origin;
      const url = this.cloneBase(rawUrl);
      const instance: ForgejoInstanceDto = { origin, url };
      const token = tokens.get(origin);
      if (token !== undefined) {
        instance.token = token;
      }
      instances.push(instance);
    }

    return new ForgejoInstances(instances);
  }

  private values(name: string, origins: readonly string[]): Map<string, string> {
    const setting = new PerOriginSetting(name);
    return setting.read(this._env[name], origins);
  }

  private origins(): string[] {
    const raw = this._env[ForgejoInstancesLoader.ORIGINS] ?? "";
    const origins: string[] = [];
    for (const entry of raw.split(",")) {
      const text = entry.trim();
      if (text === "") {
        continue;
      }

      const url = this.httpUrl(ForgejoInstancesLoader.ORIGINS, text);
      if (!origins.includes(url.origin)) {
        origins.push(url.origin);
      }
    }

    if (origins.length === 0) {
      throw new Error(`${ForgejoInstancesLoader.ORIGINS} must be set, for example https://forgejo.example.org`);
    }

    return origins;
  }

  /** Defaults to the origin: the browser and the backend usually reach Forgejo the same way. */
  private cloneBase(raw: string): string {
    const url = this.httpUrl(ForgejoInstancesLoader.URLS, raw);
    return url.href.replace(/\/+$/, "");
  }

  private httpUrl(name: string, raw: string): URL {
    const url = URL.canParse(raw) ? new URL(raw) : undefined;
    if (url === undefined || (url.protocol !== "http:" && url.protocol !== "https:")) {
      throw new Error(`${name} must hold http(s) URLs, got "${raw}"`);
    }

    return url;
  }
}
