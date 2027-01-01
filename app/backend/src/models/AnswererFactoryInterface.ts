import type AnswererInterface from "../ask/AnswererInterface";
import type ModelEntryDto from "./ModelEntryDto";

export default interface AnswererFactoryInterface {
  /**
   * Builds the `diff` mode answerer for one model entry. Called at startup for every entry, so it
   * throws when the entry can't work, for example because its key variable is not set.
   */
  create(entry: ModelEntryDto): AnswererInterface;
}
