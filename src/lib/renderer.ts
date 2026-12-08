/** Shared HTML5 Canvas 2D renderer used identically by Live Preview and full-res PNG export. */

import { computeWallpaperLayout, type WallpaperLayout } from './layout';
import {
  CANVAS_FONTS,
  DEVICE_PRESETS,
  WALLPAPER_THEMES,
  type CellShape,
  type WallpaperTheme,
} from './presets';
import type { LifeInWeeksSettings, MilestoneItem } from './storage';
import {
  calculateLifeWeeks,
  dateToWeekIndex,
  formatIdNumber,
  type LifeWeeksResult,
} from './weeks';

function addRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function traceCellPath(
  ctx: CanvasRenderingContext2D,
  shape: CellShape,
  x: number,
  y: number,
  size: number,
): void {
  if (shape === 'square') {
    ctx.beginPath();
    ctx.rect(x, y, size, size);
    return;
  }

  if (shape === 'rounded') {
    addRoundedRectPath(ctx, x, y, size, size, size * 0.25);
    return;
  }

  if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    return;
  }

  // 'line': vertical pill bar centered in cell (width = 45% cell, height = 100% cell)
  const barWidth = size * 0.45;
  const barX = x + (size - barWidth) / 2;
  addRoundedRectPath(ctx, barX, y, barWidth, size, barWidth / 2);
}

function drawCurrentWeekIndicator(
  ctx: CanvasRenderingContext2D,
  shape: CellShape,
  x: number,
  y: number,
  size: number,
  fillColor: string,
  ringColor: string,
  isMonoDoubleIndicator: boolean,
): void {
  const strokeWidth = Math.max(1, size * (isMonoDoubleIndicator ? 0.14 : 0.15));

  if (isMonoDoubleIndicator) {
    // Mono theme uses inner smaller solid shape + outer thin ring/frame across every cellShape
    const innerScale = 0.62;
    if (shape === 'line') {
      const innerBarWidth = size * 0.45 * 0.68;
      const innerBarHeight = size * 0.72;
      const ix = x + (size - innerBarWidth) / 2;
      const iy = y + (size - innerBarHeight) / 2;
      addRoundedRectPath(ctx, ix, iy, innerBarWidth, innerBarHeight, innerBarWidth / 2);
      ctx.fillStyle = fillColor;
      ctx.fill();

      const outerPad = Math.max(1.2, size * 0.14);
      const outerW = size * 0.45 + outerPad * 2;
      const outerH = size + outerPad * 2;
      addRoundedRectPath(
        ctx,
        x + (size - outerW) / 2,
        y - outerPad,
        outerW,
        outerH,
        outerW / 2,
      );
      ctx.lineWidth = strokeWidth;
      ctx.strokeStyle = ringColor;
      ctx.stroke();
      return;
    }

    const innerSize = size * innerScale;
    const inset = (size - innerSize) / 2;
    traceCellPath(ctx, shape, x + inset, y + inset, innerSize);
    ctx.fillStyle = fillColor;
    ctx.fill();

    const outerPad = Math.max(1, size * 0.14);
    traceCellPath(ctx, shape, x - outerPad, y - outerPad, size + outerPad * 2);
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = ringColor;
    ctx.stroke();
    return;
  }

  // Standard colored themes: solid fill + crisp surrounding halo ring
  traceCellPath(ctx, shape, x, y, size);
  ctx.fillStyle = fillColor;
  ctx.fill();

  const haloPad = Math.max(1.1, size * 0.22);
  if (shape === 'line') {
    const outerW = size * 0.45 + haloPad * 2;
    const outerH = size + haloPad * 2;
    addRoundedRectPath(
      ctx,
      x + (size - outerW) / 2,
      y - haloPad,
      outerW,
      outerH,
      outerW / 2,
    );
  } else {
    traceCellPath(ctx, shape, x - haloPad, y - haloPad, size + haloPad * 2);
  }
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = ringColor;
  ctx.stroke();
}

function fitFontSizeToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  baseSize: number,
  maxWidth: number,
  fontTemplate: (size: number) => string,
  minSize: number = 8,
): number {
  let size = baseSize;
  ctx.font = fontTemplate(size);
  const measured = ctx.measureText(text).width;
  if (measured > maxWidth && measured > 0) {
    size = Math.max(minSize, size * (maxWidth / measured));
    ctx.font = fontTemplate(size);
  }
  return size;
}

export interface DrawWallpaperResult {
  layout: WallpaperLayout;
  life: LifeWeeksResult;
}

/**
 * Draw the entire wallpaper into a Canvas 2D context positioned in logical preset coordinates
 * (0..canvasWidth × 0..canvasHeight). Caller sets transform for DPR / preview scaling.
 */
