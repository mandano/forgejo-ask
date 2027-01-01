import DiffLineSource from "../../src/request/DiffLineSource";
import type DiffContextSourceInterface from "../../src/request/DiffContextSourceInterface";
import DiffFileFinder from "../../src/diff/DiffFileFinder";
import DiffSideLines from "../../src/diff/DiffSideLines";

/** The lines of the diff a context source loads. */
export default class CreateDiffLineSource {
  public run(context: DiffContextSourceInterface): DiffLineSource {
    return new DiffLineSource(context, new DiffFileFinder(), new DiffSideLines());
  }
}
