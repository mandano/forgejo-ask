import assert from "node:assert";
import { describe, it } from "node:test";
import ClientProtocolValidator from "../../src/http/ClientProtocolValidator";
import BodyValidator from "./BodyValidator";

describe("ClientProtocolValidator", function () {
  function validator(inner = new BodyValidator()): ClientProtocolValidator<unknown> {
    return new ClientProtocolValidator(2, inner);
  }

  it("passes a body with the backend's version on", function () {
    const body = { protocol: 2 };

    assert.deepStrictEqual(validator().validate(body), { valid: true, request: body });
  });

  it("reads a body without a version as version 1", function () {
    const result = new ClientProtocolValidator(1, new BodyValidator()).validate({});

    assert.strictEqual(result.valid, true);
  });

  it("reads a null version as version 1", function () {
    const result = new ClientProtocolValidator(1, new BodyValidator()).validate({ protocol: null });

    assert.strictEqual(result.valid, true);
  });

  it("asks to update the backend for a newer client", function () {
    assert.deepStrictEqual(validator().validate({ protocol: 3 }), {
      valid: false,
      error: "the client speaks protocol version 3, this backend version 2: update the backend",
    });
  });

  it("asks to update the client for an older client", function () {
    assert.deepStrictEqual(validator().validate({}), {
      valid: false,
      error: "the client speaks protocol version 1, this backend version 2: update the client",
    });
  });

  it("rejects a version that isn't a whole number", function () {
    assert.deepStrictEqual(validator().validate({ protocol: 2.5 }), { valid: false, error: "protocol must be a whole number from 1" });
  });

  it("rejects a version given as a string", function () {
    assert.deepStrictEqual(validator().validate({ protocol: "2" }), { valid: false, error: "protocol must be a whole number from 1" });
  });

  it("rejects version 0", function () {
    assert.deepStrictEqual(validator().validate({ protocol: 0 }), { valid: false, error: "protocol must be a whole number from 1" });
  });

  it("doesn't pass a body with another version on", function () {
    const inner = new BodyValidator();

    validator(inner).validate({ protocol: 3 });

    assert.strictEqual(inner.bodies.length, 0);
  });

  it("leaves a body that isn't an object to the inner validator", function () {
    const inner = new BodyValidator();

    validator(inner).validate("text");

    assert.deepStrictEqual(inner.bodies, ["text"]);
  });
});
