/** Versioned localStorage persistence with resilient validation and memory fallback. */

import {
  DEVICE_PRESETS,
  MAX_MILESTONES,
  MAX_MILESTONE_LABEL_LENGTH,
  MAX_QUOTE_LENGTH,
  MAX_TITLE_LENGTH,
  PRESET_QUOTES,
  WALLPAPER_THEMES,
  type CaptionMode,
  type CellShape,
  type DesktopAlign,
  type DevicePresetId,
  type GridGrouping,
  type MilestoneColorRole,
  type ThemeId,
} from './presets';
import {
  DEFAULT_DOB_STR,
  DEFAULT_TARGET_YEARS,
  clampTargetYears,
  parseCalendarDate,
} from './weeks';

export const STORAGE_KEY = 'life-in-weeks-v1';
export const SCHEMA_VERSION = 1;

export interface MilestoneItem {
  id: string;
  date: string; // YYYY-MM-DD
  label: string; // max 24 chars
  colorRole: MilestoneColorRole;
}

export interface LifeInWeeksSettings {
  version: number;
  dob: string;
  hasCustomizedDob: boolean;
  targetYears: number;
  devicePreset: DevicePresetId;
  theme: ThemeId;
  cellShape: CellShape;
  gridGrouping: GridGrouping;
  showAgeLabels: boolean;
  desktopAlign: DesktopAlign;
  captionMode: CaptionMode;
  customQuote: string;
  titleLabel: string;
  highlightCurrent: boolean;
  milestones: MilestoneItem[];
  showMilestoneLegend: boolean;
}

export function createDefaultSettings(): LifeInWeeksSettings {
  return {
    version: SCHEMA_VERSION,
    dob: DEFAULT_DOB_STR,
    hasCustomizedDob: false,
    targetYears: DEFAULT_TARGET_YEARS,
    devicePreset: 'phone-modern',
    theme: 'manifesto-warm',
    cellShape: 'rounded',
    gridGrouping: 'decade',
    showAgeLabels: true,
    desktopAlign: 'center',
    captionMode: 'stats',
    customQuote: PRESET_QUOTES[0] ?? 'Panjang untuk disyukuri, singkat untuk disia-siakan.',
    titleLabel: '',
    highlightCurrent: true,
    milestones: [],
    showMilestoneLegend: true,
  };
}

const VALID_SHAPES = new Set<CellShape>(['square', 'rounded', 'circle', 'line']);
const VALID_GROUPINGS = new Set<GridGrouping>(['continuous', 'half-decade', 'decade']);
const VALID_ALIGNS = new Set<DesktopAlign>(['center', 'right']);
const VALID_CAPTIONS = new Set<CaptionMode>(['none', 'stats', 'quote']);
const VALID_ROLES = new Set<MilestoneColorRole>(['accent', 'sky', 'emerald', 'amber']);

function sanitizeMilestone(raw: unknown): MilestoneItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.date !== 'string' || !parseCalendarDate(item.date)) return null;
  if (typeof item.label !== 'string' || !item.label.trim()) return null;

  const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `${item.date}-${item.label}`;
  const colorRole: MilestoneColorRole =
    typeof item.colorRole === 'string' && VALID_ROLES.has(item.colorRole as MilestoneColorRole)
      ? (item.colorRole as MilestoneColorRole)
      : 'accent';

  return {
    id,
    date: item.date,
    label: item.label.trim().slice(0, MAX_MILESTONE_LABEL_LENGTH),
    colorRole,
  };
}

/** Validate and normalize parsed storage JSON into safe LifeInWeeksSettings. */
export function sanitizeSettings(raw: unknown): LifeInWeeksSettings {
  const fallback = createDefaultSettings();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;

  const dob =
    typeof obj.dob === 'string' && parseCalendarDate(obj.dob) ? obj.dob : fallback.dob;

  const devicePreset: DevicePresetId =
    typeof obj.devicePreset === 'string' && obj.devicePreset in DEVICE_PRESETS
      ? (obj.devicePreset as DevicePresetId)
      : fallback.devicePreset;

  const theme: ThemeId =
    typeof obj.theme === 'string' && obj.theme in WALLPAPER_THEMES
      ? (obj.theme as ThemeId)
      : fallback.theme;

  const cellShape: CellShape =
    typeof obj.cellShape === 'string' && VALID_SHAPES.has(obj.cellShape as CellShape)
      ? (obj.cellShape as CellShape)
      : fallback.cellShape;

  const gridGrouping: GridGrouping =
    typeof obj.gridGrouping === 'string' && VALID_GROUPINGS.has(obj.gridGrouping as GridGrouping)
      ? (obj.gridGrouping as GridGrouping)
      : fallback.gridGrouping;

  const desktopAlign: DesktopAlign =
    typeof obj.desktopAlign === 'string' && VALID_ALIGNS.has(obj.desktopAlign as DesktopAlign)
      ? (obj.desktopAlign as DesktopAlign)
      : fallback.desktopAlign;

  const captionMode: CaptionMode =
    typeof obj.captionMode === 'string' && VALID_CAPTIONS.has(obj.captionMode as CaptionMode)
      ? (obj.captionMode as CaptionMode)
      : fallback.captionMode;

  const milestones: MilestoneItem[] = Array.isArray(obj.milestones)
    ? obj.milestones
        .map(sanitizeMilestone)
        .filter((m): m is MilestoneItem => m !== null)
        .slice(0, MAX_MILESTONES)
    : [];

  return {
    version: SCHEMA_VERSION,
    dob,
    hasCustomizedDob:
      typeof obj.hasCustomizedDob === 'boolean' ? obj.hasCustomizedDob : dob !== DEFAULT_DOB_STR,
    targetYears:
      typeof obj.targetYears === 'number'
        ? clampTargetYears(obj.targetYears)
        : fallback.targetYears,
    devicePreset,
    theme,
    cellShape,
    gridGrouping,
    showAgeLabels:
      typeof obj.showAgeLabels === 'boolean' ? obj.showAgeLabels : fallback.showAgeLabels,
    desktopAlign,
    captionMode,
    customQuote:
      typeof obj.customQuote === 'string'
        ? obj.customQuote.slice(0, MAX_QUOTE_LENGTH)
        : fallback.customQuote,
    titleLabel:
      typeof obj.titleLabel === 'string'
        ? obj.titleLabel.slice(0, MAX_TITLE_LENGTH)
        : fallback.titleLabel,
    highlightCurrent:
      typeof obj.highlightCurrent === 'boolean'
        ? obj.highlightCurrent
        : fallback.highlightCurrent,
    milestones,
    showMilestoneLegend:
      typeof obj.showMilestoneLegend === 'boolean'
        ? obj.showMilestoneLegend
        : fallback.showMilestoneLegend,
  };
}

export function loadSettings(): LifeInWeeksSettings {
  if (typeof window === 'undefined') return createDefaultSettings();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSettings();
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return createDefaultSettings();
  }
}

export function saveSettings(settings: LifeInWeeksSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private-mode restrictions; app keeps state in memory.
  }
}

export function clearSettings(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore restricted storage errors.
  }
}
