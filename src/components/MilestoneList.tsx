import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  MAX_MILESTONES,
  MAX_MILESTONE_LABEL_LENGTH,
  MILESTONE_COLOR_ROLES,
  WALLPAPER_THEMES,
  type MilestoneColorRole,
  type ThemeId,
} from '../lib/presets';
import type { MilestoneItem } from '../lib/storage';
import { compareCalendarDates, dateToWeekIndex, parseCalendarDate } from '../lib/weeks';

interface MilestoneListProps {
  dob: string;
  targetYears: number;
  themeId: ThemeId;
  milestones: MilestoneItem[];
  showMilestoneLegend: boolean;
  onChangeMilestones: (next: MilestoneItem[]) => void;
  onToggleLegend: (show: boolean) => void;
}

export function MilestoneList({
  dob,
  targetYears,
  themeId,
  milestones,
  showMilestoneLegend,
  onChangeMilestones,
  onToggleLegend,
}: MilestoneListProps) {
  const [date, setDate] = useState('');
  const [label, setLabel] = useState('');
  const [colorRole, setColorRole] = useState<MilestoneColorRole>('accent');
  const [error, setError] = useState<string | null>(null);

  const theme = WALLPAPER_THEMES[themeId];
  const atLimit = milestones.length >= MAX_MILESTONES;

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (atLimit) return;

    const cleanLabel = label.trim().slice(0, MAX_MILESTONE_LABEL_LENGTH);
    if (!cleanLabel) {
      setError('Tuliskan label singkat untuk momen ini.');
      return;
    }

    const parsedDate = parseCalendarDate(date);
    const parsedDob = parseCalendarDate(dob);
    if (!parsedDate || !parsedDob) {
      setError('Pilih tanggal momen yang valid.');
      return;
    }

    if (compareCalendarDates(parsedDate, parsedDob) < 0) {
      setError('Tanggal momen harus sesudah atau tepat di tanggal lahir.');
      return;
    }

    const weekIdx = dateToWeekIndex(dob, date, targetYears);
    if (weekIdx === null) {
      setError(`Tanggal melebihi rentang target usia ${targetYears} tahun.`);
      return;
    }

    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const nextItem: MilestoneItem = {
      id,
      date,
      label: cleanLabel,
      colorRole,
    };

    // Prepend newest item at the top so newest wins when milestones share a week cell
    onChangeMilestones([nextItem, ...milestones]);
    setDate('');
    setLabel('');
    setError(null);
  }

  function handleRemove(id: string) {
    onChangeMilestones(milestones.filter((item) => item.id !== id));
  }

  return (
    <div className="space-y-4 border-t border-[var(--color-rule)] pt-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-sans text-sm font-semibold text-[var(--color-ink)]">
            Milestone Hidup (opsional)
          </h3>
          <p className="text-xs text-[var(--color-muted)]">
            Tandai hingga {MAX_MILESTONES} momen penting di grid ({milestones.length}/{MAX_MILESTONES}).
          </p>
        </div>
        {milestones.length > 0 && (
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-medium text-[var(--color-ink-2)]">
            <input
              type="checkbox"
              checked={showMilestoneLegend}
              onChange={(e) => onToggleLegend(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-accent)]"
            />
            <span>Tampilkan legenda</span>
          </label>
        )}
      </div>

      <form onSubmit={handleAdd} className="space-y-2.5 rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[148px_1fr]">
          <div>
            <label htmlFor="milestone-date" className="mb-1 block text-xs font-medium text-[var(--color-muted)]">
              Tanggal
            </label>
            <input
              id="milestone-date"
              type="date"
              value={date}
              min={dob}
              disabled={atLimit}
              onChange={(e) => {
                setDate(e.target.value);
                setError(null);
              }}
              className="min-h-[44px] w-full rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2.5 text-sm text-[var(--color-ink)] disabled:opacity-50"
            />
          </div>
          <div>
            <label htmlFor="milestone-label" className="mb-1 block text-xs font-medium text-[var(--color-muted)]">
              Label ({label.length}/{MAX_MILESTONE_LABEL_LENGTH})
            </label>
            <input
              id="milestone-label"
              type="text"
              value={label}
              maxLength={MAX_MILESTONE_LABEL_LENGTH}
              disabled={atLimit}
              placeholder="Mis. Lulus kuliah, Mulai kerja"
              onChange={(e) => {
                setLabel(e.target.value.slice(0, MAX_MILESTONE_LABEL_LENGTH));
                setError(null);
              }}
              className="min-h-[44px] w-full rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-neutral)] disabled:opacity-50"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Warna milestone">
            <span className="text-xs font-medium text-[var(--color-muted)]">Warna:</span>
            {MILESTONE_COLOR_ROLES.map((opt) => {
              const active = colorRole === opt.role;
              const dotColor = theme.milestoneColors[opt.role];
              return (
                <button
                  key={opt.role}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={opt.label}
                  disabled={atLimit}
                  onClick={() => setColorRole(opt.role)}
                  className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border px-2 text-xs font-medium transition ${
                    active
                      ? 'border-[var(--color-ink)] bg-[var(--color-paper)] text-[var(--color-ink)]'
                      : 'border-transparent bg-transparent text-[var(--color-muted)] hover:border-[var(--color-rule)]'
                  }`}
                >
                  <span
                    className="mr-1.5 inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: dotColor }}
                  />
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={atLimit}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-ink)] bg-[var(--color-ink)] px-3.5 text-xs font-semibold text-[var(--color-paper)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{atLimit ? 'Maksimal 8' : 'Tambah'}</span>
          </button>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-[var(--color-error)]">
            {error}
          </p>
        )}
      </form>

      {milestones.length > 0 && (
        <ul className="space-y-1.5" aria-label="Daftar milestone">
          {milestones.map((item) => {
            const dotColor = theme.milestoneColors[item.colorRole];
            const outOfRange = dateToWeekIndex(dob, item.date, targetYears) === null;
            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 py-1.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: dotColor }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-sm font-medium text-[var(--color-ink)]">
                      {item.label}
                    </span>
                  </div>
                  <p className="pl-4 font-mono text-[11px] text-[var(--color-muted)]">
                    {item.date}
                    {outOfRange ? ' (di luar rentang target usia)' : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Hapus milestone ${item.label}`}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-muted)] transition hover:bg-[var(--color-paper-2)] hover:text-[var(--color-error)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
