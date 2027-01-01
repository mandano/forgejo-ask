import type RecordedRequestDto from "../../src/model/RecordedRequestDto";

/** A Messages request as the fake records it, with the given messages. */
export default class CreateRecordedRequest {
  public run(messages: object[]): RecordedRequestDto {
    return {
      method: "POST",
      url: "/v1/messages",
      headers: { "content-type": "application/json" },
      body: { model: "claude-test", stream: true, messages },
    };
  }
}
