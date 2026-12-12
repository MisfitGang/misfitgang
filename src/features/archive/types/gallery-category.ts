/**
 * A shelf in Galería. The three the archive ships with are fixed in place; any others the
 * owner makes are theirs to rename, reorder and delete.
 */
export type GalleryShelf = {
  id: string;
  label: string;
  /** The three built-in shelves cannot be deleted; they are the archive's own structure. */
  builtIn: boolean;
};

export type GalleryCategory = string;

export const DEFAULT_SHELVES: GalleryShelf[] = [
  { id: 'portrait', label: 'Portrait', builtIn: true },
  { id: 'product', label: 'Product', builtIn: true },
  { id: 'presets', label: 'Presets', builtIn: true },
];
