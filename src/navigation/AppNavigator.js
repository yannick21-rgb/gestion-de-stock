import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Animated, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';
import { radius, spacing } from '../theme/spacing';
import { Icon } from '../components/Icon';
import { LoginScreen } from '../screens/LoginScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { ProductsScreen } from '../screens/ProductsScreen';
import { ProductDetailScreen } from '../screens/ProductDetailScreen';
import { MovementsScreen } from '../screens/MovementsScreen';
import { RecapScreen } from '../screens/RecapScreen';
import { OrdersScreen } from '../screens/OrdersScreen';
import { AlertsScreen } from '../screens/AlertsScreen';
import { SettingsNavigator } from './SettingsNavigator';
import { getAllOrders } from '../services/store';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TAB_META = {
  Accueil: { icon: 'home', label: 'Accueil' },
  Stock: { icon: 'boxes', label: 'Stock' },
  Mouvements: { icon: 'arrow-left-right', label: 'Mouvements' },
  Récap: { icon: 'pie-chart', label: 'Bilan' },
  Commandes: { icon: 'calendar-add', label: 'Commandes' },
};

const TabButton = memo(({ icon, label, focused, badge, badgeColor, onPress, onLongPress, style, themeColors, iconSize: propIconSize }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const theme = themeColors || colors;
  const opacity = useRef(new Animated.Value(focused ? 1 : 0.7)).current;

  useEffect(() => {
    Animated.timing(opacity, { toValue: focused ? 1 : 0.7, duration: 160, useNativeDriver: true }).start();
  }, [focused, opacity]);

  const iconSize = propIconSize ?? 22;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayPressIn={0}
      android_ripple={{ color: theme.primarySoft || theme.primarySoft, borderless: false }}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      accessible={true}
      style={({ pressed }) => [
        styles.tabButton,
        pressed && styles.tabButtonPressed,
        style,
      ]}
    >
      <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
        <Animated.View style={{ opacity }}>
          <Icon name={icon} style="linear" size={iconSize} color={focused ? theme.primary : theme.textMuted} />
        </Animated.View>
        {badge > 0 ? (
          <View style={[styles.badge, { backgroundColor: badgeColor }]}>
            <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        ) : null}
      </View>
      <Animated.Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[styles.tabLabel, focused && styles.tabLabelActive, { opacity }]}
      >
        {label}
      </Animated.Text>
    </Pressable>
  );
});

// Menu supprimé : Commandes est un onglet direct

const TabBarNav = ({ state, navigation }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const tcolors = colors;
  const [badges, setBadges] = useState({ Commandes: 0 });

  const refreshBadges = useCallback(async () => {
    try {
      const orders = await getAllOrders();
      setBadges({
        Commandes: orders.filter((o) => o.statut === 'prevu').length,
      });
    } catch {}
  }, []);

  useEffect(() => {
    refreshBadges();
  }, [refreshBadges, state.index]);

  const navigateTo = useCallback(
    (name) => {
      if (navigation?.navigate) navigation.navigate(name);
    },
    [navigation]
  );

  const renderTab = (route) => {
    const meta = TAB_META[route.name];
    if (!meta) return null;
    const isFocused = state.index === state.routes.findIndex((r) => r.name === route.name);
    return (
      <TabButton
        key={route.name}
        icon={meta.icon}
        label={meta.label}
        focused={isFocused}
        badge={route.name === 'Commandes' ? badges.Commandes : 0}
        badgeColor={tcolors.danger}
        themeColors={tcolors}
        onPress={() => navigateTo(route.name)}
        onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
      />
    );
  };

  return (
    <>
      <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 8), backgroundColor: tcolors.surface, borderTopColor: tcolors.cardBorder }]}>
        {state.routes.filter((r) => TAB_META[r.name]).map(renderTab)}
      </View>
    </>
  );
};

const SettingsButton = ({ navigation }) => {
  const { colors } = useTheme();
  const theme = colors;
  const styles = useThemedStyles(createStyles);
  return (
    <TouchableOpacity
      onPress={() => (navigation.getParent() || navigation).navigate('Settings')}
      style={[styles.headerGear, styles.headerGearAccent]}
      activeOpacity={0.7}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityRole="button"
      accessibilityLabel="Paramètres"
      accessible={true}
    >
      <View style={styles.headerGearInner}>
        <Icon name="settings" style="linear" size={20} color={theme.primary} />
      </View>
    </TouchableOpacity>
  );
};

