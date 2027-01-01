import type ForgejoUserDto from "./ForgejoUserDto";

/** The HTTP URL git pushes a fixture repository to, signed in as the run's admin. */
export default class GitRemoteUrl {
  public build(origin: string, user: ForgejoUserDto, repository: string): string {
    const url = new URL(`/${user.name}/${repository}.git`, origin);
    url.username = user.name;
    url.password = user.password;
    return url.toString();
  }
}
