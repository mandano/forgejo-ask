import type ClockInterface from "@forgejo-ask/shared/ClockInterface";
import type LoggerInterface from "./LoggerInterface";

type ConsoleSink = {
  log(line: string): void;
  error(line: string): void;
};

export default class ConsoleLogger implements LoggerInterface {
  public constructor(
    private readonly _sink: ConsoleSink,
    private readonly _clock: ClockInterface,
  ) {}

  public info(message: string, context: string): void {
    const line = this.line("INFO", message, context);
    this._sink.log(line);
  }

  public error(message: string, context: string): void {
    const line = this.line("ERROR", message, context);
    this._sink.error(line);
  }

  private line(level: string, message: string, context: string): string {
    const time = this._clock.now().toISOString();
    return `${time} ${level} [${context}] ${message}`;
  }
}
