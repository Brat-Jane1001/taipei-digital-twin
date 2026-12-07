/**
 * MapScreen.js - 3D 城市探索地圖（右側工具列 + 2D/3D 切換 + 公車車輛與站牌點擊彈窗 + 多語系動態導航）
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
import { useAppStore, speakSiriStyle, DEMO_TAIPEI_STATION } from '../store/appStore';
import useUserLocation from '../hooks/useUserLocation';
import BusService from '../services/BusService';

const MAPBOX_TOKEN =
  'pk.eyJ1IjoiY29vbGVzdDEwMDEiLCJhIjoiY21uYmY2cnNpMHRiaDJxcTI4NHRmbnB2MSJ9.wFN8MhodEVQ04Rp17A4V8A';

const FALLBACK_USER_POS = {
  lat: DEMO_TAIPEI_STATION.latitude,
  lng: DEMO_TAIPEI_STATION.longitude,
};

function metersBetween(lat1, lng1, lat2, lng2) {
  const dx = (lng2 - lng1) * 111320 * Math.cos((lat1 * Math.PI) / 180);
  const dy = (lat2 - lat1) * 110540;
  return Math.sqrt(dx * dx + dy * dy);
}

function formatArrivalClock(addSeconds) {
  const arrival = new Date(Date.now() + Math.max(0, addSeconds) * 1000);
  const hh = String(arrival.getHours()).padStart(2, '0');
  const mm = String(arrival.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function getTurnArrow(modifier = 'straight', type = '') {
  if (type === 'arrive') return '🏁';
  const mapChar = {
    left: '↰',
    'sharp left': '↰',
    right: '↱',
    'sharp right': '↱',
    'slight left': '↖',
    'slight right': '↗',
    uturn: '↩',
    straight: '↑',
  };
  return mapChar[modifier] || '↑';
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
      display: flex; align-items: center; gap: 3px;
    }
    .bus-pin.return {
      background: #0EA5E9; color: #FFFFFF;
      box-shadow: 0 2px 6px rgba(14,165,233,0.45);
    }
    .bus-stop-dot {
      width: 14px; height: 14px; border-radius: 50%;
      background: #F59E0B; border: 2.5px solid #FFFFFF;
      box-shadow: 0 2px 5px rgba(15,23,42,0.35);
      cursor: pointer;
    }
    .bus-stop-dot.return {
      background: #0EA5E9;
    }
    .maplibregl-popup-content {
      border-radius: 12px; padding: 8px 10px; font-family: -apple-system, sans-serif;
      box-shadow: 0 4px 12px rgba(15,23,42,0.2);
    }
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
    .user-person-bubble.demo {
      background: #D97706;
      box-shadow: 0 4px 12px rgba(217,119,6,0.45), 0 0 0 6px rgba(217,119,6,0.2);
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
    let currentUserLng = ${FALLBACK_USER_POS.lng};
    let currentUserLat = ${FALLBACK_USER_POS.lat};
    let busStopsVisible = true;

    const map = new maplibregl.Map({
      container: 'map',
      style: 'https://tiles.openfreemap.org/styles/positron',
      center: [currentUserLng, currentUserLat],
      zoom: 15.3,
      pitch: 58,
      bearing: -15,
      attributionControl: false
    });

    let userMarker = null;
    let userBubbleEl = null;
    let userTagEl = null;
    let searchMarker = null;
    let activeMarkers = [];
    let eventMarkers = [];
    let meetupMarkers = [];
    let busMarkers = [];
    let busStopMarkers = [];

    function clearDynamicLayers() {
      activeMarkers.forEach(m => m.remove());
      activeMarkers = [];
      if (map.getLayer('route-line')) map.removeLayer('route-line');
      if (map.getLayer('route-casing')) map.removeLayer('route-casing');
      if (map.getSource('route-source')) map.removeSource('route-source');
    }

    function clearBusMarkers() {
      busMarkers.forEach(m => m.remove());
      busMarkers = [];
    }

    function clearBusStopMarkers() {
      busStopMarkers.forEach(m => m.remove());
      busStopMarkers = [];
    }

    function escapeHtml(str) {
      return String(str || '').replace(/[&<>"']/g, s => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[s]));
    }

    map.on('load', () => {
      const userEl = document.createElement('div');
      userEl.className = 'user-person-wrap';
      userEl.innerHTML = \`
        <div class="user-person-bubble" id="user-bubble">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="5.5" r="3.2" fill="#FFFFFF"/>
            <path d="M12 10.5C9.2 10.5 7 12.2 7 14.5V17.5H9.2V22H14.8V17.5H17V14.5C17 12.2 14.8 10.5 12 10.5Z" fill="#FFFFFF"/>
          </svg>
        </div>
        <div class="user-person-tag" id="user-tag">我現在位置</div>
      \`;
      userBubbleEl = userEl.querySelector('#user-bubble');
      userTagEl = userEl.querySelector('#user-tag');

      userMarker = new maplibregl.Marker({ element: userEl, anchor: 'bottom' })
        .setLngLat([currentUserLng, currentUserLat])
        .addTo(map);

      const layers = map.getStyle().layers;
      let labelLayerId;
      for (let i = 0; i < layers.length; i++) {
        if (layers[i].type === 'symbol' && layers[i].layout && layers[i].layout['text-field']) {
          labelLayerId = layers[i].id;
          break;
        }
      }
      const sources = map.getStyle().sources || {};
   const vecSourceId = Object.keys(sources).find(k => sources[k] && sources[k].type === 'vector');
    if (vecSourceId) {
      map.addLayer({
        id: '3d-buildings',
        source: vecSourceId,
        'source-layer': 'building',
        type: 'fill-extrusion',
        minzoom: 13.5,
        paint: {
          'fill-extrusion-color': [
            'interpolate', ['linear'],
            ['coalesce', ['get', 'render_height'], ['get', 'height'], 18],
            0, '#E2E8F0',
            40, '#CBD5E1',
            120, '#93C5FD',
            300, '#60A5FA'
          ],
          'fill-extrusion-height': [
            'interpolate', ['linear'], ['zoom'],
            13.5, 0,
            14.2, ['coalesce', ['get', 'render_height'], ['get', 'height'], 18]
          ],
          'fill-extrusion-base': [
            'interpolate', ['linear'], ['zoom'],
            13.5, 0,
            14.2, ['coalesce', ['get', 'render_min_height'], ['get', 'min_height'], 0]
          ],
          'fill-extrusion-opacity': 0.82,
          'fill-extrusion-vertical-gradient': true
        }
      }, labelLayerId);
    }

      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_READY' }));
    });

    window.handleRNCommand = function(cmd) {
      if (!cmd || !cmd.type) return;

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
            zoom: cmd.zoom || 15.5,
            pitch: typeof cmd.pitch === 'number' ? cmd.pitch : map.getPitch(),
            duration: 850
          });
        }
      }

      if (cmd.type === 'SET_PITCH') {
        map.easeTo({
          pitch: Number(cmd.pitch || 0),
          bearing: Number(cmd.pitch || 0) > 0 ? -12 : 0,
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
          el.innerText = '📍 ' + cmd.label;
          searchMarker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
            .setLngLat([Number(cmd.lng), Number(cmd.lat)])
            .addTo(map);
        }
        map.flyTo({
          center: [Number(cmd.lng), Number(cmd.lat)],
          zoom: cmd.zoom || 16,
          pitch: map.getPitch(),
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
          el.innerText = '#' + (idx + 1) + ' ' + s.name;
          const marker = new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).addTo(map);
          activeMarkers.push(marker);
        });

        if (stops.length >= 2) {
          map.fitBounds(bounds, { padding: { top: 190, bottom: 170, left: 60, right: 60 }, duration: 800 });
        } else {
          map.flyTo({ center: coords[0], zoom: 15.5, duration: 700 });
        }
      }

      if (cmd.type === 'DRAW_NAV_ROUTE') {
        clearDynamicLayers();
        const sLng = cmd.originLng != null ? Number(cmd.originLng) : currentUserLng;
        const sLat = cmd.originLat != null ? Number(cmd.originLat) : currentUserLat;
        const tLng = Number(cmd.lng);
        const tLat = Number(cmd.lat);
        const isWalk = cmd.mode === 'walk';
        const geometry = cmd.geometry || {
          type: 'LineString',
          coordinates: [[sLng, sLat], [tLng, tLat]]
        };

        map.addSource('route-source', {
          type: 'geojson',
          data: { type: 'Feature', geometry }
        });
        map.addLayer({
          id: 'route-casing',
          type: 'line',
          source: 'route-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': '#FFFFFF', 'line-width': 10, 'line-opacity': 0.9 }
        });
        map.addLayer({
          id: 'route-line',
          type: 'line',
          source: 'route-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: isWalk
            ? { 'line-color': '#059669', 'line-width': 6, 'line-dasharray': [1.6, 1.4] }
            : { 'line-color': '#2563EB', 'line-width': 6 }
        });

        const el = document.createElement('div');
        el.className = 'nav-pin';
        el.innerText = '🏁 ' + (cmd.title || '目的地');
        const marker = new maplibregl.Marker({ element: el }).setLngLat([tLng, tLat]).addTo(map);
        activeMarkers.push(marker);

        if (cmd.fitBounds) {
          const bounds = new maplibregl.LngLatBounds();
          (geometry.coordinates || [[sLng, sLat], [tLng, tLat]]).forEach(c => bounds.extend(c));
          map.fitBounds(bounds, { padding: { top: 230, bottom: 160, left: 56, right: 56 }, duration: 800 });
        }
      }

      if (cmd.type === 'CLEAR_ROUTE') {
        clearDynamicLayers();
      }

      if (cmd.type === 'CLEAR_ALL_OVERLAYS') {
        clearDynamicLayers();
        clearBusMarkers();
        clearBusStopMarkers();
        if (searchMarker) {
          searchMarker.remove();
          searchMarker = null;
        }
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

      if (cmd.type === 'SET_MEETUPS') {
        meetupMarkers.forEach(m => m.remove());
        meetupMarkers = [];
        (cmd.meetups || []).forEach(mt => {
          if (!mt.lat || !mt.lng) return;
          const el = document.createElement('div');
          el.className = 'meetup-pin';
          el.innerText = '👥 ' + (mt.title || '社群活動') + ' (' + (mt.member_count || 1) + '/' + (mt.max_people || 6) + ')';
          const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
            .setLngLat([Number(mt.lng), Number(mt.lat)])
            .addTo(map);
          meetupMarkers.push(marker);
        });
      }

      if (cmd.type === 'SET_BUSES') {
        clearBusMarkers();
        const routeName = cmd.routeName || '';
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
          const heading = Number.isFinite(Number(b.azimuth)) ? Number(b.azimuth) : 0;
          el.innerHTML = '<span>🚌 ' + escapeHtml(routeName) + ' (' + dirText + ') ' + escapeHtml(b.id || '') + '</span>' +
            '<span style="display:inline-block;transform:rotate(' + heading + 'deg);font-size:10px;">▲</span>';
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

      if (cmd.type === 'SET_BUS_STOPS') {
        clearBusStopMarkers();
        const routeName = cmd.routeName || '';
        const list = cmd.stops || [];
        if (list.length === 0) return;

        const bounds = new maplibregl.LngLatBounds();
        let validCount = 0;

        list.forEach(s => {
          const sLat = Number(s.lat);
          const sLng = Number(s.lng);
          if (!Number.isFinite(sLat) || !Number.isFinite(sLng)) return;
          validCount++;
          bounds.extend([sLng, sLat]);

          const el = document.createElement('div');
          el.className = s.d === 1 ? 'bus-stop-dot return' : 'bus-stop-dot';
          el.style.display = busStopsVisible ? 'block' : 'none';

          const dirLabel = s.d === 1 ? '返程' : '去程';
          const titleLine = routeName ? ('[' + escapeHtml(routeName) + ' ' + dirLabel + '] ' + escapeHtml(s.name)) : escapeHtml(s.name);
          const popupHtml =
            '<div style="font-size:12.5px;font-weight:800;color:#0F172A;margin-bottom:2px;">' + titleLine + '</div>' +
            '<div style="font-size:12px;font-weight:700;color:#2563EB;">⏱ ' + escapeHtml(s.eta || '查詢中') + '</div>';

          const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
            .setLngLat([sLng, sLat])
            .setPopup(new maplibregl.Popup({ offset: 10 }).setHTML(popupHtml))
            .addTo(map);
          busStopMarkers.push(marker);
        });

        if (cmd.fitBounds && validCount > 0) {
          map.fitBounds(bounds, {
            padding: { top: 200, bottom: 180, left: 60, right: 60 },
            duration: 800,
            maxZoom: 15
          });
        }
      }

      if (cmd.type === 'TOGGLE_BUS_STOPS') {
        busStopsVisible = Boolean(cmd.visible);
        busStopMarkers.forEach(m => {
          const el = m.getElement();
          if (el) el.style.display = busStopsVisible ? 'block' : 'none';
        });
      }

      if (cmd.type === 'CLEAR_BUSES') {
        clearBusMarkers();
        clearBusStopMarkers();
      }
    };
  </script>
</body>
</html>
`;

const MapScreen = forwardRef(function MapScreen({ onNavigationChange, onClearMap }, ref) {
  const webViewRef = useRef(null);
  const { events, voiceEnabled, voiceVolume, language } = useAppStore();
  const { coords, isDemo } = useUserLocation();

  const [isMapReady, setIsMapReady] = useState(false);
  const [navTarget, setNavTarget] = useState(null);
  const [travelMode, setTravelMode] = useState('walk');
  const [is3D, setIs3D] = useState(true);
  const [showBusStops, setShowBusStops] = useState(true);
  const [hasLoadedBusStops, setHasLoadedBusStops] = useState(false);

  const [routesByMode, setRoutesByMode] = useState({ walk: null, drive: null });
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [stepRemainingDist, setStepRemainingDist] = useState(null);
  const [remainingDuration, setRemainingDuration] = useState(null);
  const [remainingDistance, setRemainingDistance] = useState(null);

  const pendingCmdsRef = useRef([]);
  const hasInitialCenteredRef = useRef(false);
  const prevDemoRef = useRef(isDemo);
  const reroutingRef = useRef(false);

  const currentUserPos = useMemo(() => {
    if (coords && Number.isFinite(coords.latitude) && Number.isFinite(coords.longitude)) {
      return { lat: coords.latitude, lng: coords.longitude };
    }
    return FALLBACK_USER_POS;
  }, [coords]);

  const sendToMap = (cmdObj) => {
    const js = `window.handleRNCommand && window.handleRNCommand(${JSON.stringify(
      cmdObj
    )}); true;`;
    if (isMapReady && webViewRef.current) {
      webViewRef.current.injectJavaScript(js);
    } else {
      pendingCmdsRef.current.push(cmdObj);
    }
  };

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

  useEffect(() => {
    if (!isMapReady) return;
    const modeChanged = prevDemoRef.current !== isDemo;
    prevDemoRef.current = isDemo;

    const hasRealCoords = Boolean(coords);
    const shouldFly = modeChanged || (hasRealCoords && !hasInitialCenteredRef.current);
    if (hasRealCoords && !hasInitialCenteredRef.current) {
      hasInitialCenteredRef.current = true;
    }

    sendToMap({
      type: 'SET_USER_POS',
      lat: currentUserPos.lat,
      lng: currentUserPos.lng,
      isDemo: Boolean(isDemo),
      shouldFly,
    });

    if (navTarget && routesByMode[travelMode]) {
      updateDynamicProgress(currentUserPos, routesByMode[travelMode]);
    }
  }, [isMapReady, currentUserPos.lat, currentUserPos.lng, isDemo, coords]);

  useEffect(() => {
    if (isMapReady && events?.length > 0) {
      sendToMap({ type: 'SET_EVENTS', events });
    }
  }, [isMapReady, events]);

  const updateDynamicProgress = async (pos, activeRoute) => {
    if (!activeRoute?.steps?.length || !navTarget) return;
    const steps = activeRoute.steps;

    let nearestIdx = currentStepIdx;
    let minStepDist = Infinity;
    for (let i = currentStepIdx; i < steps.length; i++) {
      const [sLng, sLat] = steps[i].location || [navTarget.lng, navTarget.lat];
      const d = metersBetween(pos.lat, pos.lng, sLat, sLng);
      if (d < minStepDist) {
        minStepDist = d;
        nearestIdx = i;
      }
    }

    const activeIdx =
      minStepDist < 28 && nearestIdx + 1 < steps.length ? nearestIdx + 1 : nearestIdx;

    if (activeIdx !== currentStepIdx) {
      setCurrentStepIdx(activeIdx);
      if (voiceEnabled && voiceVolume > 0 && steps[activeIdx]?.instruction) {
        speakSiriStyle(steps[activeIdx].instruction, { language, volume: voiceVolume });
      }
    }

    const nextManeuver = steps[activeIdx + 1]?.location || [navTarget.lng, navTarget.lat];
    const distToNextTurn = Math.min(
      steps[activeIdx].distance || 0,
      metersBetween(pos.lat, pos.lng, nextManeuver[1], nextManeuver[0])
    );
    setStepRemainingDist(distToNextTurn);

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

    const distToGoal = metersBetween(pos.lat, pos.lng, navTarget.lat, navTarget.lng);
    if (distToGoal <= 25) {
      if (voiceEnabled && voiceVolume > 0) {
        speakSiriStyle(`已抵達目的地，${navTarget.title}`, { language, volume: voiceVolume });
      }
      handleExitNav();
      return;
    }

    if (minStepDist > 80 && !reroutingRef.current) {
      reroutingRef.current = true;
      try {
        const fresh = await fetchRealRoadRoute(pos, navTarget, travelMode);
        setRoutesByMode((prev) => ({ ...prev, [travelMode]: fresh }));
        setCurrentStepIdx(0);
        setRemainingDuration(fresh.duration);
        setRemainingDistance(fresh.distance);
        setStepRemainingDist(fresh.steps[0]?.distance ?? fresh.distance);
        sendToMap({
          type: 'DRAW_NAV_ROUTE',
          title: navTarget.title,
          originLat: pos.lat,
          originLng: pos.lng,
          lat: navTarget.lat,
          lng: navTarget.lng,
          mode: travelMode,
          geometry: fresh.geometry,
          fitBounds: false,
        });
      } finally {
        reroutingRef.current = false;
      }
    }
  };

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
      speakSiriStyle(`開始導航，${chosen.steps[0].instruction}`, {
        language,
        volume: voiceVolume,
      });
    }
  };

  const handleSwitchMode = (mode) => {
    setTravelMode(mode);
    const chosen = routesByMode[mode];
    if (navTarget && chosen) {
      setCurrentStepIdx(0);
      setRemainingDuration(chosen.duration);
      setRemainingDistance(chosen.distance);
      setStepRemainingDist(chosen.steps[0]?.distance ?? chosen.distance);
      sendToMap({
        type: 'DRAW_NAV_ROUTE',
        title: navTarget.title,
        originLat: currentUserPos.lat,
        originLng: currentUserPos.lng,
        lat: navTarget.lat,
        lng: navTarget.lng,
        mode,
        geometry: chosen.geometry,
        fitBounds: true,
      });
    }
  };

  // 右側懸浮工具列動作
  const handleRecenter = () => {
    sendToMap({
      type: 'SET_USER_POS',
      lat: currentUserPos.lat,
      lng: currentUserPos.lng,
      isDemo: Boolean(isDemo),
      shouldFly: true,
      zoom: 15.8,
      pitch: is3D ? 55 : 0,
    });
  };

  const handleToggle3D = () => {
    const next3D = !is3D;
    setIs3D(next3D);
    sendToMap({ type: 'SET_PITCH', pitch: next3D ? 60 : 0 });
  };

  const handleToggleBusStops = async () => {
    if (!hasLoadedBusStops) {
      try {
        const nearbyStops = await BusService.getNearbyStops(
          currentUserPos.lat,
          currentUserPos.lng,
          500,
          15
        );
        if (nearbyStops.length > 0) {
          setShowBusStops(true);
          setHasLoadedBusStops(true);
          sendToMap({ type: 'TOGGLE_BUS_STOPS', visible: true });
          sendToMap({ type: 'SET_BUS_STOPS', routeName: '周邊站牌', stops: nearbyStops, fitBounds: false });
          return;
        }
      } catch (_) {}
    }

    const nextVisible = !showBusStops;
    setShowBusStops(nextVisible);
    sendToMap({ type: 'TOGGLE_BUS_STOPS', visible: nextVisible });
  };

  const handleClearOverlays = () => {
    if (navTarget) handleExitNav();
    setHasLoadedBusStops(false);
    sendToMap({ type: 'CLEAR_ALL_OVERLAYS' });
    onClearMap?.();
  };

  useImperativeHandle(ref, () => ({
    flyTo: (lat, lng, zoom = 16, label = '') => {
      sendToMap({ type: 'FLY_TO', lat, lng, zoom, label });
    },

    recenter: handleRecenter,

    startNavigation: (spot) => {
      if (!spot?.lat || !spot?.lng) return;
      const target = {
        title: spot.title || spot.name || '目的地',
        lat: Number(spot.lat),
        lng: Number(spot.lng),
      };
      setNavTarget(target);
      onNavigationChange?.(true);
      initiateRouteForTarget(target, travelMode);
    },

    stopNavigation: () => {
      handleExitNav();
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

    setMeetups: (meetups) => {
      sendToMap({ type: 'SET_MEETUPS', meetups: Array.isArray(meetups) ? meetups : [] });
    },

    setBuses: (routeName, buses, fitBounds = true) => {
      sendToMap({
        type: 'SET_BUSES',
        routeName: routeName || '',
        buses: Array.isArray(buses) ? buses : [],
        fitBounds,
      });
    },

    setBusStops: (routeName, stops, fitBounds = false) => {
      const list = Array.isArray(stops) ? stops : [];
      setHasLoadedBusStops(list.length > 0);
      setShowBusStops(true);
      sendToMap({ type: 'TOGGLE_BUS_STOPS', visible: true });
      sendToMap({
        type: 'SET_BUS_STOPS',
        routeName: routeName || '',
        stops: list,
        fitBounds,
      });
    },

    clearBuses: () => {
      setHasLoadedBusStops(false);
      sendToMap({ type: 'CLEAR_BUSES' });
    },
  }));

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

      {/* 右側常駐懸浮地圖工具列 */}
      <View
        style={[
          styles.rightToolbar,
          { top: navTarget ? (Platform.OS === 'android' ? 215 : 230) : (Platform.OS === 'android' ? 148 : 162) },
        ]}
      >
        <TouchableOpacity
          style={styles.toolBtn}
          activeOpacity={0.85}
          onPress={handleRecenter}
          accessibilityLabel="回到目前定位"
        >
          <Ionicons name="locate" size={20} color={isDemo ? '#D97706' : '#2563EB'} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toolBtn, is3D && styles.toolBtnActive]}
          activeOpacity={0.85}
          onPress={handleToggle3D}
          accessibilityLabel="切換2D或3D建築視角"
        >
          <Text style={[styles.toolBtnText, is3D && styles.toolBtnTextActive]}>
            {is3D ? '3D' : '2D'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toolBtn, showBusStops && hasLoadedBusStops && styles.toolBtnActive]}
          activeOpacity={0.85}
          onPress={handleToggleBusStops}
          accessibilityLabel="切換公車站牌圖層"
        >
          <Ionicons
            name="bus-outline"
            size={19}
            color={showBusStops && hasLoadedBusStops ? '#FFFFFF' : '#0F172A'}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.toolBtn}
          activeOpacity={0.85}
          onPress={handleClearOverlays}
          accessibilityLabel="清除地圖路線與公車"
        >
          <Ionicons name="trash-outline" size={18} color="#DC2626" />
        </TouchableOpacity>
      </View>

      {/* 即時導航頂部卡片 */}
      {navTarget && activeRoute && (
        <View style={styles.navTopBanner}>
          <View style={styles.navHeaderRow}>
            <View style={styles.navIconBox}>
              <Text style={styles.turnArrowText}>
                {getTurnArrow(currentStep?.modifier, currentStep?.type)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.navLabel}>
                {typeof stepRemainingDist === 'number'
                  ? `${Math.max(0, Math.round(stepRemainingDist))} 公尺後`
                  : '即時導航中'}{' '}
                · 剩餘 {distLabel}
              </Text>
              <Text style={styles.navTargetName} numberOfLines={1}>
                {currentStep?.instruction || navTarget.title}
              </Text>
            </View>
            <TouchableOpacity style={styles.exitNavBtn} onPress={handleExitNav}>
              <Text style={styles.exitNavText}>結束導航</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.modeSplitRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.modeCard, travelMode === 'walk' && styles.modeCardWalkActive]}
              onPress={() => handleSwitchMode('walk')}
            >
              <View style={styles.modeCardTop}>
                <Ionicons
                  name="walk"
                  size={16}
                  color={travelMode === 'walk' ? '#059669' : '#64748B'}
                />
                <Text style={[styles.modeTitle, travelMode === 'walk' && { color: '#059669' }]}>
                  走路步行
                </Text>
              </View>
              <Text style={styles.modeDuration}>{walkMins} 分鐘</Text>
              <Text style={styles.modeEtaText}>預計 {walkEta} 抵達</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.modeCard, travelMode === 'drive' && styles.modeCardDriveActive]}
              onPress={() => handleSwitchMode('drive')}
            >
              <View style={styles.modeCardTop}>
                <Ionicons
                  name="car"
                  size={16}
                  color={travelMode === 'drive' ? '#2563EB' : '#64748B'}
                />
                <Text style={[styles.modeTitle, travelMode === 'drive' && { color: '#2563EB' }]}>
                  開車前往
                </Text>
              </View>
              <Text style={styles.modeDuration}>{driveMins} 分鐘</Text>
              <Text style={styles.modeEtaText}>預計 {driveEta} 抵達</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
});

export default MapScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  map: { flex: 1, backgroundColor: 'transparent' },
  rightToolbar: {
    position: 'absolute',
    right: 14,
    zIndex: 9,
    gap: 10,
  },
  toolBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
  },
  toolBtnActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  toolBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
  },
  toolBtnTextActive: {
    color: '#FFFFFF',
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
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  turnArrowText: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  navLabel: { fontSize: 11.5, fontWeight: '700', color: '#2563EB' },
  navTargetName: { fontSize: 15, fontWeight: '800', color: '#0F172A', marginTop: 1 },
  exitNavBtn: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  exitNavText: { fontSize: 12, fontWeight: '800', color: '#DC2626' },
  modeSplitRow: { flexDirection: 'row', gap: 10 },
  modeCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  modeCardWalkActive: { backgroundColor: '#ECFDF5', borderColor: '#10B981' },
  modeCardDriveActive: { backgroundColor: '#EFF6FF', borderColor: '#2563EB' },
  modeCardTop: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 },
  modeTitle: { fontSize: 12, fontWeight: '700', color: '#475569' },
  modeDuration: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  modeEtaText: { fontSize: 11.5, color: '#64748B', marginTop: 2, fontWeight: '600' },
});