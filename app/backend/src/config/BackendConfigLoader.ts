import { isAbsolute, join } from "node:path";
import type AskMode from "@forgejo-ask/shared/AskMode";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type ModelCatalogLoader from "../models/ModelCatalogLoader";
import type BackendConfig from "./BackendConfig";
import ForgejoInstancesLoader from "./ForgejoInstancesLoader";

type Environment = Record<string, string | undefined>;

/** Reads the backend settings from environment variables (`.env` is loaded by Node). */
export default class BackendConfigLoader {
  private static readonly MODE_ALIASES: ReadonlyMap<string, AskMode> = new Map<string, AskMode>([
    ["api", "diff"],
    ["agent", "checkout"],
  ]);
  private static readonly REMOVED_MODE = "working-copy";
  private static readonly MIN_SECRET_LENGTH = 16;
  private static readonly DEFAULT_HOST = "127.0.0.1";
  private static readonly HOSTS: readonly string[] = [BackendConfigLoader.DEFAULT_HOST, "0.0.0.0"];
  private static readonly DEFAULT_REPO_CACHE_DAYS = 14;
  private static readonly DEFAULT_SESSION_DAYS = 30;
  private static readonly MAX_DAYS = 365;

  public constructor(
    private readonly _env: Environment,
    private readonly _homeDir: string,
    private readonly _models: ModelCatalogLoader,
  ) {}

  public load(): BackendConfig {
    const instances = new ForgejoInstancesLoader(this._env);
    const forgejo = instances.load();
    const modes = this.modes();

    return {
      host: this.host(),
      port: this.port(),
      secret: this.secret(),
      forgejo,
      models: this._models.load(this._env),
      maxBodyBytes: 4 * 1024 * 1024,
      defaultMode: this.defaultMode(modes),
      modes,
      dataDir: this.dataDir(),
      repoCacheDays: this.days("FORGEJO_ASK_REPO_CACHE_DAYS", BackendConfigLoader.DEFAULT_REPO_CACHE_DAYS),
      sessionDays: this.days("FORGEJO_ASK_SESSION_DAYS", BackendConfigLoader.DEFAULT_SESSION_DAYS),
      localRoots: this.localRoots(),
      audit: this.audit(),
    };
  }

  /** Strict, so a typo can't leave the audit log off unnoticed. */
  private audit(): boolean {
    const raw = this._env.FORGEJO_ASK_AUDIT || "off";
    if (raw !== "on" && raw !== "off") {
      throw new Error(`FORGEJO_ASK_AUDIT must be on or off, got "${raw}"`);
    }

    return raw === "on";
  }

  /** `:`-separated, like `PATH`. Relative folders are refused, so the scan never depends on the working folder. */
  private localRoots(): string[] {
    const raw = this._env.FORGEJO_ASK_LOCAL_ROOTS ?? "";
    const roots: string[] = [];
    for (const entry of raw.split(":")) {
      const root = entry.trim();
      if (root === "") {
        continue;
      }

      if (!isAbsolute(root)) {
        throw new Error(`FORGEJO_ASK_LOCAL_ROOTS must list absolute folders, got "${root}"`);
      }
      roots.push(root);
    }

    return roots;
  }

  private defaultMode(modes: AskMode[]): AskMode {
    const raw = this._env.FORGEJO_ASK_MODE || "checkout";
    const mode = this.modeNamed(raw, "FORGEJO_ASK_MODE");
    if (!modes.includes(mode)) {
      throw new Error(`FORGEJO_ASK_MODE "${raw}" must be one of FORGEJO_ASK_MODES (${modes.join(", ")})`);
    }

    return mode;
  }

  private modes(): AskMode[] {
    const raw = this._env.FORGEJO_ASK_MODES || "diff,checkout";
    const modes: AskMode[] = [];
    for (const entry of raw.split(",")) {
      const name = entry.trim();
      if (name === "") {
        continue;
      }

      const mode = this.modeNamed(name, "FORGEJO_ASK_MODES");
      if (!modes.includes(mode)) {
        modes.push(mode);
      }
    }

    if (modes.length === 0) {
      throw new Error("FORGEJO_ASK_MODES must list at least one mode");
    }

    return modes;
  }

  /** Accepts the old names `api` and `agent` as aliases. The removed mode gets its own message, so an old `.env` says what to change. */
  private modeNamed(name: string, variable: string): AskMode {
    if (name === BackendConfigLoader.REMOVED_MODE) {
      throw new Error(`${variable} names ${name}, a mode that was removed; use checkout to let the agent read the code`);
    }

    const canonical = BackendConfigLoader.MODE_ALIASES.get(name) ?? name;
    for (const mode of AskModeGuard.MODES) {
      if (mode === canonical) {
        return mode;
      }
    }

    throw new Error(`${variable} must name modes of ${AskModeGuard.MODES.join(", ")}, got "${name}"`);
  }

  private dataDir(): string {
    const configured = this._env.FORGEJO_ASK_DATA_DIR;
    if (configured !== undefined && configured !== "") {
      return configured;
    }

    const cache = this._env.XDG_CACHE_HOME || join(this._homeDir, ".cache");
    return join(cache, "forgejo-ask");
  }

  /** A whole number of days from 1 to `MAX_DAYS` in the variable, or the fallback when it is unset. */
  private days(name: string, fallback: number): number {
    const raw = this._env[name];
    if (raw === undefined || raw === "") {
      return fallback;
    }

    const days = Number(raw);
    if (!Number.isInteger(days) || days < 1 || days > BackendConfigLoader.MAX_DAYS) {
      throw new Error(`${name} must be a whole number of days from 1 to ${BackendConfigLoader.MAX_DAYS}, got "${raw}"`);
    }

    return days;
  }

  /** Only loopback, or all addresses for a container whose published port is bound to the host's loopback. */
  private host(): string {
    const raw = this._env.FORGEJO_ASK_HOST || BackendConfigLoader.DEFAULT_HOST;
    if (!BackendConfigLoader.HOSTS.includes(raw)) {
      throw new Error(`FORGEJO_ASK_HOST must be one of ${BackendConfigLoader.HOSTS.join(", ")}, got "${raw}"`);
    }

    return raw;
  }

  private port(): number {
    const raw = this._env.FORGEJO_ASK_PORT;
    if (raw === undefined || raw === "") {
      return AskProtocol.DEFAULT_PORT;
    }

    const port = Number(raw);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error(`FORGEJO_ASK_PORT must be a port number, got "${raw}"`);
    }

    return port;
  }

  private secret(): string {
    const secret = this._env.FORGEJO_ASK_SECRET ?? "";
    if (secret.length < BackendConfigLoader.MIN_SECRET_LENGTH) {
      throw new Error(`FORGEJO_ASK_SECRET must be set, in .env or the keyring, to at least ${BackendConfigLoader.MIN_SECRET_LENGTH} characters`);
    }

    return secret;
  }
}
