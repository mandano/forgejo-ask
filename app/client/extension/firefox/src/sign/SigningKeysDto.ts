/** The API key of addons.mozilla.org, under the names `web-ext` reads from its environment. */
type SigningKeysDto = {
  WEB_EXT_API_KEY: string;
  WEB_EXT_API_SECRET: string;
};

export default SigningKeysDto;
