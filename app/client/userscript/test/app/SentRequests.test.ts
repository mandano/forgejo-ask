import assert from "node:assert";
import { describe, it } from "node:test";
import SentRequests from "../../src/app/SentRequests";
import AskClient from "../backend/AskClient";

describe("SentRequests", function () {
  it("finds a request by its question's turn", function () {
    const requests = new SentRequests();

    requests.record(2, AskClient.SENT);

    assert.strictEqual(requests.at(2), AskClient.SENT);
  });

  it("has none for a question asked earlier", function () {
    const requests = new SentRequests();

    requests.record(2, AskClient.SENT);

    assert.strictEqual(requests.at(0), undefined);
  });

  it("drops the request of one question", function () {
    const requests = new SentRequests();
    requests.record(0, AskClient.SENT);
    requests.record(2, AskClient.SENT);

    requests.drop(2);

    assert.deepStrictEqual([requests.at(0), requests.at(2)], [AskClient.SENT, undefined]);
  });

  it("clears every request", function () {
    const requests = new SentRequests();
    requests.record(0, AskClient.SENT);

    requests.clear();

    assert.strictEqual(requests.at(0), undefined);
  });
});
