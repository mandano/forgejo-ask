import type HelpTermDto from "./HelpTermDto";

/** The explanation shown with one settings field. */
type FieldHelpDto = {
  /** One sentence, always shown under the field. */
  hint: string;
  /** Longer paragraphs behind a "More" toggle; none means no toggle. */
  details: (string | HelpTermDto)[];
};

export default FieldHelpDto;
