export interface BotanicalColors {
  flower: string;
  stem: string;
  line: string;
  text: string;
  vein: string;
  core: string;
}

export interface BotanicalPalette {
  id: string;
  name: string;
  bg: string;
  flower: string;
  stem: string;
  line: string;
  text: string;
  core: string;
  isLight: boolean;
}

export type MotionPresetId =
  | 'breathe'
  | 'grow'
  | 'typed'
  | 'wind'
  | 'reach'
  | 'scatter'
  | 'visit';

export interface MotionPreset {
  id: MotionPresetId;
  label: string;
  sub: string;
  periodMs: number;
}

export const BOTANICAL_FONT_FAMILY = '"Playfair Display", Georgia, serif';

export const BOTANICAL_PALETTES: readonly BotanicalPalette[] = [
  {
    id: 'linen',
    name: 'Linen',
    bg: '#F1EBE0',
    flower: '#D9472B',
    stem: '#5E6B4E',
    line: '#FFD3C2',
    text: '#1E1B18',
    core: '#1E1B18',
    isLight: true,
  },
  {
    id: 'butter',
    name: 'Butter',
    bg: '#F6E7B8',
    flower: '#D8432C',
    stem: '#4F6B3A',
    line: '#FFCDB8',
    text: '#241D14',
    core: '#241D14',
    isLight: true,
  },
  {
    id: 'ember',
    name: 'Ember',
    bg: '#1C1C1B',
    flower: '#D9603A',
    stem: '#A8A08A',
    line: '#FFD0B8',
    text: '#F4EFE6',
    core: '#0E0B0A',
    isLight: false,
  },
  {
    id: 'night',
    name: 'Night',
    bg: '#0A1520',
    flower: '#F2502E',
    stem: '#6F8E9E',
    line: '#FFC2AE',
    text: '#FFFFFF',
    core: '#05080C',
    isLight: false,
  },
  {
    id: 'soft',
    name: 'Soft',
    bg: '#181F2C',
    flower: '#EB6F70',
    stem: '#8AA6A3',
    line: '#FFD6D2',
    text: '#FFFFFF',
    core: '#0B0E15',
    isLight: false,
  },
  {
    id: 'field',
    name: 'Field',
    bg: '#22301F',
    flower: '#E8643C',
    stem: '#B9C79A',
    line: '#FFD8C2',
    text: '#F6F1E6',
    core: '#0F160E',
    isLight: false,
  },
  {
    id: 'dusk',
    name: 'Dusk',
    bg: '#2A1E2E',
    flower: '#F07A5A',
    stem: '#B49AB8',
    line: '#FFD9CC',
    text: '#FFF4EE',
    core: '#140D16',
    isLight: false,
  },
  {
    id: 'clay',
    name: 'Clay',
    bg: '#3A2A22',
    flower: '#F28C5B',
    stem: '#C9B79C',
    line: '#FFE0CC',
    text: '#FFF6EC',
    core: '#1C130E',
    isLight: false,
  },
  {
    id: 'blush',
    name: 'Blush',
    bg: '#F4D6D0',
    flower: '#C83A30',
    stem: '#6E7F5C',
    line: '#FFE1DA',
    text: '#2A1A18',
    core: '#2A1A18',
    isLight: true,
  },
  {
    id: 'mono',
    name: 'Mono',
    bg: '#0B0B0C',
    flower: '#E9E4DA',
    stem: '#6B6B6B',
    line: '#0B0B0C',
    text: '#FFFFFF',
    core: '#0B0B0C',
    isLight: false,
  },
];

export const DEFAULT_PALETTE_INDEX = 0;

export const MOTION_PRESETS: readonly MotionPreset[] = [
  { id: 'breathe', label: 'Breathe', sub: 'Ayunan lembut · 3d', periodMs: 3000 },
  { id: 'grow', label: 'Grow & wither', sub: 'Mekar lalu layu · 6d', periodMs: 6000 },
  { id: 'typed', label: 'Typed', sub: 'Ketik, potong, ulang · 5d', periodMs: 5000 },
  { id: 'wind', label: 'Gust', sub: 'Hembusan angin · 4d', periodMs: 4000 },
  { id: 'reach', label: 'Reach', sub: 'Ikuti cahaya · 6d', periodMs: 6000 },
  { id: 'scatter', label: 'Scatter', sub: 'Mekar acak · 6d', periodMs: 6000 },
  { id: 'visit', label: 'Visitor', sub: 'Kupu-kupu singgah · 7d', periodMs: 7000 },
];

export function getPaletteByIndex(index: number): {
  palette: BotanicalPalette;
  bg: string;
  colors: BotanicalColors;
} {
  const palette = BOTANICAL_PALETTES[index] ?? BOTANICAL_PALETTES[DEFAULT_PALETTE_INDEX];
  return {
    palette,
    bg: palette.bg,
    colors: {
      flower: palette.flower,
      stem: palette.stem,
      line: palette.line,
      text: palette.text,
      vein: palette.bg,
      core: palette.core,
    },
  };
}

export function getPresetById(id: MotionPresetId): MotionPreset {
  return MOTION_PRESETS.find((preset) => preset.id === id) ?? MOTION_PRESETS[0];
}
