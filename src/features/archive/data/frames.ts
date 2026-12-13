import type { ImageSourcePropType } from 'react-native';

/**
 * Pairo's archive — the nine frames of Misfit Gang, in the archive's own order and
 * with its own titles. The photographs are bundled (assets/archive) so the archive
 * opens instantly, offline, with no spinner between frames.
 */
export type Frame = {
  id: string;
  /** The frame's number on the contact sheet, zero-padded. */
  number: string;
  title: string;
  source: ImageSourcePropType;
  /** The full picture, when `source` is only a small local copy of it (a shared photo's
   *  thumbnail). Sharing takes this one; the screens keep drawing `source`. */
  full?: ImageSourcePropType;
  /** width / height — the frame keeps its own proportions everywhere it appears. */
  aspect: number;
  /** The first words of Pairo's statement, shown while the full text is elsewhere. */
  caption: string;
  /** The shelf this frame was created on, for the ones that do not follow from their id
   *  (a photograph added inside a category the owner made). */
  shelf?: string;
};

// The archive's cover is the collage: eyes, a dome, silhouettes and the drawn mark, all
// of it in ink. It is the only frame that is not a photograph of a person.
export const archiveCover = require('../../../../assets/archive/cover-bg.jpg') as ImageSourcePropType;

// Pairo at the desk, in his own words: the portrait that opens the Info tab. It carries
// the statement on the picture itself, so the tab does not repeat it in type.
export const archivePortrait = require('../../../../assets/archive/pairo.jpg') as ImageSourcePropType;
export const archivePortraitAspect = 1440 / 1305;

// The archive's poster: the drawn Misfit Gang mark over the black, with the productora's
// line and the origin of the story set into it. It opens the Info tab, above Pairo's
// portrait, and is shown whole — it is a designed plate, not a photograph to crop.
export const archivePoster = require('../../../../assets/archive/poster.jpg') as ImageSourcePropType;

// The Product shelf: the owner's own product photographs, bundled with the app. They are
// a different body of work from the portraits, so they live in their own category rather
// than at the end of the portrait roll.
export const productFrames: Frame[] = [
  {
    id: 'product-heineken-01',
    number: '01',
    title: 'Producto I',
    source: require('../../../../assets/archive/product-heineken-01.jpg') as ImageSourcePropType,
    aspect: 1397 / 2096,
    caption: 'Botella sobre hielo.',
  },
  {
    id: 'product-heineken-02',
    number: '02',
    title: 'Producto II',
    source: require('../../../../assets/archive/product-heineken-02.jpg') as ImageSourcePropType,
    aspect: 2333 / 3500,
    caption: 'Dos botellas sobre hielo.',
  },
];

export const frames: Frame[] = [
  {
    id: 'reja',
    number: '01',
    title: 'Reja',
    source: require('../../../../assets/archive/p01.jpg') as ImageSourcePropType,
    aspect: 1080 / 1920,
    caption: 'Contra la reja, a pleno sol.',
  },
  {
    id: 'rampa',
    number: '02',
    title: 'Rampa',
    source: require('../../../../assets/archive/p02.jpg') as ImageSourcePropType,
    aspect: 1091 / 1939,
    caption: 'La rampa de metal y el reflejo.',
  },
  {
    id: 'jardin',
    number: '03',
    title: 'Jardín',
    source: require('../../../../assets/archive/p03.jpg') as ImageSourcePropType,
    aspect: 1080 / 1920,
    caption: 'Una hoja roja entre el amarillo.',
  },
  {
    id: 'sombrero',
    number: '04',
    title: 'Sombrero',
    source: require('../../../../assets/archive/p04.jpg') as ImageSourcePropType,
    aspect: 1080 / 1920,
    caption: 'Detrás de las hojas, el sombrero.',
  },
  {
    id: 'follaje',
    number: '05',
    title: 'Follaje',
    source: require('../../../../assets/archive/p05.jpg') as ImageSourcePropType,
    aspect: 1080 / 1920,
    caption: 'La chaqueta cayendo del hombro.',
  },
  {
    id: 'esquina',
    number: '06',
    title: 'Esquina',
    source: require('../../../../assets/archive/p06.jpg') as ImageSourcePropType,
    aspect: 1080 / 1920,
    caption: 'Un café bajo el neón de la esquina.',
  },
  {
    id: 'columna',
    number: '07',
    title: 'Columna',
    source: require('../../../../assets/archive/p07.jpg') as ImageSourcePropType,
    aspect: 1080 / 1920,
    caption: 'Apoyada en la columna naranja.',
  },
  {
    id: 'asomada',
    number: '08',
    title: 'Asomada',
    source: require('../../../../assets/archive/p08.jpg') as ImageSourcePropType,
    aspect: 1080 / 1920,
    caption: 'Asomada, la mitad del rostro.',
  },
  {
    id: 'retrato',
    number: '09',
    title: 'Retrato',
    source: require('../../../../assets/archive/p09.jpg') as ImageSourcePropType,
    aspect: 1080 / 1920,
    caption: 'El retrato del paseo.',
  },
];

export const archive = {
  name: 'Misfit Gang',
  author: 'Pairo',
  kind: 'Archivo fotográfico',
  statement:
    'MisfitGang productora audiovisual de la ciudad de México, desarrollada por Pairo (fotógrafo & artista).',
  /** Why anyone would write: set above the address in Info. */
  contactNote: 'Para sesiones y colaboraciones',
  // The archive's public surfaces. 500px is where Pairo's work can be watched now;
  // mail is the one address he answers at, so the app opens it rather than printing it.
  socials: [
    { label: '500px', handle: 'pairomisfitg', url: 'https://500px.com/p/pairomisfitg' },
    {
      label: 'Viewbug',
      handle: 'ImMisfitGangMx',
      url: 'https://www.viewbug.com/member/ImMisfitGangMx',
    },
  ],
  contactEmail: 'MisfitGangRs@proton.me',
  archiveLabel: 'Misfit Gang',
  shareUrl: 'https://misfitgang.lovable.app',
} as const;

