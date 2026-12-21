import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { lightColors, darkColors } from './colors';
import { useSettings } from '../context/SettingsContext';

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const { settings, update } = useSettings();
  const systemScheme = useColorScheme();
  const mode = settings.theme || 'system';
  const scheme = mode === 'system' ? systemScheme : mode;
  const isDark = scheme === 'dark';
  const colors = isDark ? darkColors : lightColors;

  const value = useMemo(
    () => ({
      mode,
      isDark,
      colors,
      setMode: (next) => update({ theme: next }),
    }),
    [mode, isDark, colors, update]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);