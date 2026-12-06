/**
 * src/utils/geo.js
 * 共用地理運算、座標正規化、距離計算與反向地理編碼工具
 */

import * as Location from 'expo-location';

export const DEFAULT_COORDS = null;

export function normalizeCoords(raw) {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const lat = Number(raw.latitude ?? raw.lat);
  const lng = Number(raw.longitude ?? raw.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  return {
    latitude: lat,
    longitude: lng,
  };
}

export function calcDistanceKm({ from, to }) {
  const start = normalizeCoords(from);
  const end = normalizeCoords(to);
  if (!start || !end) {
    return 0;
  }

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(end.latitude - start.latitude);
  const dLng = toRad(end.longitude - start.longitude);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(start.latitude)) *
      Math.cos(toRad(end.latitude)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

export function formatDistanceLabel({ distanceKm, language = 'zh-TW' }) {
  const km = Number(distanceKm) || 0;
  if (km < 1) {
    const meters = Math.max(10, Math.round(km * 1000));
    const unitMap = {
      'zh-TW': `${meters} 公尺`,
      'en-US': `${meters} m`,
      'ja-JP': `${meters}m`,
      'ko-KR': `${meters}m`,
    };
    return unitMap[language] || unitMap['zh-TW'];
  }

  const unitMap = {
    'zh-TW': `${km.toFixed(1)} 公里`,
    'en-US': `${km.toFixed(1)} km`,
    'ja-JP': `${km.toFixed(1)}km`,
    'ko-KR': `${km.toFixed(1)}km`,
  };
  return unitMap[language] || unitMap['zh-TW'];
}

export async function fetchCurrentLocationWithDistrict({ fallbackDistrict = '' } = {}) {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        latitude: null,
        longitude: null,
        district: fallbackDistrict,
        city: fallbackDistrict,
        granted: false,
      };
    }

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    const coords = {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    };

    let district = fallbackDistrict;
    let city = fallbackDistrict;

    try {
      const places = await Location.reverseGeocodeAsync(coords);
      if (places && places.length > 0) {
        const p = places[0];
        city = p.city || p.region || fallbackDistrict;
        district = p.district || p.subregion || p.city || fallbackDistrict;
      }
    } catch (_) {}

    return {
      ...coords,
      district,
      city,
      granted: true,
    };
  } catch (_) {
    return {
      latitude: null,
      longitude: null,
      district: fallbackDistrict,
      city: fallbackDistrict,
      granted: false,
    };
  }
}