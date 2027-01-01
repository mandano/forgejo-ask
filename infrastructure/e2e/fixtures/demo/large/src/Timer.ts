export default class Timer {
  public elapsed(start: number, end: number): number {
    return end - start;
  }
}
