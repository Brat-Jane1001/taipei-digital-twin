/**
 * App.tsx - 路由設定
 * 畫面：登入、主探索、首頁、地圖、活動、行程、天氣、公車鍵盤、組隊
 * 深層連結：taipeidt://trip/CODE 會直接開啟分享的行程
 */

import React from 'react';
import { NavigationContainer, LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from './src/screens/LoginScreen';
import MainExploreScreen from './src/screens/MainExploreScreen';

import MapScreen from './src/screens/MapScreen';
import EventsScreen from './src/screens/EventsScreen';
import TripsScreen from './src/screens/TripsScreen';
import TripEditorScreen from './src/screens/TripEditorScreen';
import TripViewerScreen from './src/screens/TripViewerScreen';
import WeatherScreen from './src/screens/WeatherScreen';
import BusKeypadScreen from './src/screens/BusKeypadScreen';
import MeetupsScreen from './src/screens/MeetupsScreen';
import CreateMeetupScreen from './src/screens/CreateMeetupScreen';

export type RootStackParamList = {
  Login: undefined;
  MainExplore: undefined;

  Map: undefined;
  Events: undefined;
  Trips: undefined;
  TripEditor: { tripId?: string } | undefined;
  TripViewer: { code: string };
  Weather: undefined;
  BusKeypad: undefined;
  Meetups: undefined;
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

export default function App(): React.JSX.Element {
  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="MainExplore" component={MainExploreScreen} />

        <Stack.Screen name="Map" component={MapScreen} />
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
  );
}