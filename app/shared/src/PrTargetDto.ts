/** A question about a pull request (its "Files changed" page). */
type PrTargetDto = {
  kind: "pr";
  /** The pull request number. */
  pr: number;
  title: string;
  description: string;
};

export default PrTargetDto;
