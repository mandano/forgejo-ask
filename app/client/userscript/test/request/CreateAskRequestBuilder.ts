import AskRequestBuilder from "../../src/request/AskRequestBuilder";
import DiffFileFinder from "../../src/diff/DiffFileFinder";
import DiffTrimmer from "../../src/diff/DiffTrimmer";
import HunkLocator from "../../src/diff/HunkLocator";
import PrDiffTrimmer from "../../src/diff/PrDiffTrimmer";

/** A request builder for PR spike/demo#1. */
export default class CreateAskRequestBuilder {
  public run(maxCharacters = 100_000): AskRequestBuilder {
    const location = { owner: "spike", repo: "demo", number: 1 };
    const fileTrimmer = new DiffTrimmer(maxCharacters);
    const prTrimmer = new PrDiffTrimmer(maxCharacters);
    return new AskRequestBuilder(new DiffFileFinder(), new HunkLocator(), fileTrimmer, prTrimmer, location);
  }
}
