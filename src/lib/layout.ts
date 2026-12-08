/** Pure coordinate solver ensuring grid, labels, captions, and legend always fit inside device safe zones. */

import {
  DEVICE_PRESETS,
  type CaptionMode,
  type DesktopAlign,
  type DevicePresetId,
  type GridGrouping,
  type MilestoneColorRole,
} from './presets';
import { WEEKS_PER_YEAR, clampTargetYears } from './weeks';

export interface BoxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AgeLabelSpec {
  age: number;
  x: number; // right-aligned anchor inside safeRect
  y: number; // vertical center of the row
  fontSize: number;
}

export interface LegendItemSpec {
  label: string;
  colorRole: MilestoneColorRole;
  x: number;
  y: number;
  width: number;
  height: number;
  dotRadius: number;
  fontSize: number;
}

export interface LayoutInput {
  devicePreset: DevicePresetId;
  targetYears: number;
  gridGrouping: GridGrouping;
  showAgeLabels: boolean;
  desktopAlign: DesktopAlign;
  captionMode: CaptionMode;
  titleLabel: string;
  customQuote: string;
  legendItems: { label: string; colorRole: MilestoneColorRole }[];
  showMilestoneLegend: boolean;
}

export interface WallpaperLayout {
  canvasWidth: number;
  canvasHeight: number;
  safeRect: BoxRect;
  gridRect: BoxRect;
  contentRect: BoxRect;
  rows: number;
  cols: number;
  cellSize: number;
  cellGap: number;
  colPitch: number;
  rowPitch: number;
  groupInterval: number;
  groupExtraGap: number;
  rowYPositions: number[];
  ageLabels: AgeLabelSpec[];
  titleSpec: {
    text: string;
    x: number;
    y: number;
    maxWidth: number;
    fontSize: number;
    height: number;
  } | null;
  statsSpec: {
    x: number;
    y: number;
    maxWidth: number;
    fontSize: number;
    height: number;
  } | null;
  quoteSpec: {
    lines: string[];
    x: number;
    y: number;
    maxWidth: number;
    fontSize: number;
    lineHeight: number;
    height: number;
  } | null;
  legendItems: LegendItemSpec[];
  legendBox: BoxRect | null;
}

/** Compute the mandatory pixel safe zone for a preset and desktop alignment. */
export function getSafeRect(devicePreset: DevicePresetId, desktopAlign: DesktopAlign): BoxRect {
  const preset = DEVICE_PRESETS[devicePreset];
  const { width, height, safeZone, category } = preset;

  const leftRatio =
    category === 'desktop' && desktopAlign === 'right' && safeZone.desktopRightAlignLeft
      ? Math.max(safeZone.left, safeZone.desktopRightAlignLeft)
      : safeZone.left;

  const x = Math.round(width * leftRatio);
  const y = Math.round(height * safeZone.top);
  const rightEdge = Math.round(width * (1 - safeZone.right));
  const bottomEdge = Math.round(height * (1 - safeZone.bottom));

  return {
    x,
    y,
    width: Math.max(1, rightEdge - x),
    height: Math.max(1, bottomEdge - y),
  };
}

/** Wrap short quote text cleanly into at most 2 lines given an approximate character capacity. */
export function wrapQuoteLines(quote: string, maxCharsPerLine: number): string[] {
  const clean = quote.trim();
  if (!clean) return [];
  if (clean.length <= maxCharsPerLine) return [clean];

  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine || current === '') {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === 1) {
        // Put remaining words onto second line without exceeding 2 lines
        const restIndex = words.indexOf(word);
        const rest = words.slice(restIndex).join(' ');
        lines.push(rest);
        current = '';
        break;
      }
    }
  }

  if (current) lines.push(current);
  return lines.slice(0, 2);
}

