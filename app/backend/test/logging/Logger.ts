import type LoggerInterface from "../../src/logging/LoggerInterface";

export default class Logger implements LoggerInterface {
  public readonly infos: string[] = [];
  public readonly errors: string[] = [];

  public info(message: string): void {
    this.infos.push(message);
  }

  public error(message: string): void {
    this.errors.push(message);
  }
}
