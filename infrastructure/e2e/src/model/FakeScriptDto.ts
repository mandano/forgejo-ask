import type FakeToolCallDto from "./FakeToolCallDto";

/** What the fake model does for the next questions, in place of its usual answer and tool calls. */
type FakeScriptDto = {
  answer: string;
  /** Made once per question that offers the tools; empty for none. */
  calls: FakeToolCallDto[];
};

export default FakeScriptDto;
