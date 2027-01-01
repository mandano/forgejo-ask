export default class BodyTooLargeError extends Error {
  public constructor(limit: number) {
    super(`request body is larger than ${limit} bytes`);
  }
}
