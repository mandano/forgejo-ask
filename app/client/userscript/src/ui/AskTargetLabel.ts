import type AskTargetDto from "../request/AskTargetDto";
import type PageProfileDto from "./PageProfileDto";

export default class AskTargetLabel {
  public constructor(private readonly _profile: PageProfileDto) {}

  public format(target: AskTargetDto): string {
    if (target.filePath === undefined) {
      return this._profile.wholeLabel;
    }

    if (target.line === undefined) {
      return `${target.filePath} · whole file`;
    }

    const label = `${target.filePath} · line ${target.line.number}${this.version(target)}`;
    return target.orphaned === true ? `${label} · ${this._profile.orphanedLabel}` : label;
  }

  private version(target: AskTargetDto): string {
    if (!this._profile.lineSides || target.line === undefined) {
      return "";
    }

    return target.line.side === "left" ? " (old)" : " (new)";
  }
}
