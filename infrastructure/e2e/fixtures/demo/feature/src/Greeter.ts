export default class Greeter {
  public greet(name: string): string {
    const trimmed = name.trim();
    return `Hello ${trimmed}!`;
  }
}
