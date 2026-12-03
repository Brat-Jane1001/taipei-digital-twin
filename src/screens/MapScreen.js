/**
 * MapScreen.js - 3D 城市探索地圖（含小人現在位置圖示、走路／開車雙模式預估抵達時間、整日路線繪製）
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
import { useAppStore } from '../store/appStore';

// 預設現在位置（台北車站周邊）
const CURRENT_USER_POS = {
  lat: 25.0478,
  lng: 121.5170,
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
    /* 代表使用者現在位置的小人徽章 */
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

    function clearDynamicLayers() {
      activeMarkers.forEach(m => m.remove());
      activeMarkers = [];
      if (map.getLayer('route-line')) map.removeLayer('route-line');
      if (map.getSource('route-source')) map.removeSource('route-source');
    }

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

      if (cmd.type === 'FLY_TO') {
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
        el.innerText = '📍 ' + (cmd.title || '目的地');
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
    };
  </script>
</body>
</html>
`;

const MapScreen = forwardRef(function MapScreen({ onNavigationChange }, ref) {
  const webViewRef = useRef(null);
  const { events } = useAppStore();

  const [isMapReady, setIsMapReady] = useState(false);
  const [navTarget, setNavTarget] = useState(null);
  const [travelMode, setTravelMode] = useState('walk'); // 'walk' | 'drive'
  const pendingCmdRef = useRef(null);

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
    );
    // 走路約 4.5 km/h；市區開車含紅綠燈約 24 km/h
    const walkMins = Math.max(2, Math.round((distKm / 4.5) * 60));
    const driveMins = Math.max(2, Math.round((distKm / 24) * 60 + 2));

    return {
      distLabel: distKm < 1 ? `${Math.round(distKm * 1000)} 公尺` : `${distKm.toFixed(1)} 公里`,
      walkMins,
      walkEta: formatArrivalClock(walkMins),
      driveMins,
      driveEta: formatArrivalClock(driveMins),
    };
  }, [navTarget]);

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

  useImperativeHandle(ref, () => ({
    flyTo: (lat, lng, zoom = 16) => {
      sendToMap({ type: 'FLY_TO', lat, lng, zoom });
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
              }
            }
          } catch (_) {}
        }}
      />

      {/* 即時導航頂部白色卡片（含走路 / 開車兩種預估抵達時間） */}
      {navTarget && etaInfo && (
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