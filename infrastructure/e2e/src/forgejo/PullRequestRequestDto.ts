type PullRequestRequestDto = {
  repository: string;
  head: string;
  base: string;
  title: string;
  body: string;
};

export default PullRequestRequestDto;
