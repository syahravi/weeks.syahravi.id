import React, { useEffect, useRef, useState } from 'react';
import { Download, Eye, Share2 } from 'lucide-react';
import { DEVICE_PRESETS, WALLPAPER_THEMES } from '../lib/presets';
import { exportWallpaperPng, renderPreviewCanvas } from '../lib/renderer';
import type { LifeInWeeksSettings } from '../lib/storage';
import { formatIdNumber, type LifeWeeksResult } from '../lib/weeks';

interface DevicePreviewProps {
  settings: LifeInWeeksSettings;
  todayStr: string;
  life: LifeWeeksResult;
}

export function DevicePreview({ settings, todayStr, life }: DevicePreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showOverlay, setShowOverlay] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [canShareFiles, setCanShareFiles] = useState(false);

  const preset = DEVICE_PRESETS[settings.devicePreset];
  const theme = WALLPAPER_THEMES[settings.theme];
  const isPhone = preset.category === 'phone';

  useEffect(() => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      setCanShareFiles(typeof navigator.canShare === 'function');
    }
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let cancelled = false;

    const draw = () => {
      if (cancelled) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      renderPreviewCanvas(canvas, settings, todayStr, rect.width, rect.height);
    };

    const observer = new ResizeObserver(() => draw());
    observer.observe(container);
    draw();

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) draw();
      });
    }

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [settings, todayStr]);

  async function handleDownload(preferShare: boolean = false) {
    setIsExporting(true);
    setExportStatus(null);
    try {
      const { blob, filename, width, height } = await exportWallpaperPng(settings, todayStr);

      if (preferShare && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        const file = new File([blob], filename, { type: 'image/png' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: 'My Life in Weeks',
          });
          setExportStatus(`Wallpaper ${width}x${height} px siap disimpan.`);
          return;
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();

      // Provide a gentle hint for iOS Safari / browsers that open blobs instead of downloading
      const isIos =
        typeof navigator !== 'undefined' && /iP(ad|hone|od)/.test(navigator.userAgent);
      if (isIos) {
        window.open(url, '_blank', 'noopener');
        setExportStatus(
          `Gambar ${width}x${height} px dibuka. Tekan lama gambar lalu pilih "Simpan ke Foto".`,
        );
      } else {
        setExportStatus(`Berhasil mengunduh ${filename} (${width}x${height} px).`);
      }

      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setExportStatus(null);
      } else {
        setExportStatus('Gagal mengekspor PNG. Coba ulangi beberapa saat lagi.');
      }
    } finally {
      setIsExporting(false);
    }
  }

  const overlayColor = theme.isLight ? 'rgba(25, 18, 15, 0.82)' : 'rgba(250, 250, 250, 0.9)';
  const overlayMuted = theme.isLight ? 'rgba(25, 18, 15, 0.14)' : 'rgba(255, 255, 255, 0.16)';

  return (
    <section aria-label="Pratinjau wallpaper dan unduhan" className="space-y-4">
      {/* Top Preview Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)]">
          Pratinjau · {preset.width} x {preset.height} px
        </span>
        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--color-ink-2)]">
          <input
            type="checkbox"
            checked={showOverlay}
            onChange={(e) => setShowOverlay(e.target.checked)}
            className="h-4 w-4 accent-[var(--color-accent)]"
          />
          <Eye className="h-3.5 w-3.5 text-[var(--color-muted)]" aria-hidden="true" />
          <span>Tampilkan simulasi jam &amp; widget</span>
        </label>
      </div>

      {/* Realistic Device Frame */}
      <div className="flex justify-center rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 sm:p-6">
        <div
          className={`relative overflow-hidden shadow-lg ${
            isPhone
              ? 'w-full max-w-[300px] rounded-[28px] border-[6px] border-[#1c1917] bg-[#1c1917]'
              : 'w-full rounded-[12px] border-[6px] border-[#1c1917] bg-[#1c1917]'
          }`}
        >
          <div
            ref={containerRef}
            className="relative w-full overflow-hidden"
            style={{
              aspectRatio: `${preset.width} / ${preset.height}`,
              borderRadius: isPhone ? '22px' : '6px',
            }}
          >
            <canvas
              ref={canvasRef}
              aria-label={`Pratinjau wallpaper ${preset.label} tema ${theme.name}`}
              className="block h-full w-full"
            />

            {/* Preview-only simulation overlay (never included in exported PNG) */}
            {showOverlay && isPhone && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex flex-col justify-between"
              >
                <div
                  className="flex flex-col items-center justify-center px-4 text-center"
                  style={{ height: `${preset.safeZone.top * 100}%`, color: overlayColor }}
                >
                  <div className="mb-1 text-[9px] font-medium tracking-wide opacity-80">
                    Selasa, 8 Desember
                  </div>
                  <div className="text-[36px] leading-none font-bold tracking-tight tabular-nums">
                    07:41
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <span
                      className="h-4 w-12 rounded-md"
                      style={{ backgroundColor: overlayMuted }}
                    />
                    <span
                      className="h-4 w-4 rounded-full"
                      style={{ backgroundColor: overlayMuted }}
                    />
                    <span
                      className="h-4 w-10 rounded-md"
                      style={{ backgroundColor: overlayMuted }}
                    />
                  </div>
                </div>

                <div
                  className="flex items-end justify-between px-5 pb-2.5"
                  style={{ height: `${preset.safeZone.bottom * 100}%` }}
                >
                  <span
                    className="h-5 w-5 rounded-full"
                    style={{ backgroundColor: overlayMuted }}
                  />
                  <span
                    className="h-1 w-16 rounded-full"
                    style={{ backgroundColor: overlayColor, opacity: 0.55 }}
                  />
                  <span
                    className="h-5 w-5 rounded-full"
                    style={{ backgroundColor: overlayMuted }}
                  />
                </div>
              </div>
            )}

            {showOverlay && !isPhone && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex flex-col justify-between"
              >
                {settings.desktopAlign === 'right' && (
                  <div className="grid w-[28%] grid-cols-2 gap-2 p-4">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div key={idx} className="flex flex-col items-center gap-1">
                        <span
                          className="h-5 w-5 rounded-[4px]"
                          style={{ backgroundColor: overlayMuted }}
                        />
                        <span
                          className="h-1 w-6 rounded-full"
                          style={{ backgroundColor: overlayMuted }}
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div
                  className="mt-auto flex items-center justify-center px-4 pb-1.5"
                  style={{ height: `${preset.safeZone.bottom * 100}%` }}
                >
                  <div
                    className="flex h-4 w-28 items-center justify-center gap-1.5 rounded-full px-2"
                    style={{ backgroundColor: overlayMuted }}
                  >
                    <span
                      className="h-2 w-2 rounded-sm"
                      style={{ backgroundColor: overlayColor, opacity: 0.7 }}
                    />
                    <span
                      className="h-2 w-2 rounded-sm"
                      style={{ backgroundColor: overlayColor, opacity: 0.7 }}
                    />
                    <span
                      className="h-2 w-2 rounded-sm"
                      style={{ backgroundColor: overlayColor, opacity: 0.7 }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Numeric Summary Card */}
      <div className="rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-4">
        <p className="text-sm font-medium text-[var(--color-ink)]">
          Kamu berada di minggu ke-
          <span className="font-mono font-bold text-[var(--color-accent-text)]">
            {formatIdNumber(life.currentWeekNumber)}
          </span>{' '}
          dari <span className="font-mono font-semibold">{formatIdNumber(life.totalWeeks)}</span> (
          <span className="font-mono font-semibold">{life.percentPassed}</span> berlalu).
        </p>
        <p className="mt-1 font-mono text-xs text-[var(--color-muted)]">
          {life.completedYears} tahun penuh · {formatIdNumber(life.passedWeeks)} minggu selesai ·{' '}
          {formatIdNumber(life.remainingWeeks)} minggu tersisa
        </p>
      </div>

      {/* Primary Download CTA */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          disabled={isExporting}
          onClick={() => handleDownload(false)}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-ink)] bg-[var(--color-ink)] px-5 text-sm font-semibold text-[var(--color-paper)] transition hover:opacity-92 disabled:cursor-wait disabled:opacity-60"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>
            {isExporting
              ? 'Menyiapkan gambar...'
              : `Unduh Wallpaper PNG (${preset.width} x ${preset.height})`}
          </span>
        </button>

        {canShareFiles && (
          <button
            type="button"
            disabled={isExporting}
            onClick={() => handleDownload(true)}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-ink)] bg-[var(--color-paper)] px-4 text-sm font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-paper-2)] disabled:opacity-60"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>Bagikan / Simpan</span>
          </button>
        )}
      </div>

      {exportStatus && (
        <p role="status" className="text-xs font-medium text-[var(--color-muted)]">
          {exportStatus}
        </p>
      )}
    </section>
  );
}
