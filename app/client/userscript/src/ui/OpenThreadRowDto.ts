/** One thread in the open threads popup. */
type OpenThreadRowDto = {
  /** Its storage key, which Resolve hands back. */
  key: string;
  /** The target, as the page's badge names it. */
  label: string;
  /** The page it was asked on. */
  url: string;
  /** The number of questions and the time of the last change. */
  meta: string;
};

export default OpenThreadRowDto;
