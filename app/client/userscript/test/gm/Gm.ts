import type GmApi from "../../src/gm/GmApi";
import GmXhr from "../backend/GmXhr";

/** The userscript manager's functions in memory: values in a map, menu commands recorded, requests recorded by `xhr`. */
export default class Gm {
  public readonly values = new Map<string, unknown>();
  public readonly commands: { name: string; onClick: () => void }[] = [];
  public readonly xhr = new GmXhr();

  public constructor(private readonly _scriptHandler?: string) {}

  public api(): GmApi {
    return {
      scriptHandler: this._scriptHandler,
      getValue: (key, defaultValue) => this.getValue(key, defaultValue),
      setValue: (key, value) => this.setValue(key, value),
      deleteValue: (key) => this.deleteValue(key),
      xmlhttpRequest: (details) => this.xhr.run(details),
      registerMenuCommand: (name, onClick) => this.registerMenuCommand(name, onClick),
    };
  }

  private getValue(key: string, defaultValue: unknown): unknown {
    return this.values.has(key) ? this.values.get(key) : defaultValue;
  }

  private setValue(key: string, value: unknown): void {
    this.values.set(key, value);
  }

  private deleteValue(key: string): void {
    this.values.delete(key);
  }

  private registerMenuCommand(name: string, onClick: () => void): number {
    this.commands.push({ name, onClick });
    return this.commands.length;
  }
}
