import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type ChatTurnDto from "@forgejo-ask/shared/ChatTurnDto";
import type ContextFormatter from "./ContextFormatter";
import type PromptDto from "./PromptDto";

/**
 * Builds the model prompt for one question. The context (PR, commit or file) goes into the first user turn,
 * so follow-ups in the same thread repeat an identical prefix (good for prompt caching).
 */
export default class PromptBuilder {
  private static readonly SYSTEM = [
    "You help one reviewer understand code on a Forgejo instance: a pull request, a single commit or a file.",
    "Only the reviewer sees your answers; nothing is posted to Forgejo.",
    "Answer the question directly and concisely. Point to concrete lines when it helps.",
    "You only see what the question includes: a diff with the PR's or commit's title and description, or one file. You don't see the rest of the repository.",
    "When the answer depends on code you cannot see, say so instead of guessing.",
    "Format the answer as plain text with short paragraphs; use fenced code blocks for code.",
  ].join("\n");

  public constructor(private readonly _formatter: ContextFormatter) {}

  public build(request: AskRequestDto): PromptDto {
    const context = this._formatter.context(request);
    const turns: ChatTurnDto[] = [];

    for (const turn of request.history) {
      turns.push({ role: turn.role, text: turn.text });
    }
    turns.push({ role: "user", text: request.question });

    const first = turns[0];
    if (first !== undefined) {
      first.text = `${context}\n\n<question>\n${first.text}\n</question>`;
    }

    return { system: PromptBuilder.SYSTEM, turns };
  }
}
