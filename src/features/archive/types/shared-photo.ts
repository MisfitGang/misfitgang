/** One photograph in the shared archive, as the server describes it. */
export type SharedPhoto = {
  id: string;
  /** The frame's place in the roll, assigned once by the server. */
  number: number;
  title: string;
  caption: string | null;
  width: number;
  height: number;
  createdAt: string;
  /** Absolute URL of the image bytes. */
  url: string;
};
