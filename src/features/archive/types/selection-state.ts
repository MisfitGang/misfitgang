export type SelectionState = {
  /** Frame ids the person has kept — persisted, in the order they were kept. */
  saved: string[];
  /** True once the whole archive was kept, so the celebration only fires once. */
  celebrated: boolean;
  toggle: (id: string) => void;
  celebrate: () => void;
};
