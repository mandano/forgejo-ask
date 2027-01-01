import type AnswererInterface from "../../src/ask/AnswererInterface";
import type AnswererFactoryInterface from "../../src/models/AnswererFactoryInterface";
import type ModelEntryDto from "../../src/models/ModelEntryDto";
import Answerer from "../ask/Answerer";

/** Answers with one delta carrying its name. Records the entries it was given. */
export default class AnswererFactory implements AnswererFactoryInterface {
  public readonly entries: ModelEntryDto[] = [];

  public constructor(private readonly _name: string) {}

  public create(entry: ModelEntryDto): AnswererInterface {
    this.entries.push(entry);
    return new Answerer([this._name]);
  }
}
