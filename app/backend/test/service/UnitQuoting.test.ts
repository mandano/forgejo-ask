import assert from "node:assert";
import { describe, it } from "node:test";
import UnitQuoting from "../../src/service/UnitQuoting";

describe("UnitQuoting", function () {
  const quoting = new UnitQuoting();

  it("escapes everything systemd replaces in an argument", function () {
    const quoted = quoting.argument('odd dir %h $HOME q"x\\y');

    assert.strictEqual(quoted, '"odd dir %%h $$HOME q\\"x\\\\y"');
  });

  it("keeps a dollar sign in an assignment, where systemd doesn't replace it", function () {
    const quoted = quoting.assignment("NAME", '$HOME %h "x"');

    assert.strictEqual(quoted, '"NAME=$HOME %%h \\"x\\""');
  });

  it("refuses a line break, which could add a directive", function () {
    assert.throws(() => quoting.assignment("NAME", "x\nExecStartPre=/bin/evil"), /control character/);
  });

  it("doesn't repeat a refused value", function () {
    assert.throws(
      () => quoting.argument("private\n"),
      (error) => error instanceof Error && !error.message.includes("private"),
    );
  });
});
