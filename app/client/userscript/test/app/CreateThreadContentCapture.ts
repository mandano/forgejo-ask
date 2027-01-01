import ThreadContentCapture from "../../src/app/ThreadContentCapture";
import LineContentReader from "../../src/threads/LineContentReader";
import type LineSourceInterface from "../../src/threads/LineSourceInterface";
import type ThreadRepository from "../../src/threads/ThreadRepository";
import CreateDiffLineSource from "../request/CreateDiffLineSource";
import CreatePrContext from "../request/CreatePrContext";
import DiffContextSource from "../request/DiffContextSource";

/** A capture over the given repository and the lines of a diff (`CreateDiff` by default), or of another line source. */
export default class CreateThreadContentCapture {
  public run(repository: ThreadRepository, context = new DiffContextSource(new CreatePrContext().run())): ThreadContentCapture {
    const lines = new CreateDiffLineSource().run(context);
    return this.runOn(repository, lines);
  }

  public runOn(repository: ThreadRepository, lines: LineSourceInterface): ThreadContentCapture {
    return new ThreadContentCapture(lines, repository, new LineContentReader());
  }
}
