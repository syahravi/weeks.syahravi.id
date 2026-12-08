/** Device presets, safe zones, wallpaper themes, milestone palettes, and typography constants. */

export type DevicePresetId =
  | 'phone-modern'
  | 'phone-16-9'
  | 'desktop-4k'
  | 'desktop-fhd'
  | 'laptop-16-10';

export type ThemeId =
  | 'manifesto-warm'
  | 'oled-night'
  | 'charcoal-gold'
  | 'blueprint-navy'
  | 'mono-paper';

export type CellShape = 'square' | 'rounded' | 'circle' | 'line';
export type GridGrouping = 'continuous' | 'half-decade' | 'decade';
export type DesktopAlign = 'center' | 'right';
export type CaptionMode = 'none' | 'stats' | 'quote';
export type MilestoneColorRole = 'accent' | 'sky' | 'emerald' | 'amber';

export interface SafeZoneRatios {
  top: number;
  bottom: number;
  left: number;
  right: number;
  /** Left blank area ratio applied on desktop when desktopAlign === 'right'. */
  desktopRightAlignLeft?: number;
}

export interface DevicePreset {
  id: DevicePresetId;
  label: string;
  shortLabel: string;
  category: 'phone' | 'desktop';
  width: number;
  height: number;
  safeZone: SafeZoneRatios;
}

export interface WallpaperTheme {
  id: ThemeId;
  name: string;
  isLight: boolean;
  bg: string;
  past: string;
  future: string;
  futureBorder?: string;
  current: string;
  isMonoDoubleIndicator?: boolean;
  textPrimary: string;
  textSecondary: string;
  milestoneColors: Record<MilestoneColorRole, string>;
}

export const DEVICE_PRESETS: Record<DevicePresetId, DevicePreset> = {
  'phone-modern': {
    id: 'phone-modern',
    label: 'HP Modern (iPhone / Android 19.5:9)',
    shortLabel: 'HP Modern',
    category: 'phone',
    width: 1290,
    height: 2796,
    safeZone: { top: 0.27, bottom: 0.1, left: 0.07, right: 0.07 },
  },
  'phone-16-9': {
    id: 'phone-16-9',
    label: 'HP Klasik (16:9)',
    shortLabel: 'HP Klasik',
    category: 'phone',
    width: 1080,
    height: 1920,
    safeZone: { top: 0.22, bottom: 0.08, left: 0.07, right: 0.07 },
  },
  'desktop-4k': {
    id: 'desktop-4k',
    label: 'Desktop 4K / Monitor (16:9)',
    shortLabel: 'Desktop 4K',
    category: 'desktop',
    width: 3840,
    height: 2160,
    safeZone: {
      top: 0.08,
      bottom: 0.08,
      left: 0.06,
      right: 0.06,
      desktopRightAlignLeft: 0.36,
    },
  },
  'desktop-fhd': {
    id: 'desktop-fhd',
    label: 'Desktop FHD (16:9)',
    shortLabel: 'Desktop FHD',
    category: 'desktop',
    width: 1920,
    height: 1080,
    safeZone: {
      top: 0.08,
      bottom: 0.08,
      left: 0.06,
      right: 0.06,
      desktopRightAlignLeft: 0.36,
    },
  },
  'laptop-16-10': {
    id: 'laptop-16-10',
    label: 'Laptop / MacBook (16:10)',
    shortLabel: 'Laptop 16:10',
    category: 'desktop',
    width: 2880,
    height: 1800,
    safeZone: {
      top: 0.08,
      bottom: 0.09,
      left: 0.06,
      right: 0.06,
      desktopRightAlignLeft: 0.36,
    },
  },
};

export const DEVICE_PRESET_LIST: DevicePreset[] = [
  DEVICE_PRESETS['phone-modern'],
  DEVICE_PRESETS['phone-16-9'],
  DEVICE_PRESETS['desktop-4k'],
  DEVICE_PRESETS['desktop-fhd'],
  DEVICE_PRESETS['laptop-16-10'],
];

