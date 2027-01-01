/**
 * Accepts a branch or tag name as `git check-ref-format --branch` would, without running git: no
 * control characters, spaces or any of `~^:?*[\`, no `..`, `@{` or `//`, no component that starts
 * with `.` or ends with `.lock`, and no leading or trailing `/` or trailing `.`. A name that starts
 * with `-` is rejected too, so it can never pass for an option.
 */
export default class RefNamePolicy {
  public static readonly MAX_LENGTH = 255;
  // eslint-disable-next-line no-control-regex
  private static readonly FORBIDDEN = /[\x00-\x20\x7f~^:?*[\\]|\.\.|@\{|\/\//;

  public isValid(ref: string): boolean {
    if (ref === "" || ref === "@" || ref.length > RefNamePolicy.MAX_LENGTH || RefNamePolicy.FORBIDDEN.test(ref)) {
      return false;
    }

    if (ref.startsWith("-") || ref.startsWith("/") || ref.endsWith("/") || ref.endsWith(".")) {
      return false;
    }

    const components = ref.split("/");
    return components.every((component) => this.isValidComponent(component));
  }

  private isValidComponent(component: string): boolean {
    return !component.startsWith(".") && !component.endsWith(".lock");
  }
}
