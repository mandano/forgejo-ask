/** Tells whether the run's shared secret shows up anywhere in recorded data, such as the fake's requests. */
export default class SecretLeakCheck {
  public constructor(private readonly _secret: string) {}

  public leaks(recorded: unknown): boolean {
    const text = JSON.stringify(recorded) ?? "";
    return text.includes(this._secret);
  }
}
