import type PermissionsApi from "../../src/browser/PermissionsApi";

/** `chrome.permissions` in memory. `answer` is what the user says; `refusing` is a call outside a click. */
export default class Permissions implements PermissionsApi {
  public readonly granted = new Set<string>(["http://127.0.0.1/*", "http://localhost/*"]);
  public readonly requested: string[][] = [];
  public answer = true;
  public refusing = false;

  public async request(permissions: { origins: string[] }): Promise<boolean> {
    if (this.refusing) {
      throw new Error("This function must be called during a user gesture");
    }

    this.requested.push(permissions.origins);
    if (this.answer) {
      this.add(permissions.origins);
    }

    return this.answer;
  }

  public async remove(permissions: { origins: string[] }): Promise<boolean> {
    for (const origin of permissions.origins) {
      this.granted.delete(origin);
    }

    return true;
  }

  private add(origins: string[]): void {
    for (const origin of origins) {
      this.granted.add(origin);
    }
  }
}
