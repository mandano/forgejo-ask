import type QuestionDto from "@forgejo-ask/shared/QuestionDto";

/** The part of a question that says what it is about, and the diff that comes with it. */
type QuestionSubjectDto = Pick<QuestionDto, "target" | "filePath" | "line" | "hunk" | "diff" | "diffTrimmed">;

export default QuestionSubjectDto;
