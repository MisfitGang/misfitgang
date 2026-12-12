/** The three shelves Galería can show. */
export type GalleryCategory = 'portrait' | 'product' | 'presets';

export const GALLERY_CATEGORIES: { value: GalleryCategory; label: string }[] = [
  { value: 'portrait', label: 'Portrait' },
  { value: 'product', label: 'Product' },
  { value: 'presets', label: 'Presets' },
];
