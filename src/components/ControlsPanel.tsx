import React, { useState } from 'react';
import { Monitor, RotateCcw, Smartphone } from 'lucide-react';
import {
  DEVICE_PRESETS,
  DEVICE_PRESET_LIST,
  MAX_QUOTE_LENGTH,
  MAX_TITLE_LENGTH,
  PRESET_QUOTES,
  TARGET_YEAR_PRESETS,
  WALLPAPER_THEME_LIST,
  type CaptionMode,
  type CellShape,
  type DesktopAlign,
  type GridGrouping,
} from '../lib/presets';
import type { LifeInWeeksSettings } from '../lib/storage';
import {
  MAX_TARGET_YEARS,
  MIN_DOB_STR,
  MIN_TARGET_YEARS,
  clampTargetYears,
  type LifeWeeksResult,
} from '../lib/weeks';
import { MilestoneList } from './MilestoneList';

type TabId = 'time' | 'style' | 'text';

interface ControlsPanelProps {
  settings: LifeInWeeksSettings;
  dobInput: string;
  dobError: string | null;
  todayStr: string;
  life: LifeWeeksResult;
  onDobInputChange: (value: string) => void;
  onUpdateSettings: <K extends keyof LifeInWeeksSettings>(
    key: K,
    value: LifeInWeeksSettings[K],
  ) => void;
  onResetSettings: () => void;
}

const TABS: { id: TabId; label: string }[] = [
  { id: 'time', label: 'Waktu & Hidup' },
  { id: 'style', label: 'Perangkat & Gaya' },
  { id: 'text', label: 'Teks Wallpaper' },
];

const CELL_SHAPES: { id: CellShape; label: string }[] = [
  { id: 'rounded', label: 'Membulat' },
  { id: 'square', label: 'Kotak' },
  { id: 'circle', label: 'Titik' },
  { id: 'line', label: 'Garis' },
];

const GRID_GROUPINGS: { id: GridGrouping; label: string; desc: string }[] = [
  { id: 'decade', label: 'Per 10 tahun', desc: 'Jeda & ritme per dekade' },
  { id: 'half-decade', label: 'Per 5 tahun', desc: 'Jeda ringan tiap 5 baris' },
  { id: 'continuous', label: 'Rapat', desc: 'Seragam tanpa jeda blok' },
];

const CAPTION_MODES: { id: CaptionMode; label: string; desc: string }[] = [
  { id: 'none', label: 'Polos', desc: 'Murni grid tanpa teks maupun legenda' },
  { id: 'stats', label: 'Statistik', desc: 'Grid + ringkasan minggu & persentase' },
  { id: 'quote', label: 'Statistik + Kalimat', desc: 'Ringkasan angka dengan kalimat reflektif' },
];

function ShapeGlyph({ shape }: { shape: CellShape }) {
  if (shape === 'square') {
    return <span className="inline-block h-3.5 w-3.5 bg-current" aria-hidden="true" />;
  }
  if (shape === 'rounded') {
    return <span className="inline-block h-3.5 w-3.5 rounded-[3px] bg-current" aria-hidden="true" />;
  }
  if (shape === 'circle') {
    return <span className="inline-block h-3.5 w-3.5 rounded-full bg-current" aria-hidden="true" />;
  }
  return <span className="inline-block h-4 w-1.5 rounded-full bg-current" aria-hidden="true" />;
}

