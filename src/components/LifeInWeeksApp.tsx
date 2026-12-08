import React, { useEffect, useMemo, useState } from 'react';
import {
  clearSettings,
  createDefaultSettings,
  loadSettings,
  saveSettings,
  type LifeInWeeksSettings,
} from '../lib/storage';
import {
  calculateLifeWeeks,
  getTodayDateString,
  validateDob,
} from '../lib/weeks';
import { ControlsPanel } from './ControlsPanel';
import { DevicePreview } from './DevicePreview';

const INITIAL_SSR_TODAY = '2026-12-08';

export function LifeInWeeksApp() {
  const [settings, setSettings] = useState<LifeInWeeksSettings>(() => createDefaultSettings());
  const [dobInput, setDobInput] = useState<string>(() => createDefaultSettings().dob);
  const [dobError, setDobError] = useState<string | null>(null);
  const [todayStr, setTodayStr] = useState<string>(INITIAL_SSR_TODAY);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate client localStorage and today's calendar date strictly after mount
  useEffect(() => {
    const clientToday = getTodayDateString();
    const stored = loadSettings();
    setTodayStr(clientToday);
    setSettings(stored);
    setDobInput(stored.dob);

    const check = validateDob(stored.dob, clientToday);
    setDobError(check.valid ? null : check.error);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveSettings(settings);
  }, [settings, hydrated]);

  function handleDobInputChange(raw: string) {
    setDobInput(raw);
    const check = validateDob(raw, todayStr);
    if (check.valid) {
      setDobError(null);
      setSettings((prev) => ({
        ...prev,
        dob: raw,
        hasCustomizedDob: true,
      }));
    } else {
      // Keep last valid settings.dob in preview while informing user gently
      setDobError(check.error);
    }
  }

  function handleUpdateSettings<K extends keyof LifeInWeeksSettings>(
    key: K,
    value: LifeInWeeksSettings[K],
  ) {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  function handleResetSettings() {
    clearSettings();
    const defaults = createDefaultSettings();
    setSettings(defaults);
    setDobInput(defaults.dob);
    setDobError(null);
  }

  const life = useMemo(
    () => calculateLifeWeeks(settings.dob, todayStr, settings.targetYears),
    [settings.dob, todayStr, settings.targetYears],
  );

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(360px,460px)_1fr] lg:gap-8">
      <ControlsPanel
        settings={settings}
        dobInput={dobInput}
        dobError={dobError}
        todayStr={todayStr}
        life={life}
        onDobInputChange={handleDobInputChange}
        onUpdateSettings={handleUpdateSettings}
        onResetSettings={handleResetSettings}
      />

      <div className="lg:sticky lg:top-6">
        <DevicePreview settings={settings} todayStr={todayStr} life={life} />
      </div>
    </div>
  );
}
