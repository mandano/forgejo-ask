/** What the backend knows about one cached bare clone; stored as `repos/{hash}.json` next to it. */
type RepoCacheRecordDto = {
  /** The repository's key; a plain `owner/name` in records from before several instances (`RepoCacheExpiry` deletes those). */
  repo: string;
  /** Whether the clone stays after the repository's last session is resolved, until it expires. */
  keep: boolean;
  /** ISO time of the last new session on the repository, or of the last resolve that kept the clone. */
  lastUsedAt: string;
};

export default RepoCacheRecordDto;
