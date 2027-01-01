import assert from "node:assert";
import { describe, it } from "node:test";
import PathTemplate from "@forgejo-ask/shared/PathTemplate";
import RouteTable from "../../src/http/RouteTable";
import Endpoint from "./Endpoint";

describe("RouteTable", function () {
  const questions = new Endpoint();
  const sessionQuestions = new Endpoint();
  const deleteSession = new Endpoint();
  const routes = new RouteTable([
    { method: "POST", path: new PathTemplate("/v1/questions"), endpoint: questions },
    { method: "POST", path: new PathTemplate("/v1/sessions/:sessionId/questions"), endpoint: sessionQuestions },
    { method: "DELETE", path: new PathTemplate("/v1/sessions/:sessionId"), endpoint: deleteSession },
  ]);

  it("finds the endpoint for method and path", function () {
    const match = routes.find("POST", "/v1/questions");

    if (match.kind !== "found") {
      assert.fail(`the route should be found, not ${match.kind}`);
    }
    assert.strictEqual(match.endpoint === questions, true);
  });

  it("returns the path parameters", function () {
    const match = routes.find("POST", "/v1/sessions/s1/questions");

    if (match.kind !== "found") {
      assert.fail(`the route should be found, not ${match.kind}`);
    }
    assert.deepStrictEqual(match.params, new Map([["sessionId", "s1"]]));
  });

  it("ignores the query string", function () {
    const match = routes.find("DELETE", "/v1/sessions/s1?x=1");

    assert.strictEqual(match.kind, "found");
  });

  it("reports a path known for another method only", function () {
    const match = routes.find("GET", "/v1/sessions/s1");

    assert.deepStrictEqual(match, { kind: "method-not-allowed", allowed: ["DELETE"] });
  });

  it("reports an unknown path", function () {
    const match = routes.find("POST", "/ask");

    assert.deepStrictEqual(match, { kind: "not-found" });
  });

  it("reports a missing URL as an unknown path", function () {
    const match = routes.find("GET", undefined);

    assert.deepStrictEqual(match, { kind: "not-found" });
  });
});
