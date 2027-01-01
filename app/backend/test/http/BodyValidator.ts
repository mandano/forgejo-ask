import type BodyValidatorInterface from "../../src/http/BodyValidatorInterface";
import type ValidationResultDto from "../../src/http/ValidationResultDto";

/** Accepts every body as its request and records what it was given. */
export default class BodyValidator implements BodyValidatorInterface<unknown> {
  public readonly bodies: unknown[] = [];

  public validate(body: unknown): ValidationResultDto<unknown> {
    this.bodies.push(body);
    return { valid: true, request: body };
  }
}
