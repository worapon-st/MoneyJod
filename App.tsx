import './global.css';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PortalHost } from '@rn-primitives/portal';
import { DarkTheme, DefaultTheme, NavigationContainer, type NavigationState } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useFonts } from 'expo-font';
// Import only the 4 weights we use (the package index would bundle all 18).
import { Prompt_400Regular } from '@expo-google-fonts/prompt/400Regular';
import { Prompt_500Medium } from '@expo-google-fonts/prompt/500Medium';
import { Prompt_600SemiBold } from '@expo-google-fonts/prompt/600SemiBold';
import { Prompt_700Bold } from '@expo-google-fonts/prompt/700Bold';
import { applyTheme, colors, font, type ThemeMode } from './src/theme';
import { ThemeCtx } from './src/hooks/useTheme';
import { store } from './src/db';
import { I18nProvider } from './src/i18n';
import { startAutoSync } from './src/sync/sheets';
import { UpdateBanner } from './src/components/UpdateBanner';
import { TabBar } from './src/components/TabBar';
import type { RootStackParamList, TabParamList } from './src/navigation';
import HomeScreen from './src/screens/HomeScreen';
import StatisticsScreen from './src/screens/StatisticsScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import RecordEditScreen from './src/screens/RecordEditScreen';
import RecordDetailScreen from './src/screens/RecordDetailScreen';
import ImageViewerScreen from './src/screens/ImageViewerScreen';
import CategoryManagerScreen from './src/screens/CategoryManagerScreen';
import CategoryEditScreen from './src/screens/CategoryEditScreen';
import SheetSyncScreen from './src/screens/SheetSyncScreen';
import AchievementsScreen from './src/screens/AchievementsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const renderTabBar = (props: React.ComponentProps<typeof TabBar>) => <TabBar {...props} />;

function Tabs() {
  return (
    <Tab.Navigator tabBar={renderTabBar} screenOptions={{ headerShown: false, lazy: true }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Statistics" component={StatisticsScreen} />
      <Tab.Screen name="Achievements" component={AchievementsScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

const navThemeFor = (mode: ThemeMode) => {
  const base = mode === 'dark' ? DarkTheme : DefaultTheme;
  return { ...base, colors: { ...base.colors, primary: colors.text, background: colors.bg, card: colors.bg, text: colors.text, border: colors.border } };
};

export default function App() {
  const [fontsLoaded] = useFonts({ Prompt_400Regular, Prompt_500Medium, Prompt_600SemiBold, Prompt_700Bold });
  const [dbReady, setDbReady] = useState(false);
  const [mode, setModeState] = useState<ThemeMode>('light');
  // Switching theme re-mounts the tree (every screen reads the new palette) at the same place.
  const [generation, setGeneration] = useState(0);
  const navState = useRef<NavigationState | undefined>(undefined);
  const [restoreNav, setRestoreNav] = useState<NavigationState | undefined>(undefined);
  useEffect(() => {
    store
      .init()
      .then(() => store.getSetting('theme'))
      .then(saved => {
        // Always apply: with no explicit call NativeWind follows the phone's dark setting.
        const m: ThemeMode = saved === 'dark' ? 'dark' : 'light';
        applyTheme(m);
        setModeState(m);
        setDbReady(true);
        startAutoSync();
      });
  }, []);
  const theme = useMemo(
    () => ({
      mode,
      setMode: (m: ThemeMode) => {
        if (m === mode) return;
        applyTheme(m);
        store.setSetting('theme', m);
        setRestoreNav(navState.current);
        setModeState(m);
        setGeneration(g => g + 1);
      },
    }),
    [mode],
  );

  if (!fontsLoaded || !dbReady) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.lime} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeCtx.Provider value={theme}>
      <I18nProvider>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
        <NavigationContainer
          key={generation}
          theme={navThemeFor(mode)}
          initialState={restoreNav}
          onStateChange={s => {
            navState.current = s;
          }}>
          <Stack.Navigator
            screenOptions={{
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colors.bg },
              headerTitleStyle: { fontFamily: font.medium, fontSize: 18 },
              headerTintColor: colors.text,
              contentStyle: { backgroundColor: colors.bg },
            }}>
            <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
            <Stack.Screen name="RecordEdit" component={RecordEditScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="RecordDetail" component={RecordDetailScreen} />
            <Stack.Screen name="ImageViewer" component={ImageViewerScreen} options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }} />
            <Stack.Screen name="CategoryManager" component={CategoryManagerScreen} />
            <Stack.Screen name="CategoryEdit" component={CategoryEditScreen} />
            <Stack.Screen name="SheetSync" component={SheetSyncScreen} />
          </Stack.Navigator>
        </NavigationContainer>
        <UpdateBanner />
        <PortalHost />
      </I18nProvider>
      </ThemeCtx.Provider>
    </SafeAreaProvider>
  );
}
