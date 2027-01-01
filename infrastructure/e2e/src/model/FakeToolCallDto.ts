/** A tool call the fake model asks for, as a `tool_use` block carries it. */
type FakeToolCallDto = {
  name: string;
  input: Record<string, string>;
};

export default FakeToolCallDto;