const MainTabs = () => {
  const { colors } = useTheme();
  const theme = colors;
  return (
    <Tab.Navigator
      detachInactiveScreens
      tabBar={(props) => <TabBarNav {...props} />}
      screenOptions={({ navigation }) => ({
        headerStyle: { backgroundColor: theme.surface },
        headerShadowVisible: false,
        headerTintColor: theme.text,
        headerTitleStyle: { fontWeight: '800', fontSize: 20, letterSpacing: -0.3 },
        headerTitleAlign: 'left',
        headerRightContainerStyle: { paddingRight: spacing.md },
        headerRight: () => <SettingsButton navigation={navigation} />,
        freezeOnBlur: true,
        lazy: true,
      })}
    >
      <Tab.Screen name="Accueil" component={DashboardScreen} options={{ title: 'Tableau de bord' }} />
      <Tab.Screen name="Stock" component={ProductsScreen} options={{ title: 'Stock' }} />
      <Tab.Screen name="Mouvements" component={MovementsScreen} options={{ title: 'Mouvements' }} />
      <Tab.Screen name="Récap" component={RecapScreen} options={{ title: 'Bilan' }} />
      <Tab.Screen name="Commandes" component={OrdersScreen} options={{ title: 'Commandes' }} />
    </Tab.Navigator>
  );
};

export const AppNavigator = ({ isLoggedIn, onLogin, onLogout }) => {
  const { colors } = useTheme();
  const theme = colors;
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          animationDuration: 180,
          gestureEnabled: true,
          fullScreenGestureEnabled: true,
          contentStyle: { backgroundColor: theme.background },
        }}
      >
        {!isLoggedIn ? (
          <Stack.Screen name="Login">{() => <LoginScreen onLogin={onLogin} />}</Stack.Screen>
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen
              name="ProductDetail"
              component={ProductDetailScreen}
              options={{
                headerShown: true,
                headerStyle: { backgroundColor: theme.surface },
                headerShadowVisible: false,
                headerTintColor: theme.text,
                headerTitleStyle: { fontWeight: '800', fontSize: 20, letterSpacing: -0.3 },
                title: 'Détail produit',
                headerBackTitleVisible: false,
              }}
            />
            <Stack.Screen
              name="Alerts"
              component={AlertsScreen}
              options={({ navigation }) => ({
                headerShown: true,
                headerStyle: { backgroundColor: theme.surface },
                headerShadowVisible: false,
                headerTintColor: theme.text,
                headerTitleStyle: { fontWeight: '800', fontSize: 20, letterSpacing: -0.3 },
                title: 'Alertes de stock',
                headerBackTitleVisible: false,
                headerRightContainerStyle: { paddingRight: spacing.md },
                headerRight: () => <SettingsButton navigation={navigation} />,
              })}
            />
            <Stack.Screen name="Settings">
              {() => <SettingsNavigator onLogout={onLogout} />}
            </Stack.Screen>
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: theme.surface,
    borderTopWidth: 1,
    borderTopColor: theme.cardBorder,
    paddingTop: 6,
    alignItems: 'stretch',
    paddingHorizontal: spacing.sm,
    minHeight: 80,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
    paddingVertical: 4,
    paddingHorizontal: 4,
    borderRadius: radius.md,
  },
  tabButtonPressed: {
    opacity: 0.85,
  },
  iconWrap: {
    position: 'relative',
    width: 36,
    height: 30,
    borderRadius: radius.pill,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: { backgroundColor: theme.primarySoft },
  tabLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.textMuted,
    textAlign: 'center',
    textTransform: 'none',
    letterSpacing: 0.2,
  },
  tabLabelActive: {
    color: theme.primary,
    fontWeight: '800',
    fontSize: 13,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 18,
    height: 18,
    borderRadius: radius.sm,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: theme.surface,
  },
  badgeText: {
    color: theme.white,
    fontSize: 10,
    fontWeight: '900',
    textAlign: 'center',
  },
  headerGear: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerGearAccent: {
    backgroundColor: theme.primarySoft,
    borderWidth: 0,
  },
  headerGearInner: {
    width: 34,
    height: 34,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
});
