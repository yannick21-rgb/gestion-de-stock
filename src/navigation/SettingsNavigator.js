import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../theme/ThemeContext';
import { SettingsScreen } from '../screens/SettingsScreen';
import { AlertSettingsScreen } from '../screens/settings/AlertSettingsScreen';
import { DataSyncScreen } from '../screens/settings/DataSyncScreen';
import { ScanDeviceScreen } from '../screens/settings/ScanDeviceScreen';
import { AccountSecurityScreen } from '../screens/settings/AccountSecurityScreen';
import { TeamUsersScreen } from '../screens/settings/TeamUsersScreen';
import { DisplayLanguageScreen } from '../screens/settings/DisplayLanguageScreen';
import { NotificationsScreen } from '../screens/settings/NotificationsScreen';
import { StockInventoryScreen } from '../screens/settings/StockInventoryScreen';
import { ImportExportScreen } from '../screens/settings/ImportExportScreen';
import { HelpSupportScreen } from '../screens/settings/HelpSupportScreen';
import { AboutLegalScreen } from '../screens/settings/AboutLegalScreen';

const Stack = createNativeStackNavigator();

const screenOpts = (title, colors) => ({
  headerShown: true,
  headerStyle: { backgroundColor: colors.surface },
  headerShadowVisible: false,
  headerTintColor: colors.text,
  headerTitleStyle: { fontWeight: '800', fontSize: 20, letterSpacing: -0.3 },
  title,
  headerBackTitleVisible: false,
});

export const SettingsNavigator = ({ onLogout = () => {} }) => {
  const { colors } = useTheme();
  const opts = (title) => screenOpts(title, colors);
  return (
    <Stack.Navigator
      screenOptions={{
        contentStyle: { backgroundColor: colors.background },
      }}
    >
    <Stack.Screen name="SettingsHome" options={opts('Paramètres')}>
      {({ navigation }) => <SettingsScreen navigation={navigation} onLogout={onLogout} />}
    </Stack.Screen>
    <Stack.Screen name="AccountSecurity" options={opts('Compte & sécurité')}>
      {() => <AccountSecurityScreen onLogout={onLogout} />}
    </Stack.Screen>
    <Stack.Screen name="TeamUsers" component={TeamUsersScreen} options={opts('Équipe & rôles')} />
    <Stack.Screen name="DisplayLanguage" component={DisplayLanguageScreen} options={opts('Langue & affichage')} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} options={opts('Notifications')} />
    <Stack.Screen name="StockInventory" component={StockInventoryScreen} options={opts('Stock & inventaire')} />
    <Stack.Screen name="AlertSettings" component={AlertSettingsScreen} options={opts('Alertes de stock')} />
    <Stack.Screen name="DataSync" component={DataSyncScreen} options={opts('Données & sauvegarde')} />
    <Stack.Screen name="ScanDevice" component={ScanDeviceScreen} options={opts('Scanner & retours')} />
    <Stack.Screen name="ImportExport" component={ImportExportScreen} options={opts('Import / Export')} />
    <Stack.Screen name="HelpSupport" component={HelpSupportScreen} options={opts('Aide & support')} />
    <Stack.Screen name="AboutLegal" component={AboutLegalScreen} options={opts('À propos & légal')} />
  </Stack.Navigator>
  );
};
