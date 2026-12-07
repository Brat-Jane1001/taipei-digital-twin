/**
 * App.tsx - 路由設定
 * 流程：Login ➔ Home（白色主畫面） ➔ MainExplore（純淨 3D 地圖與導航） / BusKeypad / Trips / Meetups
 */

import React from 'react';
import { NavigationContainer, LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import MainExploreScreen from './src/screens/MainExploreScreen';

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
  Home: { username?: string } | undefined;
  MainExplore:
    | {
        focus?: { lat: number; lng: number; ts: number };
        busRoute?: { city: string; name: string };
        showTrip?: { title: string; stops: any[] };
        openAI?: boolean;
        tripDayRoute?: { tripTitle: string; day: number; stops: any[] };
        navigateSpot?: any;
      }
    | undefined;

  Events: undefined;
  Trips: undefined;
  TripEditor: { tripId?: string } | undefined;
  TripViewer: { code: string };
  Weather: undefined;
  BusKeypad: undefined;
  Meetups: { tab?: 'discover' | 'mine'; focusId?: string } | undefined;
  CreateMeetup: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['taipeidigitaltwin://', 'taipeidt://'],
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
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="MainExplore" component={MainExploreScreen} />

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