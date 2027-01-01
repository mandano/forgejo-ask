import type TrustDialogListenerInterface from "../../src/ui/TrustDialogListenerInterface";

export default class TrustDialogListener implements TrustDialogListenerInterface {
  public readonly choices: string[] = [];

  public onTrust(): void {
    this.choices.push("trust");
  }

  public onSwitchOff(): void {
    this.choices.push("off");
  }
}
