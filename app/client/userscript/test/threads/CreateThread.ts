import type ThreadDto from "../../src/threads/ThreadDto";

export default class CreateThread {
  public run(overrides: Partial<ThreadDto> = {}): ThreadDto {
    return {
      filePath: "src/Greeter.ts",
      line: { side: "right", number: 3 },
      turns: [
        { role: "user", text: "Why?" },
        { role: "assistant", text: "Because." },
      ],
      updatedAt: "2026-12-13T10:00:00.000Z",
      mode: "diff",
      ...overrides,
    };
  }
}