/** Compute exact pixel coordinates for every grid cell, label, caption, and legend strictly within safeRect. */
export function computeWallpaperLayout(input: LayoutInput): WallpaperLayout {
  const preset = DEVICE_PRESETS[input.devicePreset];
  const rows = clampTargetYears(input.targetYears);
  const cols = WEEKS_PER_YEAR;
  const safeRect = getSafeRect(input.devicePreset, input.desktopAlign);

  const minSide = Math.min(preset.width, preset.height);
  const showCaptions = input.captionMode !== 'none';
  const trimmedTitle = showCaptions ? input.titleLabel.trim() : '';
  const trimmedQuote = input.captionMode === 'quote' ? input.customQuote.trim() : '';
  const activeLegend =
    showCaptions && input.showMilestoneLegend ? input.legendItems.slice(0, 8) : [];

  // Allocate caption heights strictly from safeRect budget first so grid always stays inside safeRect
  const titleFontSize = trimmedTitle
    ? Math.max(12, Math.min(safeRect.width * 0.045, minSide * 0.022))
    : 0;
  const titleHeight = trimmedTitle ? titleFontSize * 1.25 : 0;
  const titleGap = trimmedTitle ? Math.max(8, safeRect.height * 0.016) : 0;

  const showStats = input.captionMode === 'stats' || input.captionMode === 'quote';
  const statsFontSize = showStats
    ? Math.max(10, Math.min(safeRect.width * 0.028, minSide * 0.017))
    : 0;
  const statsHeight = showStats ? statsFontSize * 1.35 : 0;
  const statsGap = showStats ? Math.max(8, safeRect.height * 0.018) : 0;

  const quoteFontSize = trimmedQuote
    ? Math.max(13, Math.min(safeRect.width * 0.04, minSide * 0.025))
    : 0;
  const approxCharWidth = quoteFontSize * 0.44;
  const maxCharsPerLine = approxCharWidth > 0 ? Math.max(22, Math.floor(safeRect.width / approxCharWidth)) : 40;
  const quoteLines = trimmedQuote ? wrapQuoteLines(trimmedQuote, maxCharsPerLine) : [];
  const quoteLineHeight = quoteFontSize * 1.28;
  const quoteHeight = quoteLines.length > 0 ? quoteLines.length * quoteLineHeight : 0;
  const quoteGap = quoteLines.length > 0 ? Math.max(6, safeRect.height * 0.012) : 0;

  const legendFontSize =
    activeLegend.length > 0 ? Math.max(10, Math.min(safeRect.width * 0.026, minSide * 0.0155)) : 0;
  const legendRowHeight = legendFontSize > 0 ? legendFontSize * 1.45 : 0;
  const legendRowsNeeded = activeLegend.length > 4 ? 2 : activeLegend.length > 0 ? 1 : 0;
  const legendRowGap = legendRowsNeeded > 1 ? legendFontSize * 0.55 : 0;
  const legendHeight =
    legendRowsNeeded > 0
      ? legendRowsNeeded * legendRowHeight + (legendRowsNeeded - 1) * legendRowGap
      : 0;
  const legendTopGap = activeLegend.length > 0 ? Math.max(8, safeRect.height * 0.016) : 0;

  // Compute reserved vertical chrome and scale down chrome cleanly on very tight screens
  let totalChromeHeight =
    titleHeight + titleGap + statsGap + statsHeight + quoteGap + quoteHeight + legendTopGap + legendHeight;

  const maxChromeBudget = safeRect.height * 0.24;
  if (totalChromeHeight > maxChromeBudget && totalChromeHeight > 0) {
    const scale = maxChromeBudget / totalChromeHeight;
    totalChromeHeight = maxChromeBudget;
    // Uniformly scale chrome sizes proportionally on dense viewports
    return computeScaledLayout(input, preset, safeRect, rows, cols, scale, {
      trimmedTitle,
      quoteLines,
      activeLegend,
      titleFontSize,
      titleHeight,
      titleGap,
      statsFontSize,
      statsHeight,
      statsGap,
      quoteFontSize,
      quoteLineHeight,
      quoteHeight,
      quoteGap,
      legendFontSize,
      legendRowHeight,
      legendRowGap,
      legendHeight,
      legendTopGap,
    });
  }

  return computeScaledLayout(input, preset, safeRect, rows, cols, 1, {
    trimmedTitle,
    quoteLines,
    activeLegend,
    titleFontSize,
    titleHeight,
    titleGap,
    statsFontSize,
    statsHeight,
    statsGap,
    quoteFontSize,
    quoteLineHeight,
    quoteHeight,
    quoteGap,
    legendFontSize,
    legendRowHeight,
    legendRowGap,
    legendHeight,
    legendTopGap,
  });
}

interface ChromeMetrics {
  trimmedTitle: string;
  quoteLines: string[];
  activeLegend: { label: string; colorRole: MilestoneColorRole }[];
  titleFontSize: number;
  titleHeight: number;
  titleGap: number;
  statsFontSize: number;
  statsHeight: number;
  statsGap: number;
  quoteFontSize: number;
  quoteLineHeight: number;
  quoteHeight: number;
  quoteGap: number;
  legendFontSize: number;
  legendRowHeight: number;
  legendRowGap: number;
  legendHeight: number;
  legendTopGap: number;
}

