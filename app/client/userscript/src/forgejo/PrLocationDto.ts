/** A pull request's "Files changed" page. */
type PrLocationDto = {
  kind: "pr";
  owner: string;
  repo: string;
  number: number;
};

export default PrLocationDto;
