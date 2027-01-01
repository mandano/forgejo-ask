import type IdGeneratorInterface from "../../src/sessions/IdGeneratorInterface";

/** Hands out the given ids in order. */
export default class IdGenerator implements IdGeneratorInterface {
  public constructor(private readonly _ids: string[]) {}

  public next(): string {
    const id = this._ids.shift();
    if (id === undefined) {
      throw new Error("no more ids");
    }
    return id;
  }
}
