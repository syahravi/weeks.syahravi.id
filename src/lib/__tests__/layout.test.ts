import { describe, expect, it } from 'vitest';
import { computeWallpaperLayout, getSafeRect } from '../layout';
import {
  DEVICE_PRESET_LIST,
  type CaptionMode,
  type DesktopAlign,
  type GridGrouping,
} from '../presets';

describe('computeWallpaperLayout — safe zone bounds verification', () => {
  const targetYearsCases = [40, 80, 120];
  const groupings: GridGrouping[] = ['continuous', 'half-decade', 'decade'];
  const captionModes: CaptionMode[] = ['none', 'stats', 'quote'];

  const maxMilestones = Array.from({ length: 8 }, (_, idx) => ({
    label: `Fase Penting ${idx + 1}`,
    colorRole: 'accent' as const,
  }));

  for (const preset of DEVICE_PRESET_LIST) {
    const alignments: DesktopAlign[] =
      preset.category === 'desktop' ? ['center', 'right'] : ['center'];

    for (const desktopAlign of alignments) {
      for (const targetYears of targetYearsCases) {
        for (const gridGrouping of groupings) {
          for (const captionMode of captionModes) {
            it(`keeps all elements inside safeRect for ${preset.id} (${desktopAlign}, ${targetYears}y, ${gridGrouping}, ${captionMode})`, () => {
              const layout = computeWallpaperLayout({
                devicePreset: preset.id,
                targetYears,
                gridGrouping,
                showAgeLabels: true,
                desktopAlign,
                captionMode,
                titleLabel: 'MY LIFE IN WEEKS',
                customQuote:
                  'Satu kotak lagi sudah selesai. Gunakan minggu berikutnya dengan sadar.',
                legendItems: maxMilestones,
                showMilestoneLegend: true,
              });

              const { safeRect, gridRect, rows, cols, cellSize, rowYPositions } = layout;

              expect(layout.canvasWidth).toBe(preset.width);
              expect(layout.canvasHeight).toBe(preset.height);
              expect(cellSize).toBeGreaterThan(0);
              expect(rowYPositions).toHaveLength(rows);

              // Grid strictly inside safe zone
              expect(gridRect.x).toBeGreaterThanOrEqual(safeRect.x - 0.01);
              expect(gridRect.y).toBeGreaterThanOrEqual(safeRect.y - 0.01);
              expect(gridRect.x + gridRect.width).toBeLessThanOrEqual(
                safeRect.x + safeRect.width + 0.01,
              );
              expect(gridRect.y + gridRect.height).toBeLessThanOrEqual(
                safeRect.y + safeRect.height + 0.01,
              );

              // Last cell bottom must not overflow gridRect or safeRect
              const lastRowBottom = rowYPositions[rows - 1]! + cellSize;
              expect(lastRowBottom).toBeLessThanOrEqual(safeRect.y + safeRect.height + 0.01);

              // Last column right edge must stay within safeRect
              const lastColRight = gridRect.x + (cols - 1) * layout.colPitch + cellSize;
              expect(lastColRight).toBeLessThanOrEqual(safeRect.x + safeRect.width + 0.01);

              // Age labels inside safe zone left margin
              for (const label of layout.ageLabels) {
                expect(label.x).toBeGreaterThanOrEqual(safeRect.x);
                expect(label.x).toBeLessThan(gridRect.x);
                expect(label.y - label.fontSize / 2).toBeGreaterThanOrEqual(safeRect.y - 0.5);
                expect(label.y + label.fontSize / 2).toBeLessThanOrEqual(
                  safeRect.y + safeRect.height + 0.5,
                );
              }

              // Title inside safe zone
              if (layout.titleSpec) {
                expect(layout.titleSpec.y - layout.titleSpec.height / 2).toBeGreaterThanOrEqual(
                  safeRect.y - 0.01,
                );
                expect(layout.titleSpec.y + layout.titleSpec.height / 2).toBeLessThanOrEqual(
                  gridRect.y + 0.01,
                );
              }

              // Captions & legend inside safe zone bottom
              if (layout.statsSpec) {
                expect(
                  layout.statsSpec.y + layout.statsSpec.height / 2,
                ).toBeLessThanOrEqual(safeRect.y + safeRect.height + 0.01);
              }

              if (layout.quoteSpec) {
                expect(
                  layout.quoteSpec.y + layout.quoteSpec.height,
                ).toBeLessThanOrEqual(safeRect.y + safeRect.height + 0.01);
              }

              if (layout.legendBox) {
                expect(layout.legendBox.x).toBeGreaterThanOrEqual(safeRect.x - 0.01);
                expect(layout.legendBox.x + layout.legendBox.width).toBeLessThanOrEqual(
                  safeRect.x + safeRect.width + 0.01,
                );
                expect(layout.legendBox.y + layout.legendBox.height).toBeLessThanOrEqual(
                  safeRect.y + safeRect.height + 0.01,
                );
              }
            });
          }
        }
      }
    }
  }

  it('leaves left 36% completely blank on desktop when desktopAlign is right', () => {
    const safeRight = getSafeRect('desktop-4k', 'right');
    expect(safeRight.x).toBeGreaterThanOrEqual(Math.round(3840 * 0.36));
  });

  it('hides title, stats, quote, and legend when captionMode is none', () => {
    const layout = computeWallpaperLayout({
      devicePreset: 'phone-modern',
      targetYears: 80,
      gridGrouping: 'decade',
      showAgeLabels: true,
      desktopAlign: 'center',
      captionMode: 'none',
      titleLabel: 'HIDDEN TITLE',
      customQuote: 'Hidden quote',
      legendItems: maxMilestones,
      showMilestoneLegend: true,
    });

    expect(layout.titleSpec).toBeNull();
    expect(layout.statsSpec).toBeNull();
    expect(layout.quoteSpec).toBeNull();
    expect(layout.legendItems).toHaveLength(0);
    expect(layout.legendBox).toBeNull();
  });
});
