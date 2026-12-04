/** The archive's own two pieces of text, as the person chose to set them. */
export type ArchiveIdentity = {
  /** The masthead on Archivo and the first words of the share message. */
  name: string;
  /** The small monospace line that closes Archivo, and the "Archivo" row on Info. */
  label: string;
};

export type ArchiveState = ArchiveIdentity & {
  setName: (name: string) => void;
  setLabel: (label: string) => void;
};
