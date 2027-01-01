import { parseEnv } from "node:util";
import type SigningKeysDto from "./SigningKeysDto";

/**
 * Finds the two keys in the environment, then in the text of `.env`. Only these two are taken from
 * the file, so the backend's secrets in it never reach `web-ext`.
 */
export default class SigningKeys {
  public constructor(
    private readonly _env: Record<string, string | undefined>,
    private readonly _envFile: string,
  ) {}

  public run(): SigningKeysDto {
    return {
      WEB_EXT_API_KEY: this.find("WEB_EXT_API_KEY"),
      WEB_EXT_API_SECRET: this.find("WEB_EXT_API_SECRET"),
    };
  }

  private find(name: string): string {
    const file = parseEnv(this._envFile);
    const value = this._env[name] || file[name];
    if (!value) {
      throw new Error(`${name} must be set, in the environment or in .env`);
    }

    return value;
  }
}
