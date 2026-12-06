/**
 * usePlayerLocation - 持續追蹤玩家真實 GPS 位置的 Custom Hook
 */

import { useState, useEffect, useRef } from 'react';
import * as Location from 'expo-location';

export default function usePlayerLocation() {
  const [location, setLocation] = useState(null);
  const [heading, setHeading] = useState(0);
  const [error, setError] = useState(null);
  const watcherRef = useRef(null);
  const headingWatcherRef = useRef(null);

  useEffect(() => {
    startTracking();
    return () => stopTracking();
  }, []);

  const startTracking = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission denied');
        return;
      }

      try {
        const lastKnown = await Location.getLastKnownPositionAsync();
        if (lastKnown) {
          setLocation({
            latitude: lastKnown.coords.latitude,
            longitude: lastKnown.coords.longitude,
          });
        }
      } catch (_) {}

      const initial = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setLocation({
        latitude: initial.coords.latitude,
        longitude: initial.coords.longitude,
      });

      watcherRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: 5,
          timeInterval: 3000,
        },
        (newLocation) => {
          setLocation({
            latitude: newLocation.coords.latitude,
            longitude: newLocation.coords.longitude,
          });
        }
      );

      headingWatcherRef.current = await Location.watchHeadingAsync((h) => {
        setHeading(h.trueHeading ?? h.magHeading ?? 0);
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const stopTracking = () => {
    if (watcherRef.current) watcherRef.current.remove();
    if (headingWatcherRef.current) headingWatcherRef.current.remove();
  };

  return { location, heading, error };
}