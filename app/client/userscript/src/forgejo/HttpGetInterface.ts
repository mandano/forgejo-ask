/** GET with the reviewer's logged-in Forgejo session. Rejects when the status isn't 2xx. */
export default interface HttpGetInterface {
  getText(url: string): Promise<string>;
}
