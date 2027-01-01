import type ValidationResultDto from "./ValidationResultDto";

/** Turns an untrusted, parsed JSON body into a request, or names the first bad field. */
export default interface BodyValidatorInterface<T> {
  validate(body: unknown): ValidationResultDto<T>;
}
