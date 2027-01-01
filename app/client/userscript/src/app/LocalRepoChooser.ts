import type LocalRepoDto from "@forgejo-ask/shared/LocalRepoDto";

/**
 * The local clone to borrow objects from: the saved one while the backend still offers it, else
 * the only one offered. Several offers and none saved mean none, until one is picked in the
 * settings. While the backend is unknown, the saved id is used; the backend checks it anyway.
 */
export default class LocalRepoChooser {
  public choose(saved: string | undefined, offered: LocalRepoDto[] | undefined): string | undefined {
    if (offered === undefined) {
      return saved;
    }

    if (saved !== undefined && this.offers(offered, saved)) {
      return saved;
    }

    const only = offered.length === 1 ? offered[0] : undefined;
    return only?.id;
  }

  private offers(offered: LocalRepoDto[], id: string): boolean {
    for (const repo of offered) {
      if (repo.id === id) {
        return true;
      }
    }

    return false;
  }
}
