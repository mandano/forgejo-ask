import { randomUUID } from "node:crypto";
import type IdGeneratorInterface from "./IdGeneratorInterface";

export default class IdGenerator implements IdGeneratorInterface {
  public next(): string {
    return randomUUID();
  }
}
