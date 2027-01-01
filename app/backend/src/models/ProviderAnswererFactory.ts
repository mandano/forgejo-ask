import type AnswererInterface from "../ask/AnswererInterface";
import type AnswererFactoryInterface from "./AnswererFactoryInterface";
import type ModelEntryDto from "./ModelEntryDto";
import type ModelProvider from "./ModelProvider";

/** Hands each model entry to the answerer factory of its provider. */
export default class ProviderAnswererFactory implements AnswererFactoryInterface {
  public constructor(private readonly _factories: ReadonlyMap<ModelProvider, AnswererFactoryInterface>) {}

  public create(entry: ModelEntryDto): AnswererInterface {
    const factory = this._factories.get(entry.provider);
    if (factory === undefined) {
      throw new Error(`Model "${entry.id}": the backend can't answer with provider ${entry.provider}`);
    }

    return factory.create(entry);
  }
}
