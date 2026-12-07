/**
 * App.tsx - 路由設定
 * 流程：Login ➔ Home（白色主畫面） ➔ MainExplore（純淨 3D 地圖與導航） / BusKeypad / Trips / Meetups
 */

import 'react-native-gesture-handler';
import React, { Suspense } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';

import EventsScreen from './src/screens/EventsScreen';
import TripsScreen from './src/screens/TripsScreen';
import TripEditorScreen from './src/screens/TripEditorScreen';
import TripViewerScreen from './src/screens/TripViewerScreen';
import WeatherScreen from './src/screens/WeatherScreen';
import BusKeypadScreen from './src/screens/BusKeypadScreen';
import MeetupsScreen from './src/screens/MeetupsScreen';
import CreateMeetupScreen from './src/screens/CreateMeetupScreen';

// 延遲載入 MainExploreScreen（內含原生地圖模組），避免在 Expo Go 啟動 LoginScreen 前因原生模組導致藍屏卡死
const LazyMainExploreScreen = React.lazy(() => import('./src/screens/MainExploreScreen'));

function MainExploreFallbackWrapper(props: any) {
  return (
    <Suspense
      fallback={
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loadingText}>正在初始化 3D 數位孿生地圖...</Text>
        </View>
      }
    >
      <LazyMainExploreScreen {...props} />
    </Suspense>
  );
}

export type RootStackParamList = {
  Login: undefined;
  Home: { username?: string } | undefined;
  MainExplore:
    | {
        focus?: { lat: number; lng: number; ts: number };
        busRoute?: { city?: string; name: string };
        navigateSpot?: any;
        tripRoute?: { tripTitle: string; day: number; stops: any[] };
        tripDayRoute?: { tripTitle: string; day: number; stops: any[] };
        showTrip?: { title: string; stops: any[] };
        pickForDay?: number;
        openAI?: boolean;
      }
    | undefined;

  Events: undefined;
  Trips: undefined;
  TripEditor: { tripId?: string } | undefined;
  TripViewer: { code: string };
  Weather:
    | {
        coords?: { latitude: number; longitude: number } | null;
        placeLabel?: string;
      }
    | undefined;
  BusKeypad: undefined;
  Meetups: { tab?: 'discover' | 'mine'; focusId?: string } | undefined;
  CreateMeetup: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['taipeidt://'],
  config: {
    screens: {
      TripViewer: 'trip/:code',
    },
  },
};

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <View style={styles.errContainer}>
          <Text style={styles.errTitle}>畫面載入發生錯誤</Text>
          <ScrollView style={styles.errBox}>
            <Text style={styles.errMsg}>{this.state.error.message}</Text>
            <Text style={styles.errStack}>{this.state.error.stack}</Text>
          </ScrollView>
          <TouchableOpacity
            style={styles.errBtn}
            onPress={() => this.setState({ error: null })}
          >
            <Text style={styles.errBtnText}>重新嘗試</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function App(): React.JSX.Element {
  return (
    <AppErrorBoundary>
      <SafeAreaProvider>
        <NavigationContainer linking={linking}>
          <Stack.Navigator
            initialRouteName="Login"
            screenOptions={{ headerShown: false }}
          >
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="MainExplore" component={MainExploreFallbackWrapper} />

            <Stack.Screen name="Events" component={EventsScreen} />
            <Stack.Screen name="Trips" component={TripsScreen} />
            <Stack.Screen name="TripEditor" component={TripEditorScreen} />
            <Stack.Screen name="TripViewer" component={TripViewerScreen} />
            <Stack.Screen name="Weather" component={WeatherScreen} />
            <Stack.Screen name="BusKeypad" component={BusKeypadScreen} />
            <Stack.Screen name="Meetups" component={MeetupsScreen} />
            <Stack.Screen name="CreateMeetup" component={CreateMeetupScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </AppErrorBoundary>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F7FA',
    gap: 12,
  },
  loadingText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#475569',
  },
  errContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
    padding: 24,
    justifyContent: 'center',
  },
  errTitle: {
    color: '#F87171',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 12,
  },
  errBox: {
    maxHeight: 380,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errMsg: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  errStack: {
    color: '#94A3B8',
    fontSize: 11,
  },
  errBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  errBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});