/** The `packages` of a `package-lock.json`: the folder of each package (`node_modules/openai`) and its entry. */
type LockedPackagesDto = Record<string, Record<string, unknown>>;

export default LockedPackagesDto;
