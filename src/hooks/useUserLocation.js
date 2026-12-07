/**
 * src/hooks/useUserLocation.js
 * - 一般模式：跟隨手機真實 GPS（支援 Expo Go 網路輔助定位與 4 秒超時防卡死）
 * - DEMO MODE：立即回傳「台北車站（25.0478, 121.5170）」，切回後無縫恢復手機定位
 */

import { useEffect, useState, useRef } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { useAppStore, DEMO_TAIPEI_STATION } from '../store/appStore';

const DEMO_LOCATION_RESULT = {
  coords: {
    latitude: DEMO_TAIPEI_STATION.latitude,
    longitude: DEMO_TAIPEI_STATION.longitude,
  },
  city: DEMO_TAIPEI_STATION.city,
  district: DEMO_TAIPEI_STATION.district,
  label: DEMO_TAIPEI_STATION.label,
  status: 'demo',
  isDemo: true,
};

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('GPS_TIMEOUT')), ms)),
  ]);
}

export default function useUserLocation() {
  const { demoMode } = useAppStore();

  const [realState, setRealState] = useState({
    coords: null,
    city: '',
    district: '',
    label: '',
    status: 'locating',
  });

  const lastGeocodeKeyRef = useRef('');

  useEffect(() => {
    let active = true;
    let subscription = null;

    const applyFallbackIfEmpty = () => {
      if (!active) return;
      setRealState((prev) => {
        if (prev.coords) return { ...prev, status: 'ready' };
        return {
          coords: {
            latitude: DEMO_TAIPEI_STATION.latitude,
            longitude: DEMO_TAIPEI_STATION.longitude,
          },
          city: DEMO_TAIPEI_STATION.city,
          district: DEMO_TAIPEI_STATION.district,
          label: `${DEMO_TAIPEI_STATION.label}（預設定位）`,
          status: 'ready',
        };
      });
    };

    const resolvePlaceName = async (coords) => {
      const key = `${coords.latitude.toFixed(2)},${coords.longitude.toFixed(2)}`;
      if (key === lastGeocodeKeyRef.current) return;
      lastGeocodeKeyRef.current = key;

      try {
        const places = await Location.reverseGeocodeAsync(coords);
        if (!active || !places || places.length === 0) return;
        const p = places[0];
        const city = p.city || p.region || '';
        const district = p.district || p.subregion || '';
        const label = [city, district].filter(Boolean).join('') || city || district || '';
        setRealState((prev) => ({
          ...prev,
          city,
          district,
          label,
        }));
      } catch (_) {}
    };

    const startTracking = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (!active) return;

        if (status !== 'granted') {
          applyFallbackIfEmpty();
          return;
        }

        if (Platform.OS === 'android' && Location.enableNetworkProviderAsync) {
          try {
            await withTimeout(Location.enableNetworkProviderAsync(), 2500);
          } catch (_) {}
        }

        // 1. 先秒讀系統快取座標
        const cached = await Location.getLastKnownPositionAsync({ maxAge: 300000 }).catch(
          () => null
        );
        if (active && cached?.coords) {
          const initialCoords = {
            latitude: cached.coords.latitude,
            longitude: cached.coords.longitude,
          };
          setRealState((prev) => ({
            ...prev,
            coords: initialCoords,
            status: 'ready',
          }));
          resolvePlaceName(initialCoords);
        }

        // 2. 最多等 4 秒抓目前位置，超時不卡死
        try {
          const current = await withTimeout(
            Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            }),
            4000
          );
          if (active && current?.coords) {
            const freshCoords = {
              latitude: current.coords.latitude,
              longitude: current.coords.longitude,
            };
            setRealState((prev) => ({
              ...prev,
              coords: freshCoords,
              status: 'ready',
            }));
            resolvePlaceName(freshCoords);
          }
        } catch (_) {
          applyFallbackIfEmpty();
        }

        // 3. 背景持續監聽移動，拿到真實 GPS 後會自動覆蓋預設座標
        subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            distanceInterval: 30,
            timeInterval: 8000,
          },
          (pos) => {
            if (!active) return;
            const nextCoords = {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            };
            setRealState((prev) => ({
              ...prev,
              coords: nextCoords,
              status: 'ready',
            }));
            resolvePlaceName(nextCoords);
          }
        );
      } catch (_) {
        applyFallbackIfEmpty();
      }
    };

    startTracking();

    return () => {
      active = false;
      if (subscription) {
        subscription.remove();
      }
    };
  }, []);

  if (demoMode) return DEMO_LOCATION_RESULT;

  return {
    ...realState,
    isDemo: false,
  };
}