export const WALLPAPER_THEMES: Record<ThemeId, WallpaperTheme> = {
  'manifesto-warm': {
    id: 'manifesto-warm',
    name: 'Kertas Hangat',
    isLight: true,
    bg: '#FBF3F0',
    past: '#19120F',
    future: '#E6DDD8',
    futureBorder: '#CFC3BC',
    current: '#D63C00',
    textPrimary: '#19120F',
    textSecondary: '#6E6560',
    milestoneColors: {
      accent: '#D63C00',
      sky: '#0369A1',
      emerald: '#15803D',
      amber: '#B45309',
    },
  },
  'oled-night': {
    id: 'oled-night',
    name: 'Malam OLED',
    isLight: false,
    bg: '#000000',
    past: '#E4E4E7',
    future: '#1F1F23',
    current: '#D63C00',
    textPrimary: '#FAFAFA',
    textSecondary: '#71717A',
    milestoneColors: {
      accent: '#F97316',
      sky: '#38BDF8',
      emerald: '#4ADE80',
      amber: '#FBBF24',
    },
  },
  'charcoal-gold': {
    id: 'charcoal-gold',
    name: 'Arang & Emas',
    isLight: false,
    bg: '#16161A',
    past: '#D4CFC7',
    future: '#28282E',
    current: '#C4933F',
    textPrimary: '#F4F1EA',
    textSecondary: '#8A867E',
    milestoneColors: {
      accent: '#E05A2B',
      sky: '#38BDF8',
      emerald: '#4ADE80',
      amber: '#FBBF24',
    },
  },
  'blueprint-navy': {
    id: 'blueprint-navy',
    name: 'Blueprint Malam',
    isLight: false,
    bg: '#14213A',
    past: '#F8F6F3',
    future: '#233557',
    current: '#C4933F',
    textPrimary: '#F8F6F3',
    textSecondary: '#8BA0C4',
    milestoneColors: {
      accent: '#E05A2B',
      sky: '#38BDF8',
      emerald: '#4ADE80',
      amber: '#FBBF24',
    },
  },
  'mono-paper': {
    id: 'mono-paper',
    name: 'Monokrom Tajam',
    isLight: true,
    bg: '#FFFFFF',
    past: '#111111',
    future: '#E5E5E5',
    current: '#111111',
    isMonoDoubleIndicator: true,
    textPrimary: '#111111',
    textSecondary: '#666666',
    milestoneColors: {
      accent: '#111111',
      sky: '#0369A1',
      emerald: '#15803D',
      amber: '#B45309',
    },
  },
};

export const WALLPAPER_THEME_LIST: WallpaperTheme[] = [
  WALLPAPER_THEMES['manifesto-warm'],
  WALLPAPER_THEMES['oled-night'],
  WALLPAPER_THEMES['charcoal-gold'],
  WALLPAPER_THEMES['blueprint-navy'],
  WALLPAPER_THEMES['mono-paper'],
];

export const MILESTONE_COLOR_ROLES: { role: MilestoneColorRole; label: string }[] = [
  { role: 'accent', label: 'Aksen' },
  { role: 'sky', label: 'Biru' },
  { role: 'emerald', label: 'Hijau' },
  { role: 'amber', label: 'Emas' },
];

export const TARGET_YEAR_PRESETS = [70, 80, 90, 100] as const;

export const PRESET_QUOTES: readonly string[] = [
  'Panjang untuk disyukuri, singkat untuk disia-siakan.',
  'Minggu ini tidak datang dua kali.',
  'Satu kotak lagi sudah selesai. Gunakan minggu berikutnya dengan sadar.',
  'Cukup panjang untuk belajar ulang; cukup singkat untuk berhenti menunda.',
];

export const CANVAS_FONTS = {
  sans: '"Inter Variable", system-ui, sans-serif',
  mono: '"JetBrains Mono", monospace',
  serif: '"Instrument Serif", Georgia, serif',
} as const;

export const MAX_MILESTONES = 8;
export const MAX_MILESTONE_LABEL_LENGTH = 24;
export const MAX_TITLE_LENGTH = 32;
export const MAX_QUOTE_LENGTH = 70;