export function drawWallpaper(
  ctx: CanvasRenderingContext2D,
  settings: LifeInWeeksSettings,
  todayStr: string,
): DrawWallpaperResult {
  const theme: WallpaperTheme = WALLPAPER_THEMES[settings.theme];
  const life = calculateLifeWeeks(settings.dob, todayStr, settings.targetYears);

  // Map active milestones onto week indices. Top/earliest entry in list wins on index collision.
  const milestoneByWeek = new Map<number, MilestoneItem>();
  const activeLegendMilestones: { label: string; colorRole: MilestoneItem['colorRole'] }[] = [];

  for (const item of settings.milestones) {
    const idx = dateToWeekIndex(settings.dob, item.date, settings.targetYears);
    if (idx !== null) {
      if (!milestoneByWeek.has(idx)) {
        milestoneByWeek.set(idx, item);
      }
      activeLegendMilestones.push({ label: item.label, colorRole: item.colorRole });
    }
  }

  const layout = computeWallpaperLayout({
    devicePreset: settings.devicePreset,
    targetYears: settings.targetYears,
    gridGrouping: settings.gridGrouping,
    showAgeLabels: settings.showAgeLabels,
    desktopAlign: settings.desktopAlign,
    captionMode: settings.captionMode,
    titleLabel: settings.titleLabel,
    customQuote: settings.customQuote,
    legendItems: activeLegendMilestones,
    showMilestoneLegend: settings.showMilestoneLegend,
  });

  // 1. Background
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, layout.canvasWidth, layout.canvasHeight);

  // 2. Optional top title label
  if (layout.titleSpec) {
    const { text, x, y, maxWidth, fontSize } = layout.titleSpec;
    const upper = text.toUpperCase();
    ctx.save();
    ctx.fillStyle = theme.textPrimary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitFontSizeToWidth(
      ctx,
      upper,
      fontSize,
      maxWidth,
      (s) => `600 ${s}px ${CANVAS_FONTS.mono}`,
    );
    ctx.fillText(upper, x, y, maxWidth);
    ctx.restore();
  }

  // 3. Decade age labels on left margin
  if (layout.ageLabels.length > 0) {
    ctx.save();
    ctx.fillStyle = theme.textSecondary;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const label of layout.ageLabels) {
      ctx.font = `500 ${label.fontSize}px ${CANVAS_FONTS.mono}`;
      ctx.fillText(String(label.age), label.x, label.y);
    }
    ctx.restore();
  }

  // 4. Grid cells (rows × 52)
  const { gridRect, rows, cols, cellSize, colPitch, rowYPositions } = layout;
  const futureBorderWidth = Math.max(0.75, cellSize * 0.08);

  for (let r = 0; r < rows; r += 1) {
    const cellY = rowYPositions[r]!;
    for (let c = 0; c < cols; c += 1) {
      const weekIndex = r * cols + c;
      const cellX = gridRect.x + c * colPitch;
      const milestone = milestoneByWeek.get(weekIndex);
      const isCurrent =
        settings.highlightCurrent &&
        life.passedWeeks < life.totalWeeks &&
        weekIndex === life.passedWeeks;
      const isPast = weekIndex < life.passedWeeks;

      if (isCurrent) {
        const fill = milestone
          ? theme.milestoneColors[milestone.colorRole]
          : theme.current;
        const ring = theme.current;
        drawCurrentWeekIndicator(
          ctx,
          settings.cellShape,
          cellX,
          cellY,
          cellSize,
          fill,
          ring,
          Boolean(theme.isMonoDoubleIndicator),
        );
        continue;
      }

      if (milestone) {
        traceCellPath(ctx, settings.cellShape, cellX, cellY, cellSize);
        ctx.fillStyle = theme.milestoneColors[milestone.colorRole];
        ctx.fill();
        continue;
      }

      traceCellPath(ctx, settings.cellShape, cellX, cellY, cellSize);
      if (isPast) {
        ctx.fillStyle = theme.past;
        ctx.fill();
      } else {
        ctx.fillStyle = theme.future;
        ctx.fill();
        if (theme.futureBorder) {
          ctx.lineWidth = futureBorderWidth;
          ctx.strokeStyle = theme.futureBorder;
          ctx.stroke();
        }
      }
    }
  }

  // 5. Stats caption line
  if (layout.statsSpec) {
    const statsText = `MINGGU ${formatIdNumber(life.currentWeekNumber)} / ${formatIdNumber(life.totalWeeks)} · ${life.percentPassed} BERLALU · ${formatIdNumber(life.remainingWeeks)} TERSISA`;
    ctx.save();
    ctx.fillStyle = theme.textSecondary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitFontSizeToWidth(
      ctx,
      statsText,
      layout.statsSpec.fontSize,
      layout.statsSpec.maxWidth,
      (s) => `500 ${s}px ${CANVAS_FONTS.mono}`,
    );
    ctx.fillText(statsText, layout.statsSpec.x, layout.statsSpec.y, layout.statsSpec.maxWidth);
    ctx.restore();
  }

  // 6. Reflective italic serif quote
  if (layout.quoteSpec && layout.quoteSpec.lines.length > 0) {
    const { lines, x, y, maxWidth, fontSize, lineHeight } = layout.quoteSpec;
    ctx.save();
    ctx.fillStyle = theme.textPrimary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let fittedSize = fontSize;
    for (const line of lines) {
      const candidate = fitFontSizeToWidth(
        ctx,
        line,
        fittedSize,
        maxWidth,
        (s) => `italic 400 ${s}px ${CANVAS_FONTS.serif}`,
      );
      fittedSize = Math.min(fittedSize, candidate);
    }
    ctx.font = `italic 400 ${fittedSize}px ${CANVAS_FONTS.serif}`;
    lines.forEach((line, idx) => {
      ctx.fillText(line, x, y + idx * lineHeight, maxWidth);
    });
    ctx.restore();
  }

  // 7. Milestone legend (centered accurately via Canvas text measurement)
  if (layout.legendItems.length > 0) {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    // Group legend items by Y row so measured widths center cleanly
    const rowsMap = new Map<number, typeof layout.legendItems>();
    for (const item of layout.legendItems) {
      const key = Math.round(item.y);
      const list = rowsMap.get(key) ?? [];
      list.push(item);
      rowsMap.set(key, list);
    }

    const centerAnchorX = layout.safeRect.x + layout.safeRect.width / 2;

    for (const rowItems of rowsMap.values()) {
      const fontSize = rowItems[0]!.fontSize;
      const dotRadius = rowItems[0]!.dotRadius;
      const itemGap = fontSize * 1.1;
      const dotTextGap = fontSize * 0.55;
      ctx.font = `500 ${fontSize}px ${CANVAS_FONTS.sans}`;

      const measuredWidths = rowItems.map(
        (item) => dotRadius * 2 + dotTextGap + ctx.measureText(item.label).width,
      );
      const totalWidth =
        measuredWidths.reduce((a, b) => a + b, 0) + Math.max(0, rowItems.length - 1) * itemGap;
      const scale =
        totalWidth > layout.safeRect.width ? layout.safeRect.width / totalWidth : 1;

      const scaledFont = fontSize * scale;
      const scaledDot = dotRadius * scale;
      ctx.font = `500 ${scaledFont}px ${CANVAS_FONTS.sans}`;

      let cursorX = centerAnchorX - (totalWidth * scale) / 2;
      const centerY = rowItems[0]!.y + rowItems[0]!.height / 2;

      rowItems.forEach((item, idx) => {
        const w = measuredWidths[idx]! * scale;
        ctx.beginPath();
        ctx.arc(cursorX + scaledDot, centerY, scaledDot, 0, Math.PI * 2);
        ctx.fillStyle = theme.milestoneColors[item.colorRole];
        ctx.fill();

        ctx.fillStyle = theme.textSecondary;
        ctx.fillText(item.label, cursorX + scaledDot * 2 + dotTextGap * scale, centerY);
        cursorX += w + itemGap * scale;
      });
    }

    ctx.restore();
  }

  return { layout, life };
}

