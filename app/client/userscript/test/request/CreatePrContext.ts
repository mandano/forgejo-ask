import type DiffContextDto from "../../src/request/DiffContextDto";
import UnifiedDiffParser from "../../src/diff/UnifiedDiffParser";
import CreateDiff from "../diff/CreateDiff";

export default class CreatePrContext {
  public run(rawDiff = new CreateDiff().run()): DiffContextDto {
    const files = new UnifiedDiffParser().parse(rawDiff);
    return { rawDiff, files, target: { kind: "pr", pr: 1, title: "Configurable greeting", description: "Makes it configurable." } };
  }
}
