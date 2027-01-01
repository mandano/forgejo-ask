export default interface IdGeneratorInterface {
  /** A new random UUID. */
  next(): string;
}
