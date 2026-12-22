import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { SettingsProvider } from './src/context/SettingsContext';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { initNotifications, scheduleRecapQuotidien } from './src/services/notify';
import { registerServiceWorker } from './src/services/pwa';

export const AppShell = () => {
  const { isLoggedIn, ready, signIn, signOut } = useAuth();
  const { isDark } = useTheme();

  useEffect(() => {
    initNotifications().then(() => scheduleRecapQuotidien());
    registerServiceWorker();
  }, []);

  if (!ready) return null;

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <AppNavigator isLoggedIn={isLoggedIn} onLogin={signIn} onLogout={signOut} />
    </>
  );
};

export const App = () => (
  <AuthProvider>
    <SettingsProvider>
      <ThemeProvider>
        <AppShell />
      </ThemeProvider>
    </SettingsProvider>
  </AuthProvider>
);

export default App;