export function ControlsPanel({
  settings,
  dobInput,
  dobError,
  todayStr,
  life,
  onDobInputChange,
  onUpdateSettings,
  onResetSettings,
}: ControlsPanelProps) {
  const [activeTab, setActiveTab] = useState<TabId>('time');
  const [confirmingReset, setConfirmingReset] = useState(false);

  const activePreset = DEVICE_PRESETS[settings.devicePreset];
  const isDesktopPreset = activePreset.category === 'desktop';

  function handleTabKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = TABS[(idx + 1) % TABS.length]!;
      setActiveTab(next.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = TABS[(idx - 1 + TABS.length) % TABS.length]!;
      setActiveTab(prev.id);
    }
  }

  return (
    <section
      aria-label="Pengaturan wallpaper"
      className="flex flex-col rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper)]"
    >
      {/* Tab Header */}
      <div
        role="tablist"
        aria-label="Kategori pengaturan"
        className="grid grid-cols-3 border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] p-1.5"
      >
        {TABS.map((tab, idx) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`min-h-[44px] rounded-[var(--radius-sm)] px-2 text-xs font-semibold transition sm:text-sm ${
                selected
                  ? 'border border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] shadow-xs'
                  : 'border border-transparent text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="space-y-5 p-4 sm:p-5">
        {activeTab === 'time' && (
          <div id="panel-time" role="tabpanel" aria-labelledby="tab-time" className="space-y-5">
            {!settings.hasCustomizedDob && (
              <div className="rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 py-2 text-xs text-[var(--color-ink-2)]">
                Ini contoh tampilan — masukkan tanggal lahirmu untuk melihat hitungan minggu pribadimu.
              </div>
            )}

            <div>
              <label
                htmlFor="dob-input"
                className="mb-1.5 block text-sm font-semibold text-[var(--color-ink)]"
              >
                Tanggal lahir
              </label>
              <input
                id="dob-input"
                type="date"
                value={dobInput}
                min={MIN_DOB_STR}
                max={todayStr}
                onChange={(e) => onDobInputChange(e.target.value)}
                aria-invalid={Boolean(dobError)}
                className="min-h-[44px] w-full rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-base text-[var(--color-ink)]"
              />
              {dobError && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[var(--color-error)]">
                  {dobError}
                </p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="target-years-input"
                  className="text-sm font-semibold text-[var(--color-ink)]"
                >
                  Target rentang usia
                </label>
                <span className="font-mono text-xs text-[var(--color-muted)]">
                  {settings.targetYears} tahun ({settings.targetYears * 52} minggu)
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {TARGET_YEAR_PRESETS.map((years) => {
                  const active = settings.targetYears === years;
                  return (
                    <button
                      key={years}
                      type="button"
                      onClick={() => onUpdateSettings('targetYears', years)}
                      className={`min-h-[44px] rounded-[var(--radius-sm)] border text-sm font-semibold transition ${
                        active
                          ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
                      }`}
                    >
                      {years}
                    </button>
                  );
                })}
                <input
                  id="target-years-input"
                  type="number"
                  min={MIN_TARGET_YEARS}
                  max={MAX_TARGET_YEARS}
                  value={settings.targetYears}
                  aria-label="Target usia kustom"
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    if (!Number.isNaN(parsed)) {
                      onUpdateSettings('targetYears', clampTargetYears(parsed));
                    }
                  }}
                  className="min-h-[44px] w-full rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 text-center font-mono text-sm text-[var(--color-ink)]"
                />
              </div>
              <p className="mt-1.5 text-xs text-[var(--color-muted)]">
                Rentang kustom tersedia dari {MIN_TARGET_YEARS} hingga {MAX_TARGET_YEARS} tahun.
              </p>

              {life.exceededTarget && (
                <p
                  role="status"
                  className="mt-2 rounded-[var(--radius-sm)] border border-[var(--color-accent)] bg-[var(--color-paper-2)] px-3 py-2 text-xs font-medium text-[var(--color-accent-text)]"
                >
                  Kamu sudah melampaui target {settings.targetYears} tahun — tingkatkan target usia agar grid tetap terbuka.
                </p>
              )}
            </div>

            <MilestoneList
              dob={settings.dob}
              targetYears={settings.targetYears}
              themeId={settings.theme}
              milestones={settings.milestones}
              showMilestoneLegend={settings.showMilestoneLegend}
              onChangeMilestones={(next) => onUpdateSettings('milestones', next)}
              onToggleLegend={(show) => onUpdateSettings('showMilestoneLegend', show)}
            />
          </div>
        )}

        {activeTab === 'style' && (
          <div id="panel-style" role="tabpanel" aria-labelledby="tab-style" className="space-y-5">
            {/* Device Preset */}
            <div>
              <h3 className="mb-2 font-sans text-sm font-semibold text-[var(--color-ink)]">
                Target layar perangkat
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DEVICE_PRESET_LIST.map((preset) => {
                  const active = settings.devicePreset === preset.id;
                  const Icon = preset.category === 'phone' ? Smartphone : Monitor;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onUpdateSettings('devicePreset', preset.id)}
                      className={`flex min-h-[44px] items-center justify-between gap-2 rounded-[var(--radius-sm)] border px-3 py-2 text-left transition ${
                        active
                          ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-xs font-semibold">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{preset.shortLabel}</span>
                      </span>
                      <span
                        className={`font-mono text-[11px] ${
                          active ? 'text-[var(--color-paper-2)]' : 'text-[var(--color-muted)]'
                        }`}
                      >
                        {preset.width}x{preset.height}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wallpaper Theme Swatches */}
            <div>
              <h3 className="mb-2 font-sans text-sm font-semibold text-[var(--color-ink)]">
                Tema warna wallpaper
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {WALLPAPER_THEME_LIST.map((theme) => {
                  const active = settings.theme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onUpdateSettings('theme', theme.id)}
                      className={`flex min-h-[44px] items-center justify-between gap-3 rounded-[var(--radius-sm)] border px-3 py-2 text-left transition ${
                        active
                          ? 'border-[var(--color-ink)] bg-[var(--color-paper-2)] ring-1 ring-[var(--color-ink)]'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper)] hover:bg-[var(--color-paper-2)]'
                      }`}
                    >
                      <span className="text-xs font-semibold text-[var(--color-ink)]">
                        {theme.name}
                      </span>
                      <span
                        className="flex items-center gap-1 rounded-full border border-black/15 px-1.5 py-1"
                        style={{ backgroundColor: theme.bg }}
                        aria-hidden="true"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: theme.past }}
                        />
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: theme.current }}
                        />
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: theme.future }}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cell Shape */}
            <div>
              <h3 className="mb-2 font-sans text-sm font-semibold text-[var(--color-ink)]">
                Bentuk sel minggu
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {CELL_SHAPES.map((shape) => {
                  const active = settings.cellShape === shape.id;
                  return (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => onUpdateSettings('cellShape', shape.id)}
                      className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] border px-2 py-2 text-xs font-semibold transition ${
                        active
                          ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
                      }`}
                    >
                      <ShapeGlyph shape={shape.id} />
                      <span>{shape.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grid Grouping */}
            <div className="space-y-2.5">
              <h3 className="font-sans text-sm font-semibold text-[var(--color-ink)]">
                Struktur grid
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {GRID_GROUPINGS.map((group) => {
                  const active = settings.gridGrouping === group.id;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => onUpdateSettings('gridGrouping', group.id)}
                      className={`min-h-[44px] rounded-[var(--radius-sm)] border px-2 py-2 text-xs font-semibold transition ${
                        active
                          ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
                      }`}
                      title={group.desc}
                    >
                      {group.label}
                    </button>
                  );
                })}
              </div>

              {settings.gridGrouping === 'decade' && (
                <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 text-sm text-[var(--color-ink)]">
                  <span>Tampilkan label usia dekade (0, 10, 20...)</span>
                  <input
                    type="checkbox"
                    checked={settings.showAgeLabels}
                    onChange={(e) => onUpdateSettings('showAgeLabels', e.target.checked)}
                    className="h-4 w-4 accent-[var(--color-accent)]"
                  />
                </label>
              )}

              <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 text-sm text-[var(--color-ink)]">
                <span>Sorot sel minggu berjalan</span>
                <input
                  type="checkbox"
                  checked={settings.highlightCurrent}
                  onChange={(e) => onUpdateSettings('highlightCurrent', e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-accent)]"
                />
              </label>
            </div>

            {/* Desktop Alignment */}
            {isDesktopPreset && (
              <div>
                <h3 className="mb-2 font-sans text-sm font-semibold text-[var(--color-ink)]">
                  Tata letak desktop
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'center', label: 'Grid terpusat' },
                      { id: 'right', label: 'Kosongkan kiri untuk ikon' },
                    ] as { id: DesktopAlign; label: string }[]
                  ).map((opt) => {
                    const active = settings.desktopAlign === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings('desktopAlign', opt.id)}
                        className={`min-h-[44px] rounded-[var(--radius-sm)] border px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]'
                            : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'text' && (
          <div id="panel-text" role="tabpanel" aria-labelledby="tab-text" className="space-y-5">
            <div>
              <h3 className="mb-2 font-sans text-sm font-semibold text-[var(--color-ink)]">
                Kepadatan teks di wallpaper
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {CAPTION_MODES.map((mode) => {
                  const active = settings.captionMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => onUpdateSettings('captionMode', mode.id)}
                      className={`flex min-h-[44px] flex-col items-start justify-center rounded-[var(--radius-sm)] border px-3 py-2 text-left transition ${
                        active
                          ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]'
                          : 'border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]'
                      }`}
                    >
                      <span className="text-sm font-semibold">{mode.label}</span>
                      <span
                        className={`text-xs ${
                          active ? 'text-[var(--color-paper-2)]' : 'text-[var(--color-muted)]'
                        }`}
                      >
                        {mode.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {settings.captionMode !== 'none' && (
              <div>
                <label
                  htmlFor="title-label-input"
                  className="mb-1.5 flex items-center justify-between text-sm font-semibold text-[var(--color-ink)]"
                >
                  <span>Label judul (opsional)</span>
                  <span className="font-mono text-xs font-normal text-[var(--color-muted)]">
                    {settings.titleLabel.length}/{MAX_TITLE_LENGTH}
                  </span>
                </label>
                <input
                  id="title-label-input"
                  type="text"
                  maxLength={MAX_TITLE_LENGTH}
                  value={settings.titleLabel}
                  placeholder="Mis. MY LIFE IN WEEKS"
                  onChange={(e) =>
                    onUpdateSettings('titleLabel', e.target.value.slice(0, MAX_TITLE_LENGTH))
                  }
                  className="min-h-[44px] w-full rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-neutral)]"
                />
              </div>
            )}

            {settings.captionMode === 'quote' && (
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="quote-input"
                    className="mb-1.5 flex items-center justify-between text-sm font-semibold text-[var(--color-ink)]"
                  >
                    <span>Kalimat reflektif</span>
                    <span className="font-mono text-xs font-normal text-[var(--color-muted)]">
                      {settings.customQuote.length}/{MAX_QUOTE_LENGTH}
                    </span>
                  </label>
                  <textarea
                    id="quote-input"
                    rows={2}
                    maxLength={MAX_QUOTE_LENGTH}
                    value={settings.customQuote}
                    placeholder="Tulis pengingat singkat untuk dirimu..."
                    onChange={(e) =>
                      onUpdateSettings('customQuote', e.target.value.slice(0, MAX_QUOTE_LENGTH))
                    }
                    className="w-full rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-neutral)]"
                  />
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-medium text-[var(--color-muted)]">
                    Pilihan cepat:
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {PRESET_QUOTES.map((quote) => (
                      <button
                        key={quote}
                        type="button"
                        onClick={() => onUpdateSettings('customQuote', quote)}
                        className="min-h-[40px] rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 py-1.5 text-left text-xs text-[var(--color-ink-2)] transition hover:border-[var(--color-ink)]"
                      >
                        {quote}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Inline Reset Confirmation */}
        <div className="border-t border-[var(--color-rule)] pt-4">
          {!confirmingReset ? (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[var(--color-muted)] underline decoration-[var(--color-rule)] underline-offset-4 transition hover:text-[var(--color-ink)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset setelan ke awal</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 py-2">
              <span className="text-xs text-[var(--color-ink-2)]">
                Kembalikan semua setelan ke default?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetSettings();
                    setConfirmingReset(false);
                  }}
                  className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--color-ink)] px-3 text-xs font-semibold text-[var(--color-paper)]"
                >
                  Ya, reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="min-h-[36px] rounded-[var(--radius-sm)] border border-[var(--color-rule)] px-3 text-xs font-semibold text-[var(--color-ink)]"
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
