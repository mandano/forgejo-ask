/** A two-file diff in the shape `pulls/{n}.diff` returns: one modified file with two hunks, one added file. */
export default class CreateDiff {
  public run(): string {
    return [
      "diff --git a/src/Greeter.ts b/src/Greeter.ts",
      "index 1111111..2222222 100644",
      "--- a/src/Greeter.ts",
      "+++ b/src/Greeter.ts",
      "@@ -1,3 +1,4 @@",
      " export default class Greeter {",
      "-  greet() {",
      "+  greet(name: string) {",
      "+    // greets",
      "     return 1;",
      "@@ -10,2 +11,2 @@ class Greeter",
      "-old",
      "+new",
      " same",
      "diff --git a/src/config.json b/src/config.json",
      "new file mode 100644",
      "index 0000000..3333333",
      "--- /dev/null",
      "+++ b/src/config.json",
      "@@ -0,0 +1 @@",
      '+{"greeting": "hi"}',
      "",
    ].join("\n");
  }
}
