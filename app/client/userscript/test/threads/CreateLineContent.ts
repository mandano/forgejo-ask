import type LineContentDto from "../../src/threads/LineContentDto";

/** The content `CreateDiff` shows for new line 3 of `src/Greeter.ts` (`    // greets`), or for new line 11 (`new`). */
export default class CreateLineContent {
  public run(line: 3 | 11 = 3): LineContentDto {
    if (line === 11) {
      return { text: "new", before: [], after: ["same"] };
    }

    return { text: "    // greets", before: ["  greet(name: string) {", "export default class Greeter {"], after: ["    return 1;"] };
  }
}
