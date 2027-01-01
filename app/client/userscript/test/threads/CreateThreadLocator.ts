import type DiffContextSourceInterface from "../../src/request/DiffContextSourceInterface";
import LineRelocator from "../../src/threads/LineRelocator";
import type LineSourceInterface from "../../src/threads/LineSourceInterface";
import ThreadLocator from "../../src/threads/ThreadLocator";
import CreateDiffLineSource from "../request/CreateDiffLineSource";

/** A locator over the lines of a diff, or of another line source. */
export default class CreateThreadLocator {
  public run(context: DiffContextSourceInterface): ThreadLocator {
    const lines = new CreateDiffLineSource().run(context);
    return this.runOn(lines);
  }

  public runOn(lines: LineSourceInterface): ThreadLocator {
    return new ThreadLocator(lines, new LineRelocator());
  }
}
