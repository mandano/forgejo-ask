import CommitContextFormatter from "../../src/ask/CommitContextFormatter";
import ContextFormatter from "../../src/ask/ContextFormatter";
import DiffContextFormatter from "../../src/ask/DiffContextFormatter";
import FileContextFormatter from "../../src/ask/FileContextFormatter";
import PrContextFormatter from "../../src/ask/PrContextFormatter";

/** The real context formatter for all three target kinds, wired as in `AskContext`. */
export default class CreateContextFormatter {
  public run(): ContextFormatter {
    const diff = new DiffContextFormatter();
    return new ContextFormatter(new PrContextFormatter(diff), new CommitContextFormatter(diff), new FileContextFormatter());
  }
}
