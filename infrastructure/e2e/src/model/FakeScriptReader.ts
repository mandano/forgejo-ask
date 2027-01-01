import type FakeScriptDto from "./FakeScriptDto";
import type FakeToolCallDto from "./FakeToolCallDto";

/** Checks a script that arrived as JSON; undefined when it isn't one. */
export default class FakeScriptReader {
  public read(body: unknown): FakeScriptDto | undefined {
    if (typeof body !== "object" || body === null) {
      return undefined;
    }

    const answer: unknown = Reflect.get(body, "answer");
    const calls: unknown = Reflect.get(body, "calls");
    if (typeof answer !== "string" || !Array.isArray(calls) || !calls.every((call) => this.isCall(call))) {
      return undefined;
    }

    return { answer, calls };
  }

  private isCall(value: unknown): value is FakeToolCallDto {
    if (typeof value !== "object" || value === null) {
      return false;
    }

    const name: unknown = Reflect.get(value, "name");
    const input: unknown = Reflect.get(value, "input");
    return typeof name === "string" && typeof input === "object" && input !== null && Object.values(input).every((entry) => typeof entry === "string");
  }
}