/** Render a crisp scaled preview into a DOM canvas matching container CSS size and DPR. */
export function renderPreviewCanvas(
  canvas: HTMLCanvasElement,
  settings: LifeInWeeksSettings,
  todayStr: string,
  cssWidth: number,
  cssHeight: number,
  dpr: number = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
): DrawWallpaperResult | null {
  const preset = DEVICE_PRESETS[settings.devicePreset];
  const safeCssW = Math.max(1, Math.round(cssWidth));
  const safeCssH = Math.max(1, Math.round(cssHeight));
  const targetPixelW = Math.max(1, Math.round(safeCssW * dpr));
  const targetPixelH = Math.max(1, Math.round(safeCssH * dpr));

  if (canvas.width !== targetPixelW || canvas.height !== targetPixelH) {
    canvas.width = targetPixelW;
    canvas.height = targetPixelH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.save();
  ctx.setTransform(targetPixelW / preset.width, 0, 0, targetPixelH / preset.height, 0, 0);
  const result = drawWallpaper(ctx, settings, todayStr);
  ctx.restore();
  return result;
}

/** Generate a full-resolution PNG Blob after ensuring self-hosted fonts are ready. */
export async function exportWallpaperPng(
  settings: LifeInWeeksSettings,
  todayStr: string,
): Promise<{ blob: Blob; filename: string; width: number; height: number }> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const preset = DEVICE_PRESETS[settings.devicePreset];
  const canvas = document.createElement('canvas');
  canvas.width = preset.width;
  canvas.height = preset.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context tidak tersedia di peramban ini.');
  }

  drawWallpaper(ctx, settings, todayStr);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error('Gagal membuat file PNG dari kanvas.'));
        }
      },
      'image/png',
      1,
    );
  });

  // Never include dob in filename (PRD privacy constraint)
  const filename = `life-in-weeks-${settings.devicePreset}-${settings.theme}.png`;
  return { blob, filename, width: preset.width, height: preset.height };
}
