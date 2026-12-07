/**
<<<<<<< Updated upstream
 * MapScreen.js - 3D 城市探索地圖（含小人現在位置圖示、走路／開車雙模式預估抵達時間、整日路線繪製）
=======
 * MapScreen.js - 3D 城市探索地圖
 * 包含：右側懸浮工具列（回到目前定位、2D/3D 視角切換、公車鍵盤、行程入口、清除圖層）、
 *       藍色小人定位、Apple Maps 級真實道路動態導航、Meetup 標記、公車全班次與沿線站牌標記
>>>>>>> Stashed changes
 */

import React, {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
  useEffect,
  useMemo,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
<<<<<<< Updated upstream
import { useAppStore } from '../store/appStore';

// 預設現在位置（台北車站周邊）
const CURRENT_USER_POS = {
  lat: 25.0478,
  lng: 121.5170,
=======
import { useAppStore, DEMO_TAIPEI_STATION } from '../store/appStore';

const MAPBOX_TOKEN =
  process.env.EXPO_PUBLIC_MAPBOX_TOKEN ||
  'pk.eyJ1IjoiY29vbGVzdDEwMDEiLCJhIjoiY21uYmY2cnNpMHRiaDJxcTI4NHRmbnB2MSJ9.wFN8MhodEVQ04Rp17A4V8A';

const FALLBACK_USER_POS = {
  lat: DEMO_TAIPEI_STATION.latitude,
  lng: DEMO_TAIPEI_STATION.longitude,
>>>>>>> Stashed changes
};

// Haversine 計算兩點距離（公里），並乘以台北市區道路迂迴係數 1.28
function calcRouteDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const straightKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(0.2, straightKm * 1.28);
}

function formatArrivalClock(addMinutes) {
  const arrival = new Date(Date.now() + addMinutes * 60000);
  const hh = String(arrival.getHours()).padStart(2, '0');
  const mm = String(arrival.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

const MAP_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link href="https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #F5F7FA; }
    .trip-pin {
      background: #003580; color: #FFFFFF; font-weight: 800; font-size: 12px;
      padding: 4px 8px; border-radius: 12px; border: 2px solid #FFFFFF;
      box-shadow: 0 2px 6px rgba(0,0,0,0.28); white-space: nowrap;
    }
    .nav-pin {
      background: #EF4444; color: #FFFFFF; font-weight: 800; font-size: 12px;
      padding: 5px 10px; border-radius: 14px; border: 2px solid #FFFFFF;
      box-shadow: 0 3px 8px rgba(239,68,68,0.4); white-space: nowrap;
    }
<<<<<<< Updated upstream
    /* 代表使用者現在位置的小人徽章 */
=======
    .search-pin {
      background: #0F172A; color: #FFFFFF; font-weight: 800; font-size: 12px;
      padding: 5px 10px; border-radius: 14px; border: 2px solid #FFFFFF;
      box-shadow: 0 3px 10px rgba(15,23,42,0.35); white-space: nowrap;
    }
    .meetup-pin {
      background: #10B981; color: #FFFFFF; font-weight: 800; font-size: 11px;
      padding: 4px 9px; border-radius: 12px; border: 2px solid #FFFFFF;
      box-shadow: 0 2px 6px rgba(16,185,129,0.4); white-space: nowrap;
    }
    .bus-pin {
      background: #F59E0B; color: #0F172A; font-weight: 800; font-size: 11px;
      padding: 4px 8px; border-radius: 12px; border: 2px solid #FFFFFF;
      box-shadow: 0 2px 6px rgba(245,158,11,0.45); white-space: nowrap;
      z-index: 10;
    }
    .bus-pin.return {
      background: #0EA5E9; color: #FFFFFF;
      box-shadow: 0 2px 6px rgba(14,165,233,0.45);
    }
    .stop-dot-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      cursor: pointer;
    }
    .stop-dot {
      width: 11px;
      height: 11px;
      border-radius: 50%;
      background: #FFFFFF;
      border: 3px solid #2563EB;
      box-shadow: 0 1px 4px rgba(0,0,0,0.3);
    }
    .stop-dot.return {
      border-color: #0284C7;
    }
    .stop-label {
      margin-top: 2px;
      background: rgba(255,255,255,0.95);
      color: #0F172A;
      font-size: 10px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 6px;
      border: 1px solid #CBD5E1;
      white-space: nowrap;
    }
>>>>>>> Stashed changes
    .user-person-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      transform: translateY(-10px);
    }
    .user-person-bubble {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: #2563EB;
      border: 3px solid #FFFFFF;
      box-shadow: 0 4px 12px rgba(37,99,235,0.45), 0 0 0 6px rgba(37,99,235,0.2);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .user-person-tag {
      margin-top: 3px;
      background: #0F172A;
      color: #FFFFFF;
      font-size: 10px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 8px;
      white-space: nowrap;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const USER_LNG = ${CURRENT_USER_POS.lng};
    const USER_LAT = ${CURRENT_USER_POS.lat};

    if (typeof maplibregl === 'undefined') {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_ERROR' }));
    }

    const map = new maplibregl.Map({
      container: 'map',
      style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
      center: [USER_LNG, USER_LAT],
      zoom: 14.5,
      pitch: 45,
      bearing: -12,
      attributionControl: false
    });

    let activeMarkers = [];
    let eventMarkers = [];
<<<<<<< Updated upstream
=======
    let meetupMarkers = [];
    let busMarkers = [];
    let busStopMarkers = [];
    let showStopLabels = true;
>>>>>>> Stashed changes

    function clearDynamicLayers() {
      activeMarkers.forEach(m => m.remove());
      activeMarkers = [];
      if (searchMarker) { searchMarker.remove(); searchMarker = null; }
      if (map.getLayer('route-line')) map.removeLayer('route-line');
      if (map.getSource('route-source')) map.removeSource('route-source');
    }

<<<<<<< Updated upstream
=======
    function clearBusMarkers() {
      busMarkers.forEach(m => m.remove());
      busMarkers = [];
    }

    function clearBusStopMarkers() {
      busStopMarkers.forEach(m => m.remove());
      busStopMarkers = [];
      if (map.getLayer('bus-route-line')) map.removeLayer('bus-route-line');
      if (map.getSource('bus-route-source')) map.removeSource('bus-route-source');
    }

>>>>>>> Stashed changes
    map.on('load', () => {
      // 小人代表我現在的位置
      const userEl = document.createElement('div');
      userEl.className = 'user-person-wrap';
      userEl.innerHTML = \`
        <div class="user-person-bubble">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="5.5" r="3.2" fill="#FFFFFF"/>
            <path d="M12 10.5C9.2 10.5 7 12.2 7 14.5V17.5H9.2V22H14.8V17.5H17V14.5C17 12.2 14.8 10.5 12 10.5Z" fill="#FFFFFF"/>
          </svg>
        </div>
        <div class="user-person-tag">我現在位置</div>
      \`;
      new maplibregl.Marker({ element: userEl, anchor: 'bottom' })
        .setLngLat([USER_LNG, USER_LAT])
        .addTo(map);

      // 3D 建築立體圖層
      const layers = map.getStyle().layers;
      let labelLayerId;
      for (let i = 0; i < layers.length; i++) {
        if (layers[i].type === 'symbol' && layers[i].layout && layers[i].layout['text-field']) {
          labelLayerId = layers[i].id;
          break;
        }
      }
      if (map.getSource('carto')) {
        map.addLayer({
          id: '3d-buildings',
          source: 'carto',
          'source-layer': 'building',
          type: 'fill-extrusion',
          minzoom: 14,
          paint: {
            'fill-extrusion-color': '#DCE4EE',
            'fill-extrusion-height': ['get', 'render_height'],
            'fill-extrusion-base': ['get', 'render_min_height'],
            'fill-extrusion-opacity': 0.72
          }
        }, labelLayerId);
      }

      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_READY' }));
    });

    window.handleRNCommand = function(cmd) {
      if (!cmd || !cmd.type) return;

<<<<<<< Updated upstream
      if (cmd.type === 'FLY_TO') {
=======
      if (cmd.type === 'SET_USER_POS') {
        currentUserLng = Number(cmd.lng);
        currentUserLat = Number(cmd.lat);
        if (userMarker) {
          userMarker.setLngLat([currentUserLng, currentUserLat]);
        }
        if (userBubbleEl) {
          userBubbleEl.className = cmd.isDemo ? 'user-person-bubble demo' : 'user-person-bubble';
        }
        if (userTagEl) {
          userTagEl.textContent = cmd.isDemo ? 'DEMO · 台北車站' : '我現在位置';
        }
        if (cmd.shouldFly) {
          map.flyTo({
            center: [currentUserLng, currentUserLat],
            zoom: 15.5,
            pitch: 45,
            duration: 850
          });
        }
      }

      if (cmd.type === 'SET_PITCH') {
        map.easeTo({
          pitch: Number(cmd.pitch) || 0,
          bearing: Number(cmd.pitch) > 0 ? -12 : 0,
          duration: 500
        });
      }

      if (cmd.type === 'FLY_TO') {
        if (searchMarker) {
          searchMarker.remove();
          searchMarker = null;
        }
        if (cmd.label) {
          const el = document.createElement('div');
          el.className = 'search-pin';
          el.textContent = '📍 ' + String(cmd.label);
          searchMarker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
            .setLngLat([Number(cmd.lng), Number(cmd.lat)])
            .addTo(map);
        }
>>>>>>> Stashed changes
        map.flyTo({
          center: [Number(cmd.lng), Number(cmd.lat)],
          zoom: cmd.zoom || 16,
          pitch: 50,
          duration: 800
        });
      }

      if (cmd.type === 'SHOW_TRIP_ROUTE') {
        clearDynamicLayers();
        const stops = cmd.stops || [];
        if (stops.length === 0) return;

        const coords = stops.map(s => [Number(s.lng), Number(s.lat)]);
        if (coords.length >= 2) {
          map.addSource('route-source', {
            type: 'geojson',
            data: {
              type: 'Feature',
              geometry: { type: 'LineString', coordinates: coords }
            }
          });
          map.addLayer({
            id: 'route-line',
            type: 'line',
            source: 'route-source',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': '#006CE4', 'line-width': 5 }
          });
        }

        const bounds = new maplibregl.LngLatBounds();
        stops.forEach((s, idx) => {
          const lng = Number(s.lng);
          const lat = Number(s.lat);
          bounds.extend([lng, lat]);
          const el = document.createElement('div');
          el.className = 'trip-pin';
          el.textContent = '#' + (idx + 1) + ' ' + String(s.name || '');
          const marker = new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).addTo(map);
          activeMarkers.push(marker);
        });

        if (stops.length >= 2) {
          map.fitBounds(bounds, { padding: { top: 190, bottom: 170, left: 60, right: 60 }, duration: 800 });
        } else {
          map.flyTo({ center: coords[0], zoom: 15.5, duration: 700 });
        }
      }

      if (cmd.type === 'START_NAV') {
        clearDynamicLayers();
        const tLng = Number(cmd.lng);
        const tLat = Number(cmd.lat);
        const isWalk = cmd.mode === 'walk';

        map.addSource('route-source', {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: {
              type: 'LineString',
              coordinates: [[USER_LNG, USER_LAT], [tLng, tLat]]
            }
          }
        });
        map.addLayer({
          id: 'route-line',
          type: 'line',
          source: 'route-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: isWalk
            ? { 'line-color': '#059669', 'line-width': 6, 'line-dasharray': [1.5, 1.5] }
            : { 'line-color': '#2563EB', 'line-width': 6 }
        });

        const el = document.createElement('div');
        el.className = 'nav-pin';
<<<<<<< Updated upstream
        el.innerText = '📍 ' + (cmd.title || '目的地');
=======
        el.textContent = '🏁 ' + String(cmd.title || '目的地');
>>>>>>> Stashed changes
        const marker = new maplibregl.Marker({ element: el }).setLngLat([tLng, tLat]).addTo(map);
        activeMarkers.push(marker);

        const bounds = new maplibregl.LngLatBounds();
        bounds.extend([USER_LNG, USER_LAT]);
        bounds.extend([tLng, tLat]);
        map.fitBounds(bounds, { padding: { top: 210, bottom: 160, left: 60, right: 60 }, duration: 800 });
      }

      if (cmd.type === 'CLEAR_ROUTE') {
        clearDynamicLayers();
      }

      if (cmd.type === 'SET_EVENTS') {
        eventMarkers.forEach(m => m.remove());
        eventMarkers = [];
        (cmd.events || []).forEach(ev => {
          if (!ev.lat || !ev.lng) return;
          const m = new maplibregl.Marker({ color: '#2563EB' })
            .setLngLat([Number(ev.lng), Number(ev.lat)])
            .addTo(map);
          eventMarkers.push(m);
        });
      }
<<<<<<< Updated upstream
=======

      if (cmd.type === 'SET_MEETUPS') {
        meetupMarkers.forEach(m => m.remove());
        meetupMarkers = [];
        (cmd.meetups || []).forEach(mt => {
          if (!mt.lat || !mt.lng) return;
          const el = document.createElement('div');
          el.className = 'meetup-pin';
          el.textContent = '👥 ' + String(mt.title || '社群活動') + ' (' + (mt.member_count || 1) + '/' + (mt.max_people || 6) + ')';
          const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
            .setLngLat([Number(mt.lng), Number(mt.lat)])
            .addTo(map);
          meetupMarkers.push(marker);
        });
      }

      if (cmd.type === 'SET_BUS_STOPS') {
        clearBusStopMarkers();
        const stops = cmd.stops || [];
        if (stops.length === 0) return;

        const dir0Coords = stops
          .filter(s => s.d === 0)
          .sort((a, b) => (a.seq || 0) - (b.seq || 0))
          .map(s => [Number(s.lng), Number(s.lat)]);
        if (dir0Coords.length >= 2) {
          map.addSource('bus-route-source', {
            type: 'geojson',
            data: {
              type: 'Feature',
              geometry: { type: 'LineString', coordinates: dir0Coords }
            }
          });
          map.addLayer({
            id: 'bus-route-line',
            type: 'line',
            source: 'bus-route-source',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': '#3B82F6', 'line-width': 3.5, 'line-opacity': 0.55 }
          });
        }

        const bounds = new maplibregl.LngLatBounds();
        let valid = 0;
        stops.forEach((s, idx) => {
          const lat = Number(s.lat);
          const lng = Number(s.lng);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
          valid++;
          bounds.extend([lng, lat]);

          const el = document.createElement('div');
          el.className = 'stop-dot-wrap';
          const showText = showStopLabels && idx % 2 === 0;
          el.innerHTML =
            '<div class="stop-dot ' + (s.d === 1 ? 'return' : '') + '"></div>' +
            (showText ? '<div class="stop-label">' + String(s.name) + ' · ' + String(s.eta || '') + '</div>' : '');

          const marker = new maplibregl.Marker({ element: el, anchor: 'top' })
            .setLngLat([lng, lat])
            .addTo(map);
          busStopMarkers.push(marker);
        });

        if (cmd.fitBounds && valid > 0) {
          map.fitBounds(bounds, {
            padding: { top: 200, bottom: 180, left: 60, right: 60 },
            duration: 800,
            maxZoom: 14.5
          });
        }
      }

      if (cmd.type === 'SET_BUSES') {
        clearBusMarkers();
        const routeName = String(cmd.routeName || '');
        const list = cmd.buses || [];
        if (list.length === 0) return;

        const bounds = new maplibregl.LngLatBounds();
        let validCount = 0;

        list.forEach(b => {
          const bLat = Number(b.lat);
          const bLng = Number(b.lng);
          if (!Number.isFinite(bLat) || !Number.isFinite(bLng)) return;
          validCount++;
          bounds.extend([bLng, bLat]);

          const el = document.createElement('div');
          el.className = b.d === 1 ? 'bus-pin return' : 'bus-pin';
          const dirText = b.d === 1 ? '返' : '去';
          el.textContent = '🚌 ' + routeName + ' (' + dirText + ') ' + String(b.id || '');
          const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
            .setLngLat([bLng, bLat])
            .addTo(map);
          busMarkers.push(marker);
        });

        if (cmd.fitBounds && validCount > 0) {
          map.fitBounds(bounds, {
            padding: { top: 200, bottom: 180, left: 60, right: 60 },
            duration: 800,
            maxZoom: 15
          });
        }
      }

      if (cmd.type === 'CLEAR_BUSES') {
        clearBusMarkers();
        clearBusStopMarkers();
      }
>>>>>>> Stashed changes
    };
  </script>
</body>
</html>
`;

const MapScreen = forwardRef(function MapScreen(
  { onNavigationChange, userCoords, isDemoMode, onQuickAddTrip, onOpenBusKeypad, onClearAllOverlays },
  ref
) {
  const webViewRef = useRef(null);
<<<<<<< Updated upstream
  const { events } = useAppStore();
=======
  const { events, voiceEnabled, voiceVolume } = useAppStore();
>>>>>>> Stashed changes

  const [isMapReady, setIsMapReady] = useState(false);
  const [mapLoadError, setMapLoadError] = useState(false);
  const [is3D, setIs3D] = useState(true);
  const [hasActiveBusOverlay, setHasActiveBusOverlay] = useState(false);
  const [navTarget, setNavTarget] = useState(null);
<<<<<<< Updated upstream
  const [travelMode, setTravelMode] = useState('walk'); // 'walk' | 'drive'
  const pendingCmdRef = useRef(null);
=======
  const [travelMode, setTravelMode] = useState('walk');

  const [routesByMode, setRoutesByMode] = useState({ walk: null, drive: null });
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [stepRemainingDist, setStepRemainingDist] = useState(null);
  const [remainingDuration, setRemainingDuration] = useState(null);
  const [remainingDistance, setRemainingDistance] = useState(null);

  const pendingCmdsRef = useRef([]);
  const hasInitialCenteredRef = useRef(false);
  const prevDemoRef = useRef(Boolean(isDemoMode));
  const reroutingRef = useRef(false);

  const navStateRef = useRef({
    navTarget: null,
    travelMode: 'walk',
    routesByMode: { walk: null, drive: null },
    currentStepIdx: 0,
    voiceEnabled: true,
    voiceVolume: 0.85,
  });
  navStateRef.current = {
    navTarget,
    travelMode,
    routesByMode,
    currentStepIdx,
    voiceEnabled,
    voiceVolume,
  };

  const currentUserPos = useMemo(() => {
    if (
      userCoords &&
      Number.isFinite(userCoords.latitude) &&
      Number.isFinite(userCoords.longitude)
    ) {
      return { lat: userCoords.latitude, lng: userCoords.longitude };
    }
    return FALLBACK_USER_POS;
  }, [userCoords]);
>>>>>>> Stashed changes

  const sendToMap = (cmdObj) => {
    const js = `window.handleRNCommand && window.handleRNCommand(${JSON.stringify(
      cmdObj
    )}); true;`;
    if (isMapReady && webViewRef.current) {
      webViewRef.current.injectJavaScript(js);
    } else {
      pendingCmdRef.current = cmdObj;
    }
  };

<<<<<<< Updated upstream
  useEffect(() => {
    if (isMapReady && events?.length > 0) {
      sendToMap({ type: 'SET_EVENTS', events });
    }
  }, [isMapReady, events]);

  // 計算走路與開車兩種預估時間與抵達時刻
  const etaInfo = useMemo(() => {
    if (!navTarget) return null;
    const distKm = calcRouteDistanceKm(
      CURRENT_USER_POS.lat,
      CURRENT_USER_POS.lng,
      navTarget.lat,
      navTarget.lng
=======
  const fetchRealRoadRoute = async (origin, dest, mode) => {
    const profile = mode === 'walk' ? 'walking' : 'driving';
    try {
      const url =
        `https://api.mapbox.com/directions/v5/mapbox/${profile}/` +
        `${origin.lng},${origin.lat};${dest.lng},${dest.lat}` +
        `?steps=true&geometries=geojson&language=zh-Hant&access_token=${MAPBOX_TOKEN}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data?.routes?.length > 0) {
        const rt = data.routes[0];
        return {
          geometry: rt.geometry,
          distance: rt.distance,
          duration: rt.duration,
          steps: (rt.legs?.[0]?.steps || []).map((s) => ({
            instruction: s.maneuver?.instruction || '沿目前道路前進',
            distance: s.distance || 0,
            duration: s.duration || 0,
            type: s.maneuver?.type || '',
            modifier: s.maneuver?.modifier || 'straight',
            location: s.maneuver?.location || [dest.lng, dest.lat],
          })),
        };
      }
    } catch (_) {}

    const meters = Math.max(120, metersBetween(origin.lat, origin.lng, dest.lat, dest.lng) * 1.25);
    const speedMps = mode === 'walk' ? 1.25 : 6.8;
    return {
      geometry: {
        type: 'LineString',
        coordinates: [
          [origin.lng, origin.lat],
          [dest.lng, dest.lat],
        ],
      },
      distance: meters,
      duration: meters / speedMps,
      steps: [
        {
          instruction: `前往 ${dest.title || '目的地'}`,
          distance: meters,
          duration: meters / speedMps,
          type: 'depart',
          modifier: 'straight',
          location: [dest.lng, dest.lat],
        },
      ],
    };
  };

  const handleExitNav = () => {
    setNavTarget(null);
    setRoutesByMode({ walk: null, drive: null });
    setCurrentStepIdx(0);
    setStepRemainingDist(null);
    setRemainingDuration(null);
    setRemainingDistance(null);
    onNavigationChange?.(false);
    sendToMap({ type: 'CLEAR_ROUTE' });
  };

  const updateDynamicProgress = async (pos) => {
    const {
      navTarget: target,
      travelMode: mode,
      routesByMode: routes,
      currentStepIdx: stepIdx,
      voiceEnabled: vOn,
      voiceVolume: vVol,
    } = navStateRef.current;

    const activeRoute = routes?.[mode];
    if (!activeRoute?.steps?.length || !target) return;
    const steps = activeRoute.steps;

    let nearestIdx = stepIdx;
    let minStepDist = Infinity;
    for (let i = stepIdx; i < steps.length; i++) {
      const [sLng, sLat] = steps[i].location || [target.lng, target.lat];
      const d = metersBetween(pos.lat, pos.lng, sLat, sLng);
      if (d < minStepDist) {
        minStepDist = d;
        nearestIdx = i;
      }
    }

    const activeIdx =
      minStepDist < 28 && nearestIdx + 1 < steps.length ? nearestIdx + 1 : nearestIdx;

    if (activeIdx !== stepIdx) {
      setCurrentStepIdx(activeIdx);
      if (vOn && vVol > 0 && steps[activeIdx]?.instruction) {
        Speech.speak(steps[activeIdx].instruction, { language: 'zh-TW', volume: vVol });
      }
    }

    const nextManeuver = steps[activeIdx + 1]?.location || [target.lng, target.lat];
    const distToNextTurn = Math.min(
      steps[activeIdx].distance || 0,
      metersBetween(pos.lat, pos.lng, nextManeuver[1], nextManeuver[0])
>>>>>>> Stashed changes
    );
    // 走路約 4.5 km/h；市區開車含紅綠燈約 24 km/h
    const walkMins = Math.max(2, Math.round((distKm / 4.5) * 60));
    const driveMins = Math.max(2, Math.round((distKm / 24) * 60 + 2));

<<<<<<< Updated upstream
    return {
      distLabel: distKm < 1 ? `${Math.round(distKm * 1000)} 公尺` : `${distKm.toFixed(1)} 公里`,
      walkMins,
      walkEta: formatArrivalClock(walkMins),
      driveMins,
      driveEta: formatArrivalClock(driveMins),
    };
  }, [navTarget]);
=======
    const stepOrigDist = Math.max(steps[activeIdx].distance || 1, 1);
    const ratio = Math.min(1, Math.max(0, distToNextTurn / stepOrigDist));
    let remDist = distToNextTurn;
    let remDur = (steps[activeIdx].duration || 0) * ratio;

    for (let j = activeIdx + 1; j < steps.length; j++) {
      remDist += steps[j].distance || 0;
      remDur += steps[j].duration || 0;
    }

    setRemainingDistance(remDist);
    setRemainingDuration(remDur);

    const distToGoal = metersBetween(pos.lat, pos.lng, target.lat, target.lng);
    if (distToGoal <= 25) {
      if (vOn && vVol > 0) {
        Speech.speak(`已抵達目的地，${target.title}`, {
          language: 'zh-TW',
          volume: vVol,
        });
      }
      handleExitNav();
      return;
    }

    if (minStepDist > 80 && !reroutingRef.current) {
      reroutingRef.current = true;
      try {
        const fresh = await fetchRealRoadRoute(pos, target, mode);
        setRoutesByMode((prev) => ({ ...prev, [mode]: fresh }));
        setCurrentStepIdx(0);
        setRemainingDuration(fresh.duration);
        setRemainingDistance(fresh.distance);
        setStepRemainingDist(fresh.steps[0]?.distance ?? fresh.distance);
        sendToMap({
          type: 'DRAW_NAV_ROUTE',
          title: target.title,
          originLat: pos.lat,
          originLng: pos.lng,
          lat: target.lat,
          lng: target.lng,
          mode,
          geometry: fresh.geometry,
          fitBounds: false,
        });
      } finally {
        reroutingRef.current = false;
      }
    }
  };

  useEffect(() => {
    if (!isMapReady) return;
    const demoBool = Boolean(isDemoMode);
    const modeChanged = prevDemoRef.current !== demoBool;
    prevDemoRef.current = demoBool;

    const hasRealCoords = Boolean(userCoords);
    const shouldFly = modeChanged || (hasRealCoords && !hasInitialCenteredRef.current);
    if (hasRealCoords && !hasInitialCenteredRef.current) {
      hasInitialCenteredRef.current = true;
    }

    sendToMap({
      type: 'SET_USER_POS',
      lat: currentUserPos.lat,
      lng: currentUserPos.lng,
      isDemo: demoBool,
      shouldFly,
    });

    if (navStateRef.current.navTarget) {
      updateDynamicProgress(currentUserPos);
    }
  }, [isMapReady, currentUserPos.lat, currentUserPos.lng, isDemoMode, userCoords]);

  useEffect(() => {
    if (isMapReady && events?.length > 0) {
      sendToMap({ type: 'SET_EVENTS', events });
    }
  }, [isMapReady, events]);

  const initiateRouteForTarget = async (target, preferredMode = travelMode) => {
    const [walkRt, driveRt] = await Promise.all([
      fetchRealRoadRoute(currentUserPos, target, 'walk'),
      fetchRealRoadRoute(currentUserPos, target, 'drive'),
    ]);
    const nextRoutes = { walk: walkRt, drive: driveRt };
    const chosen = nextRoutes[preferredMode] || walkRt;

    setRoutesByMode(nextRoutes);
    setCurrentStepIdx(0);
    setRemainingDuration(chosen.duration);
    setRemainingDistance(chosen.distance);
    setStepRemainingDist(chosen.steps[0]?.distance ?? chosen.distance);

    sendToMap({
      type: 'DRAW_NAV_ROUTE',
      title: target.title,
      originLat: currentUserPos.lat,
      originLng: currentUserPos.lng,
      lat: target.lat,
      lng: target.lng,
      mode: preferredMode,
      geometry: chosen.geometry,
      fitBounds: true,
    });

    if (voiceEnabled && voiceVolume > 0 && chosen.steps[0]?.instruction) {
      Speech.speak(`開始導航，${chosen.steps[0].instruction}`, {
        language: 'zh-TW',
        volume: voiceVolume,
      });
    }
  };
>>>>>>> Stashed changes

  const handleSwitchMode = (mode) => {
    setTravelMode(mode);
    if (navTarget) {
      sendToMap({
        type: 'START_NAV',
        title: navTarget.title,
        lat: navTarget.lat,
        lng: navTarget.lng,
        mode,
      });
    }
  };

  const handleRecenterUser = () => {
    sendToMap({
      type: 'SET_USER_POS',
      lat: currentUserPos.lat,
      lng: currentUserPos.lng,
      isDemo: Boolean(isDemoMode),
      shouldFly: true,
    });
  };

  const handleToggle3D = () => {
    const next3D = !is3D;
    setIs3D(next3D);
    sendToMap({ type: 'SET_PITCH', pitch: next3D ? 45 : 0 });
  };

  const handleClearOverlays = () => {
    handleExitNav();
    sendToMap({ type: 'CLEAR_BUSES' });
    setHasActiveBusOverlay(false);
    onClearAllOverlays?.();
  };

  useImperativeHandle(ref, () => ({
    flyTo: (lat, lng, zoom = 16) => {
      sendToMap({ type: 'FLY_TO', lat, lng, zoom });
    },

    recenterUser: () => {
      handleRecenterUser();
    },

    startNavigation: (spot) => {
      if (!spot?.lat || !spot?.lng) return;
      const target = {
        title: spot.title || spot.name || '目的地',
        lat: Number(spot.lat),
        lng: Number(spot.lng),
      };
      setNavTarget(target);
      onNavigationChange?.(true);
      sendToMap({
        type: 'START_NAV',
        title: target.title,
        lat: target.lat,
        lng: target.lng,
        mode: travelMode,
      });
    },

    stopNavigation: () => {
      setNavTarget(null);
      onNavigationChange?.(false);
      sendToMap({ type: 'CLEAR_ROUTE' });
    },

    showTripRoute: (stops) => {
      if (!Array.isArray(stops) || stops.length === 0) return;
      setNavTarget(null);
      onNavigationChange?.(false);
      sendToMap({ type: 'SHOW_TRIP_ROUTE', stops });
    },

    clearTripRoute: () => {
      sendToMap({ type: 'CLEAR_ROUTE' });
    },
<<<<<<< Updated upstream
  }));

  const handleExitNav = () => {
    setNavTarget(null);
    onNavigationChange?.(false);
    sendToMap({ type: 'CLEAR_ROUTE' });
  };

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        style={styles.map}
        source={{ html: MAP_HTML }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        onMessage={(event) => {
          try {
            const msg = JSON.parse(event.nativeEvent.data);
            if (msg.type === 'MAP_READY') {
              setIsMapReady(true);
              if (pendingCmdRef.current) {
                const cmd = pendingCmdRef.current;
                pendingCmdRef.current = null;
                webViewRef.current?.injectJavaScript(
                  `window.handleRNCommand && window.handleRNCommand(${JSON.stringify(
                    cmd
                  )}); true;`
                );
=======

    setMeetups: (meetups) => {
      sendToMap({ type: 'SET_MEETUPS', meetups: Array.isArray(meetups) ? meetups : [] });
    },

    setBusStops: (stops, fitBounds = false) => {
      const list = Array.isArray(stops) ? stops : [];
      if (list.length > 0) setHasActiveBusOverlay(true);
      sendToMap({
        type: 'SET_BUS_STOPS',
        stops: list,
        fitBounds,
      });
    },

    setBuses: (routeName, buses, fitBounds = true) => {
      const list = Array.isArray(buses) ? buses : [];
      if (list.length > 0) setHasActiveBusOverlay(true);
      sendToMap({
        type: 'SET_BUSES',
        routeName: routeName || '',
        buses: list,
        fitBounds,
      });
    },

    clearBuses: () => {
      setHasActiveBusOverlay(false);
      sendToMap({ type: 'CLEAR_BUSES' });
    },
  }));

  const activeRoute = routesByMode[travelMode];
  const currentStep = activeRoute?.steps?.[currentStepIdx] || null;
  const activeDistMeters =
    typeof remainingDistance === 'number' ? remainingDistance : activeRoute?.distance ?? 0;
  const activeDurSec =
    typeof remainingDuration === 'number' ? remainingDuration : activeRoute?.duration ?? 0;

  const distLabel =
    activeDistMeters < 1000
      ? `${Math.max(0, Math.round(activeDistMeters))} 公尺`
      : `${(activeDistMeters / 1000).toFixed(1)} 公里`;

  const walkMins = Math.max(
    1,
    Math.round(
      (travelMode === 'walk'
        ? activeDurSec
        : routesByMode.walk?.duration ?? activeDurSec) / 60
    )
  );
  const driveMins = Math.max(
    1,
    Math.round(
      (travelMode === 'drive'
        ? activeDurSec
        : routesByMode.drive?.duration ?? activeDurSec) / 60
    )
  );

  const walkEta = formatArrivalClock(
    travelMode === 'walk' ? activeDurSec : routesByMode.walk?.duration ?? activeDurSec
  );
  const driveEta = formatArrivalClock(
    travelMode === 'drive' ? activeDurSec : routesByMode.drive?.duration ?? activeDurSec
  );

  return (
    <View style={styles.container}>
      {mapLoadError ? (
        <View style={styles.errorFallback}>
          <Ionicons name="cloud-offline-outline" size={36} color="#64748B" />
          <Text style={styles.errorTitle}>3D 地圖圖資載入失敗</Text>
          <Text style={styles.errorSub}>請確認網路連線正常後重新進入地圖頁面</Text>
        </View>
      ) : (
        <WebView
          ref={webViewRef}
          style={styles.map}
          source={{ html: MAP_HTML }}
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          onError={() => setMapLoadError(true)}
          onMessage={(event) => {
            try {
              const msg = JSON.parse(event.nativeEvent.data);
              if (msg.type === 'MAP_ERROR') {
                setMapLoadError(true);
                return;
>>>>>>> Stashed changes
              }
              if (msg.type === 'MAP_READY') {
                setIsMapReady(true);
                if (pendingCmdsRef.current.length > 0) {
                  const queued = [...pendingCmdsRef.current];
                  pendingCmdsRef.current = [];
                  const batchJs = queued
                    .map(
                      (cmd) =>
                        `window.handleRNCommand && window.handleRNCommand(${JSON.stringify(cmd)});`
                    )
                    .join('\n');
                  webViewRef.current?.injectJavaScript(`${batchJs}\ntrue;`);
                }
              }
            } catch (_) {}
          }}
        />
      )}

      {!navTarget && (
        <View style={styles.rightToolColumn}>
          <TouchableOpacity
            style={styles.toolBtn}
            activeOpacity={0.85}
            onPress={handleRecenterUser}
            accessibilityLabel="回到我的定位"
          >
            <Ionicons
              name="locate"
              size={21}
              color={isDemoMode ? '#D97706' : '#2563EB'}
            />
            <Text style={styles.toolBtnLabel}>定位</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toolBtn, is3D && styles.toolBtnActive]}
            activeOpacity={0.85}
            onPress={handleToggle3D}
          >
            <Text style={[styles.toolBtn3DText, is3D && { color: '#FFFFFF' }]}>
              {is3D ? '3D' : '2D'}
            </Text>
            <Text style={[styles.toolBtnLabel, is3D && { color: '#CBD5E1' }]}>
              視角
            </Text>
          </TouchableOpacity>

          {onOpenBusKeypad && (
            <TouchableOpacity
              style={styles.toolBtn}
              activeOpacity={0.85}
              onPress={onOpenBusKeypad}
            >
              <Ionicons name="bus" size={20} color="#0F172A" />
              <Text style={styles.toolBtnLabel}>公車</Text>
            </TouchableOpacity>
          )}

          {onQuickAddTrip && (
            <TouchableOpacity
              style={styles.toolBtn}
              activeOpacity={0.85}
              onPress={onQuickAddTrip}
            >
              <Ionicons name="calendar-outline" size={20} color="#0F172A" />
              <Text style={styles.toolBtnLabel}>行程</Text>
            </TouchableOpacity>
          )}

          {hasActiveBusOverlay && (
            <TouchableOpacity
              style={[styles.toolBtn, { borderColor: '#FCA5A5', backgroundColor: '#FEF2F2' }]}
              activeOpacity={0.85}
              onPress={handleClearOverlays}
            >
              <Ionicons name="close-circle-outline" size={20} color="#DC2626" />
              <Text style={[styles.toolBtnLabel, { color: '#DC2626' }]}>清除</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

<<<<<<< Updated upstream
      {/* 即時導航頂部白色卡片（含走路 / 開車兩種預估抵達時間） */}
      {navTarget && etaInfo && (
=======
      {navTarget && activeRoute && (
>>>>>>> Stashed changes
        <View style={styles.navTopBanner}>
          <View style={styles.navHeaderRow}>
            <View style={styles.navIconBox}>
              <Ionicons name="navigate" size={18} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.navLabel}>
                從小人位置出發 · 距離約 {etaInfo.distLabel}
              </Text>
              <Text style={styles.navTargetName} numberOfLines={1}>
                {navTarget.title}
              </Text>
            </View>
            <TouchableOpacity style={styles.exitNavBtn} onPress={handleExitNav}>
              <Text style={styles.exitNavText}>結束導航</Text>
            </TouchableOpacity>
          </View>

          {/* 走路 vs 開車 雙模式預估抵達時間卡片 */}
          <View style={styles.modeSplitRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.modeCard,
                travelMode === 'walk' && styles.modeCardWalkActive,
              ]}
              onPress={() => handleSwitchMode('walk')}
            >
              <View style={styles.modeCardTop}>
                <Ionicons
                  name="walk"
                  size={16}
                  color={travelMode === 'walk' ? '#059669' : '#64748B'}
                />
                <Text
                  style={[
                    styles.modeTitle,
                    travelMode === 'walk' && { color: '#059669' },
                  ]}
                >
                  走路步行
                </Text>
              </View>
              <Text style={styles.modeDuration}>{etaInfo.walkMins} 分鐘</Text>
              <Text style={styles.modeEtaText}>預計 {etaInfo.walkEta} 抵達</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.modeCard,
                travelMode === 'drive' && styles.modeCardDriveActive,
              ]}
              onPress={() => handleSwitchMode('drive')}
            >
              <View style={styles.modeCardTop}>
                <Ionicons
                  name="car"
                  size={16}
                  color={travelMode === 'drive' ? '#2563EB' : '#64748B'}
                />
                <Text
                  style={[
                    styles.modeTitle,
                    travelMode === 'drive' && { color: '#2563EB' },
                  ]}
                >
                  開車前往
                </Text>
              </View>
              <Text style={styles.modeDuration}>{etaInfo.driveMins} 分鐘</Text>
              <Text style={styles.modeEtaText}>預計 {etaInfo.driveEta} 抵達</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
});

export default MapScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  map: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  rightToolColumn: {
    position: 'absolute',
    right: 14,
    top: Platform.OS === 'android' ? 168 : 182,
    gap: 10,
    zIndex: 25,
  },
  toolBtn: {
    width: 48,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  toolBtnActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  toolBtn3DText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0F172A',
  },
  toolBtnLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
    marginTop: 2,
  },
  errorFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 8,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  errorSub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
  navTopBanner: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 40 : 54,
    left: 14,
    right: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  navHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  navIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#2563EB',
  },
  navTargetName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 1,
  },
  exitNavBtn: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  exitNavText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#DC2626',
  },
  modeSplitRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modeCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  modeCardWalkActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  modeCardDriveActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  modeCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  modeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  modeDuration: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  modeEtaText: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '600',
  },
});