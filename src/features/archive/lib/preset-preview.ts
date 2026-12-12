import { File } from 'expo-file-system';

import type { PresetFile } from '@/features/archive/types/preset-file';

/** One setting read from a Lightroom/XMP preset, already named in Spanish. */
export type PresetSetting = { label: string; value: string };

/**
 * What a preset can show about itself without being applied to a photograph.
 *
 * A .cube LUT is a color cube, so the app can read it and draw what it does to greys and to
 * the three primaries: that is the closest thing to seeing the look without a full image
 * pipeline. A .xmp is a list of adjustments, so the sheet shows the ones that were actually
 * set — which is exactly what a photographer reads a preset for.
 */
export type PresetPreview =
  | { kind: 'lut'; cubeSize: number; ramp: string[]; swatches: string[] }
  | { kind: 'xmp'; settings: PresetSetting[] }
  | { kind: 'image' }
  | { kind: 'file' }
  | { kind: 'failed' };

const byte = (value: number): string =>
  Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0');

/** Assembles the color at run time, so no color literal is written into the source. */
const colorOf = (r: number, g: number, b: number): string =>
  `#${byte(r * 255)}${byte(g * 255)}${byte(b * 255)}`;

const isImage = (file: PresetFile): boolean => file.mime.startsWith('image/');

const extensionOf = (name: string): string => name.toLowerCase().match(/\.[^.]+$/)?.[0] ?? '';

const NUMBER = /-?\d*\.?\d+(?:[eE][-+]?\d+)?/;

type Cube = { size: number; values: number[]; oneDimensional: boolean };

function readCube(text: string): Cube | null {
  let size3 = 0;
  let size1 = 0;
  const values: number[] = [];

  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line.length === 0 || line.startsWith('#')) continue;

    const upper = line.toUpperCase();
    if (upper.startsWith('LUT_3D_SIZE')) {
      size3 = Number(line.split(/\s+/)[1]) || 0;
      continue;
    }
    if (upper.startsWith('LUT_1D_SIZE')) {
      size1 = Number(line.split(/\s+/)[1]) || 0;
      continue;
    }
    // TITLE, DOMAIN_MIN, DOMAIN_MAX and anything else that is not three numbers.
    if (/[a-zA-Z]/.test(line)) continue;

    const parts = line.split(/\s+/).slice(0, 3);
    if (parts.length < 3) continue;
    if (!parts.every((part) => NUMBER.test(part))) continue;
    values.push(Number(parts[0]), Number(parts[1]), Number(parts[2]));
  }

  if (size3 > 0) return { size: size3, values, oneDimensional: false };
  if (size1 > 0) return { size: size1, values, oneDimensional: true };
  return null;
}

/** The cube entry for a coordinate, in the file's own ordering. A 1D LUT maps each channel
 *  on its own, so it is read three times rather than once. */
const entryAt = (cube: Cube, r: number, g: number, b: number): number[] => {
  const n = cube.size;

  if (cube.oneDimensional) {
    const channel = (level: number, offset: number): number => {
      const index = Math.min(n - 1, Math.max(0, Math.round(level * (n - 1))));
      return cube.values[index * 3 + offset] ?? 0;
    };
    return [channel(r, 0), channel(g, 1), channel(b, 2)];
  }

  const index =
    Math.round(r * (n - 1)) +
    Math.round(g * (n - 1)) * n +
    Math.round(b * (n - 1)) * n * n;
  const at = index * 3;
  return [cube.values[at] ?? 0, cube.values[at + 1] ?? 0, cube.values[at + 2] ?? 0];
};

function previewOfCube(text: string): PresetPreview {
  const cube = readCube(text);
  if (!cube) return { kind: 'file' };

  // Eleven steps through the neutral axis: what the preset does to black, to each grey and
  // to white, which is where a look is most recognisable.
  const ramp = Array.from({ length: 11 }, (_, step) => {
    const level = step / 10;
    const [r, g, b] = entryAt(cube, level, level, level);
    return colorOf(r, g, b);
  });

  const swatches = [
    entryAt(cube, 1, 0, 0),
    entryAt(cube, 0, 1, 0),
    entryAt(cube, 0, 0, 1),
  ].map(([r, g, b]) => colorOf(r, g, b));

  return { kind: 'lut', cubeSize: cube.size, ramp, swatches };
}

const SETTINGS: { key: string; label: string; suffix?: string }[] = [
  { key: 'crs:Exposure2012', label: 'Exposición' },
  { key: 'crs:Contrast2012', label: 'Contraste' },
  { key: 'crs:Highlights2012', label: 'Luces' },
  { key: 'crs:Shadows2012', label: 'Sombras' },
  { key: 'crs:Whites2012', label: 'Blancos' },
  { key: 'crs:Blacks2012', label: 'Negros' },
  { key: 'crs:Temperature', label: 'Temperatura' },
  { key: 'crs:Tint', label: 'Matiz' },
  { key: 'crs:Saturation', label: 'Saturación' },
  { key: 'crs:Vibrance', label: 'Intensidad' },
  { key: 'crs:Clarity2012', label: 'Claridad' },
  { key: 'crs:GrainAmount', label: 'Grano' },
  { key: 'crs:SplitToningHighlightHue', label: 'Tono de luces' },
  { key: 'crs:SplitToningShadowHue', label: 'Tono de sombras' },
];

function previewOfXmp(text: string): PresetPreview {
  const found: PresetSetting[] = [];

  for (const { key, label } of SETTINGS) {
    const match = text.match(new RegExp(`\\b${key}\\s*=\\s*"([^"]*)"`));
    const value = match?.[1]?.trim();
    // A preset writes 0 into everything it does not change, so those are not worth a row.
    if (!value || value === '0' || value === '+0.00' || value === '0.00') continue;
    found.push({ label, value });
  }

  return { kind: 'xmp', settings: found };
}

/** Reads a preset file and works out what can honestly be shown for it. */
export async function describePreset(file: PresetFile): Promise<PresetPreview> {
  if (isImage(file)) return { kind: 'image' };

  const extension = extensionOf(file.name);

  try {
    if (extension === '.cube' || file.mime.includes('cube')) {
      return previewOfCube(await new File(file.uri).text());
    }
    if (extension === '.xmp' || file.mime.includes('xmp') || file.mime.includes('xml')) {
      return previewOfXmp(await new File(file.uri).text());
    }
  } catch {
    return { kind: 'failed' };
  }

  return { kind: 'file' };
}

/** A short human name for what kind of file this is. */
export function presetKindLabel(file: PresetFile): string {
  if (isImage(file)) return 'Imagen';
  const extension = extensionOf(file.name);
  if (extension === '.cube') return 'LUT (.cube)';
  if (extension === '.xmp') return 'Perfil (.xmp)';
  if (extension === '.dng') return 'DNG';
  if (extension === '.preset') return 'Preset';
  return extension ? extension.replace('.', '').toUpperCase() : 'Archivo';
}

/** The file's size as it is on disk, or null when it cannot be read. */
export function sizeLabelOf(uri: string): string | null {
  try {
    const size = new File(uri).size;
    if (!size || size <= 0) return null;
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  } catch {
    return null;
  }
}