function computeScaledLayout(
  input: LayoutInput,
  preset: (typeof DEVICE_PRESETS)[DevicePresetId],
  safeRect: BoxRect,
  rows: number,
  cols: number,
  chromeScale: number,
  m: ChromeMetrics,
): WallpaperLayout {
  const titleFontSize = m.titleFontSize * chromeScale;
  const titleHeight = m.titleHeight * chromeScale;
  const titleGap = m.titleGap * chromeScale;
  const statsFontSize = m.statsFontSize * chromeScale;
  const statsHeight = m.statsHeight * chromeScale;
  const statsGap = m.statsGap * chromeScale;
  const quoteFontSize = m.quoteFontSize * chromeScale;
  const quoteLineHeight = m.quoteLineHeight * chromeScale;
  const quoteHeight = m.quoteHeight * chromeScale;
  const quoteGap = m.quoteGap * chromeScale;
  const legendFontSize = m.legendFontSize * chromeScale;
  const legendRowHeight = m.legendRowHeight * chromeScale;
  const legendRowGap = m.legendRowGap * chromeScale;
  const legendHeight = m.legendHeight * chromeScale;
  const legendTopGap = m.legendTopGap * chromeScale;

  const topChrome = titleHeight + titleGap;
  const bottomChrome = statsGap + statsHeight + quoteGap + quoteHeight + legendTopGap + legendHeight;

  const availGridHeight = Math.max(10, safeRect.height - topChrome - bottomChrome);

  const groupInterval =
    input.gridGrouping === 'decade' ? 10 : input.gridGrouping === 'half-decade' ? 5 : 0;
  const groupCount = groupInterval > 0 ? Math.floor((rows - 1) / groupInterval) : 0;

  const gapRatio = 0.28;
  const groupGapFactor = groupInterval === 10 ? 0.65 : groupInterval === 5 ? 0.48 : 0;

  // Reserve age-label gutter inside safeRect.width if enabled in decade grouping
  const showAge = input.showAgeLabels && input.gridGrouping === 'decade';
  const maxAgeFont = Math.min(safeRect.height / rows, safeRect.width * 0.022);
  const ageFontSize = showAge ? Math.max(8, Math.min(18, maxAgeFont * 0.85)) : 0;
  const ageGutterWidth = showAge ? ageFontSize * 3.4 : 0;

  const availGridWidth = Math.max(10, safeRect.width - ageGutterWidth);
  const widthUnits = cols - gapRatio;
  const heightUnits = rows - gapRatio + groupCount * groupGapFactor;

  const pitch = Math.min(availGridWidth / widthUnits, availGridHeight / heightUnits);
  const cellGap = pitch * gapRatio;
  const cellSize = pitch * (1 - gapRatio);
  const groupExtraGap = pitch * groupGapFactor;

  const gridWidth = widthUnits * pitch;
  const gridHeight = heightUnits * pitch;

  const totalBlockWidth = ageGutterWidth + gridWidth;
  const totalBlockHeight = topChrome + gridHeight + bottomChrome;

  // Center the composed block within safeRect horizontally and vertically
  const blockX = safeRect.x + Math.max(0, (safeRect.width - totalBlockWidth) / 2);
  const blockY = safeRect.y + Math.max(0, (safeRect.height - totalBlockHeight) / 2);

  const gridX = blockX + ageGutterWidth;
  const gridY = blockY + topChrome;
  const contentCenterX = safeRect.x + safeRect.width / 2;

  const rowYPositions: number[] = [];
  let cursorY = gridY;
  for (let r = 0; r < rows; r += 1) {
    rowYPositions.push(cursorY);
    cursorY += pitch;
    if (groupInterval > 0 && (r + 1) % groupInterval === 0 && r + 1 < rows) {
      cursorY += groupExtraGap;
    }
  }

  const finalAgeFontSize = showAge ? Math.min(cellSize, Math.max(5, ageFontSize)) : 0;
  const ageLabels: AgeLabelSpec[] = [];
  if (showAge) {
    const labelRightX = gridX - Math.max(4, finalAgeFontSize * 0.65);
    for (let r = 0; r < rows; r += 10) {
      ageLabels.push({
        age: r,
        x: Math.max(safeRect.x + finalAgeFontSize * 2.1, labelRightX),
        y: rowYPositions[r]! + cellSize / 2,
        fontSize: finalAgeFontSize,
      });
    }
  }

  const titleSpec = m.trimmedTitle
    ? {
        text: m.trimmedTitle,
        x: contentCenterX,
        y: blockY + titleHeight / 2,
        maxWidth: safeRect.width,
        fontSize: titleFontSize,
        height: titleHeight,
      }
    : null;

  let bottomCursor = gridY + gridHeight;

  const statsSpec =
    statsHeight > 0
      ? {
          x: contentCenterX,
          y: bottomCursor + statsGap + statsHeight / 2,
          maxWidth: safeRect.width,
          fontSize: statsFontSize,
          height: statsHeight,
        }
      : null;
  if (statsHeight > 0) {
    bottomCursor += statsGap + statsHeight;
  }

  const quoteSpec =
    m.quoteLines.length > 0
      ? {
          lines: m.quoteLines,
          x: contentCenterX,
          y: bottomCursor + quoteGap,
          maxWidth: safeRect.width,
          fontSize: quoteFontSize,
          lineHeight: quoteLineHeight,
          height: quoteHeight,
        }
      : null;
  if (quoteHeight > 0) {
    bottomCursor += quoteGap + quoteHeight;
  }

  const legendItems: LegendItemSpec[] = [];
  let legendBox: BoxRect | null = null;
  if (m.activeLegend.length > 0) {
    const legendStartY = bottomCursor + legendTopGap;
    const perRow = m.activeLegend.length > 4 ? Math.ceil(m.activeLegend.length / 2) : m.activeLegend.length;
    const dotRadius = Math.max(3, legendFontSize * 0.34);
    const itemPaddingX = legendFontSize * 1.1;
    const approxItemWidth = (label: string) =>
      Math.min(
        safeRect.width / perRow - itemPaddingX * 0.4,
        dotRadius * 2 + legendFontSize * 0.65 + label.length * legendFontSize * 0.62,
      );

    const rowCount = Math.ceil(m.activeLegend.length / perRow);
    let minLegendX = Infinity;
    let maxLegendRight = -Infinity;

    for (let rowIdx = 0; rowIdx < rowCount; rowIdx += 1) {
      const slice = m.activeLegend.slice(rowIdx * perRow, (rowIdx + 1) * perRow);
      const widths = slice.map((item) => approxItemWidth(item.label));
      const rawRowTotal =
        widths.reduce((acc, w) => acc + w, 0) + Math.max(0, slice.length - 1) * itemPaddingX;
      const fitScale = rawRowTotal > safeRect.width ? safeRect.width / rawRowTotal : 1;
      const scaledRowTotal = rawRowTotal * fitScale;
      let itemX = contentCenterX - scaledRowTotal / 2;
      const itemY = legendStartY + rowIdx * (legendRowHeight + legendRowGap);

      for (let idx = 0; idx < slice.length; idx += 1) {
        const w = widths[idx]! * fitScale;
        legendItems.push({
          label: slice[idx]!.label,
          colorRole: slice[idx]!.colorRole,
          x: itemX,
          y: itemY,
          width: w,
          height: legendRowHeight,
          dotRadius: dotRadius * fitScale,
          fontSize: legendFontSize * fitScale,
        });
        minLegendX = Math.min(minLegendX, itemX);
        maxLegendRight = Math.max(maxLegendRight, itemX + w);
        itemX += w + itemPaddingX * fitScale;
      }
    }

    legendBox = {
      x: Math.max(safeRect.x, minLegendX),
      y: legendStartY,
      width: Math.min(safeRect.width, maxLegendRight - Math.max(safeRect.x, minLegendX)),
      height: legendHeight,
    };
  }

  return {
    canvasWidth: preset.width,
    canvasHeight: preset.height,
    safeRect,
    gridRect: {
      x: gridX,
      y: gridY,
      width: gridWidth,
      height: gridHeight,
    },
    contentRect: {
      x: blockX,
      y: blockY,
      width: totalBlockWidth,
      height: totalBlockHeight,
    },
    rows,
    cols,
    cellSize,
    cellGap,
    colPitch: pitch,
    rowPitch: pitch,
    groupInterval,
    groupExtraGap,
    rowYPositions,
    ageLabels,
    titleSpec,
    statsSpec,
    quoteSpec,
    legendItems,
    legendBox,
  };
}
