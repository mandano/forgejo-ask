import assert from "node:assert";
import { describe, it } from "node:test";
import AnswerService from "../../src/app/AnswerService";
import type QuestionDto from "../../src/app/QuestionDto";
import AskClient from "../backend/AskClient";
import AskListener from "../backend/AskListener";
import CreateAskRequestBuilder from "../request/CreateAskRequestBuilder";
import CreatePrContext from "../request/CreatePrContext";
import AskRequestSource from "./AskRequestSource";
import LeaveWarning from "./LeaveWarning";

describe("AnswerService", function () {
  const question: QuestionDto = { target: { filePath: "src/Greeter.ts", line: { side: "right", number: 2 } }, question: "Why?", history: [] };
  const request = new CreateAskRequestBuilder().run().build(question, new CreatePrContext().run());
  const signal = new AbortController().signal;

  it("asks the source for the question's request", async function () {
    const source = new AskRequestSource({ request });

    await new AnswerService(source, new AskClient([{ type: "done" }]), new LeaveWarning()).ask(question, new AskListener(), signal);

    assert.deepStrictEqual(source.questions, [question]);
  });

  it("sends the request the source created", async function () {
    const client = new AskClient([{ type: "done" }]);

    await new AnswerService(new AskRequestSource({ request }), client, new LeaveWarning()).ask(question, new AskListener(), signal);

    assert.deepStrictEqual(client.requests, [request]);
  });

  it("forwards the answer events", async function () {
    const listener = new AskListener();

    await new AnswerService(new AskRequestSource({ request }), new AskClient([{ type: "done" }]), new LeaveWarning()).ask(question, listener, signal);

    assert.deepStrictEqual(listener.events, [{ type: "done" }]);
  });

  it("reports why the request can't be sent, and sends nothing", async function () {
    const client = new AskClient([]);
    const listener = new AskListener();

    await new AnswerService(new AskRequestSource({ error: "Could not load." }), client, new LeaveWarning()).ask(question, listener, signal);

    assert.deepStrictEqual([client.requests.length, listener.events], [0, [{ type: "error", message: "Could not load." }]]);
  });

  it("warns about leaving while the answer is arriving", async function () {
    const client = new AskClient([{ type: "done" }], true);
    const warning = new LeaveWarning();
    const asked = new AnswerService(new AskRequestSource({ request }), client, warning).ask(question, new AskListener(), signal);
    await Promise.resolve();
    await Promise.resolve();

    const during = [...warning.calls];
    client.release();
    await asked;

    assert.deepStrictEqual(during, ["begin"]);
  });

  it("stops warning once the answer has settled", async function () {
    const warning = new LeaveWarning();

    await new AnswerService(new AskRequestSource({ request }), new AskClient([{ type: "done" }]), warning).ask(question, new AskListener(), signal);

    assert.deepStrictEqual(warning.calls, ["begin", "end"]);
  });

  it("stops warning when the request can't be sent", async function () {
    const warning = new LeaveWarning();

    await new AnswerService(new AskRequestSource({ error: "Could not load." }), new AskClient([]), warning).ask(question, new AskListener(), signal);

    assert.deepStrictEqual(warning.calls, ["begin", "end"]);
  });

  it("stops warning when gathering the context throws", async function () {
    const warning = new LeaveWarning();
    const throwing = new AskRequestSource({ request });
    throwing.fail = new Error("broken");

    await assert.rejects(new AnswerService(throwing, new AskClient([]), warning).ask(question, new AskListener(), signal));

    assert.deepStrictEqual(warning.calls, ["begin", "end"]);
  });
});
