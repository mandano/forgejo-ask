import type PageLocationDto from "../forgejo/PageLocationDto";

/**
 * The Forgejo page the script runs on. `location` is unknown outside a repository's PR, commit or
 * file view; `root` is the element the buttons go into, missing when Forgejo didn't render one.
 */
type ScriptPage = {
  location?: PageLocationDto;
  root?: Element;
};

export default ScriptPage;
