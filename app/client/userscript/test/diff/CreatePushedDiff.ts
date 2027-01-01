/**
 * `CreateDiff` after a force-push: a new first line moves `    // greets` from new line 3 to 4,
 * `new` (new line 11) became `newer` at line 12, and `src/config.json` is no longer part of the PR.
 */
export default class CreatePushedDiff {
  public run(): string {
    return [
      "diff --git a/src/Greeter.ts b/src/Greeter.ts",
      "index 1111111..4444444 100644",
      "--- a/src/Greeter.ts",
      "+++ b/src/Greeter.ts",
      "@@ -1,3 +1,5 @@",
      "+// header",
      " export default class Greeter {",
      "-  greet() {",
      "+  greet(name: string) {",
      "+    // greets",
      "     return 1;",
      "@@ -10,2 +12,2 @@ class Greeter",
      "-old",
      "+newer",
      " same",
      "",
    ].join("\n");
  }
}
