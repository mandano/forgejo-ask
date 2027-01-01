/** Log lines must never contain questions, answers, diffs or secrets. */
export default interface LoggerInterface {
  info(message: string, context: string): void;
  error(message: string, context: string): void;
}
