/** One file the owner added to the Presets shelf, kept on the phone. */
export type PresetFile = {
  id: string;
  /** A file inside the app's documents folder, so it survives a relaunch. */
  uri: string;
  name: string;
  mime: string;
  /** Only for images, which can be shown rather than listed by name. */
  width: number | null;
  height: number | null;
};
