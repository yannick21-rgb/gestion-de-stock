import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getSettings, updateSettings as persistSettings } from '../services/settings';
import { formatCurrency as fmtCurrency, formatDate as fmtDate, textScales } from '../utils/helpers';
import { defaultSettings } from '../services/settings';

const SettingsContext = createContext({
  settings: { ...defaultSettings },
  ready: false,
  refresh: async () => {},
  update: async () => {},
  formatCurrency: (n) => String(n),
  formatDate: (d) => String(d),
  textScale: 1,
});

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState({ ...defaultSettings });
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    const s = await getSettings();
    setSettings(s);
    setReady(true);
    return s;
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const update = useCallback(async (patch) => {
    const next = await persistSettings(patch);
    setSettings(next);
    return next;
  }, []);

  const value = useMemo(() => ({
    settings,
    ready,
    refresh,
    update,
    formatCurrency: (n) => fmtCurrency(n, settings.monnaie),
    formatDate: (d) => fmtDate(d, settings.formatDate),
    textScale: textScales[settings.tailleTexte] ?? 1,
  }), [settings, ready, refresh, update]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

export const useSettings = () => useContext(SettingsContext);
