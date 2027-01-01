import type ResolveButtonDto from "./ResolveButtonDto";

/** The parts of the open threads popup that `OpenThreadsModal` wires. */
type OpenThreadsModalElementsDto = {
  dialog: HTMLElement;
  /** Missing while "Clear all" asks for the second click; Escape still closes. */
  close?: HTMLButtonElement;
  /** "Clear all", or "Delete all" while it asks for the second click; missing without threads. */
  clearAll?: HTMLButtonElement;
  /** Only while "Clear all" asks for the second click. */
  cancelClear?: HTMLButtonElement;
  resolves: ResolveButtonDto[];
};

export default OpenThreadsModalElementsDto;
