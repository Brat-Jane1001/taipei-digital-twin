/**
 * MapScreen.js - 最終完整版
 *
 * 功能：
 * 1. Mapbox 3D 台北地圖，自由拖曳
 * 2. DOGE 小人（🐕）= 真實 GPS 位置
 * 3. 定位按鈕 → 飛回自己位置
 * 4. 公車：進入頁面/回到主畫面時抓一次靜態位置（不做移動動畫）
 * 5. 公車站牌（橘點，Nearby API）
 * 6. 捷運站（各線顏色）
 * 7. 活動標記（從後端 API 拿資料）
 * 8. Apple Maps 風格導航：
 *    - 頂部：大字距離 + 明確轉彎箭頭 SVG + 路名
 *    - 底部：抵達時間 / 分鐘 / 公里 + 結束按鈕
 *    - 導航失敗自動 fallback 到 driving 模式
 * 9. Tinder 滑卡活動推薦
 * 10. 地理圍欄：走近活動觸發提示
 */

import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  SafeAreaView,
  Platform,
  AppState,
} from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import * as Speech from 'expo-speech';

import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';

import SwipeCards from '../components/SwipeCards';
import HistoricalEventCard from '../components/HistoricalEventCard';
import VoiceGuide from '../components/VoiceGuide';
import GeofenceAlert from '../components/GeofenceAlert';
import SettingsModal from '../components/SettingsModal';

import EventService from '../services/EventService';
import BusService from '../services/BusService';
import LocationService from '../services/LocationService';
import { useAppStore } from '../store/appStore';

const { width, height } = Dimensions.get('window');

// ===== 填入你的 Token =====
const MAPBOX_TOKEN      = 'pk.eyJ1IjoiY29vbGVzdDEwMDEiLCJhIjoiY21uYmY2cnNpMHRiaDJxcTI4NHRmbnB2MSJ9.wFN8MhodEVQ04Rp17A4V8A';
const TDX_CLIENT_ID     = 'S11255032-8872eaaa-4683-4455';
const TDX_CLIENT_SECRET = 'd326d04e-c017-494d-bb7b-cea593b68eba';
const GEOFENCE_RADIUS_KM = 0.1;

// ===== 捷運站靜態資料 =====
const MRT_STATIONS = [
  { id:'BL11', name:'Ximen',               nameZh:'西門',      lat:25.0423, lng:121.5076, line:'BL', color:'#0070BD' },
  { id:'BL12', name:'Longshan Temple',     nameZh:'龍山寺',    lat:25.0366, lng:121.4997, line:'BL', color:'#0070BD' },
  { id:'BL10', name:'Taipei Main Station', nameZh:'台北車站',  lat:25.0478, lng:121.5170, line:'BL', color:'#0070BD' },
  { id:'BL07', name:'Zhongxiao Xinsheng', nameZh:'忠孝新生',  lat:25.0424, lng:121.5330, line:'BL', color:'#0070BD' },
  { id:'BL08', name:'Zhongxiao Dunhua',   nameZh:'忠孝敦化',  lat:25.0418, lng:121.5510, line:'BL', color:'#0070BD' },
  { id:'BL06', name:'Zhongxiao Fuxing',   nameZh:'忠孝復興',  lat:25.0418, lng:121.5449, line:'BL', color:'#0070BD' },
  { id:'R10',  name:'Taipei Main Station', nameZh:'台北車站',  lat:25.0479, lng:121.5168, line:'R',  color:'#E3121A' },
  { id:'R11',  name:'Zhongshan',           nameZh:'中山',      lat:25.0631, lng:121.5203, line:'R',  color:'#E3121A' },
  { id:'R09',  name:'CKS Memorial Hall',   nameZh:'中正紀念堂',lat:25.0336, lng:121.5200, line:'R',  color:'#E3121A' },
  { id:'R08',  name:'Guting',              nameZh:'古亭',      lat:25.0260, lng:121.5293, line:'R',  color:'#E3121A' },
  { id:'G15',  name:'Guting',              nameZh:'古亭',      lat:25.0253, lng:121.5313, line:'G',  color:'#008659' },
  { id:'G16',  name:'Zhongzheng Jr High',  nameZh:'中正國中',  lat:25.0342, lng:121.5386, line:'G',  color:'#008659' },
  { id:'O11',  name:'Zhongyi',             nameZh:'忠義',      lat:25.0483, lng:121.5047, line:'O',  color:'#F8A81E' },
  { id:'O12',  name:'Longshan Temple',     nameZh:'龍山寺',    lat:25.0358, lng:121.4993, line:'O',  color:'#F8A81E' },
];

// ============================================================
// Apple Maps 風格頂部轉彎 Banner
// ============================================================
function TopNavBanner({ step, nextStep, slideAnim }) {
  if (!step) return null;

  const dist = step.distance < 1000
    ? `${Math.round(step.distance)}`
    : `${(step.distance / 1000).toFixed(1)}`;
  const unit = step.distance < 1000 ? '公尺' : '公里';

  const getStreetName = (instr = '') => {
    const patterns = [/onto (.+)$/i, /on (.+)$/i, /along (.+)$/i, /toward (.+)$/i];
    for (const p of patterns) {
      const m = instr.match(p);
      if (m) return m[1];
    }
    return instr;
  };

  const ArrowSVG = ({ modifier, type, size = 52 }) => {
    const s = size;
    if (type === 'arrive') {
      return <Text style={{ fontSize: s * 0.65 }}>🏁</Text>;
    }
    if (!modifier || modifier === 'straight') {
      return (
        <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: s, color: 'white', fontWeight: '200', lineHeight: s + 4 }}>↑</Text>
        </View>
      );
    }
    if (modifier === 'left' || modifier === 'sharp left') {
      return (
        <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: s, color: 'white', fontWeight: '200', lineHeight: s + 4 }}>↰</Text>
        </View>
      );
    }
    if (modifier === 'right' || modifier === 'sharp right') {
      return (
        <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: s, color: 'white', fontWeight: '200', lineHeight: s + 4 }}>↱</Text>
        </View>
      );
    }
    if (modifier === 'slight left') {
      return (
        <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: s, color: 'white', fontWeight: '200', lineHeight: s + 4 }}>↖</Text>
        </View>
      );
    }
    if (modifier === 'slight right') {
      return (
        <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: s, color: 'white', fontWeight: '200', lineHeight: s + 4 }}>↗</Text>
        </View>
      );
    }
    if (modifier === 'uturn') {
      return (
        <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: s, color: 'white', fontWeight: '200', lineHeight: s + 4 }}>↩</Text>
        </View>
      );
    }
    return (
      <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: s, color: 'white', fontWeight: '200', lineHeight: s + 4 }}>↑</Text>
      </View>
    );
  };

  const SmallArrow = ({ modifier, type }) => {
    const chars = {
      'left': '↰', 'sharp left': '↰',
      'right': '↱', 'sharp right': '↱',
      'slight left': '↖', 'slight right': '↗',
      'uturn': '↩', 'straight': '↑',
    };
    if (type === 'arrive') return <Text style={{ fontSize: 18, color: '#8E8E93' }}>🏁</Text>;
    return <Text style={{ fontSize: 22, color: '#8E8E93' }}>{chars[modifier] || '↑'}</Text>;
  };

  return (
    <Animated.View style={[nav.topBanner, { transform: [{ translateY: slideAnim }] }]}>
      <SafeAreaView>
        <View style={nav.topRow}>
          <View style={nav.arrowBox}>
            <ArrowSVG modifier={step.modifier} type={step.type} size={50} />
          </View>
          <View style={nav.infoBox}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <Text style={nav.distNum}>{dist}</Text>
              <Text style={nav.distUnit}>{unit}</Text>
            </View>
            <Text style={nav.streetName} numberOfLines={1}>
              {getStreetName(step.instruction)}
            </Text>
          </View>
          {nextStep && (
            <View style={nav.nextBox}>
              <Text style={nav.nextLabel}>接著</Text>
              <SmallArrow modifier={nextStep.modifier} type={nextStep.type} />
            </View>
          )}
        </View>
        <Text style={nav.fullInstr} numberOfLines={1}>
          {step.instruction}
        </Text>
      </SafeAreaView>
    </Animated.View>
  );
}

// ============================================================
// Apple Maps 底部 ETA 條
// ============================================================
function BottomETABar({ route, currentStepIdx, targetEvent, onEndRoute, slideAnim }) {
  if (!route) return null;

  const progress = Math.min((currentStepIdx / Math.max(route.steps?.length - 1, 1)), 1);
  const mins     = Math.round(route.duration / 60);
  const km       = (route.distance / 1000).toFixed(1);
  const now      = new Date();
  const arrival  = new Date(now.getTime() + route.duration * 1000);
  const eta      = arrival.toLocaleTimeString('zh-TW', { hour: 'numeric', minute: '2-digit', hour12: false });

  return (
    <Animated.View style={[nav.bottomBar, { transform: [{ translateY: slideAnim }] }]}>
      <View style={nav.progressTrack}>
        <View style={[nav.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      <View style={nav.bottomRow}>
        <View style={nav.etaBlock}>
          <Text style={nav.etaBig}>{eta}</Text>
          <Text style={nav.etaSub}>抵達</Text>
        </View>
        <View style={nav.etaDivider} />
        <View style={nav.etaBlock}>
          <Text style={nav.etaBig}>{mins}</Text>
          <Text style={nav.etaSub}>分鐘</Text>
        </View>
        <View style={nav.etaDivider} />
        <View style={nav.etaBlock}>
          <Text style={nav.etaBig}>{km}</Text>
          <Text style={nav.etaSub}>公里</Text>
        </View>
        <TouchableOpacity style={nav.endBtn} onPress={onEndRoute}>
          <Text style={nav.endBtnText}>結束</Text>
        </TouchableOpacity>
      </View>

      {targetEvent && (
        <Text style={nav.destName} numberOfLines={1}>
          {targetEvent.tags?.includes('food') ? '🍜 ' :
           targetEvent.tags?.includes('music') ? '🎵 ' :
           targetEvent.tags?.includes('art') ? '🎨 ' : '📍 '}
          {targetEvent.title}
        </Text>
      )}
    </Animated.View>
  );
}

// ============================================================
// 主元件
// ============================================================
export default function MapScreen({ navigation, route }) {
  const webViewRef = useRef(null);

  // GPS
  const [realLocation,    setRealLocation]    = useState(null);
  const [isLocating,      setIsLocating]      = useState(false);
  const [mapReady,        setMapReady]        = useState(false);

  // 導航
  const [navigationRoute,  setNavigationRoute]  = useState(null);
  const [navigationTarget, setNavigationTarget] = useState(null);
  const [isNavigating,     setIsNavigating]     = useState(false);
  const [currentStepIdx,   setCurrentStepIdx]   = useState(0);

  // Apple Maps 動畫
  const topBannerAnim = useRef(new Animated.Value(-200)).current;
  const bottomBarAnim = useRef(new Animated.Value(300)).current;

  // UI
  const [showCards,       setShowCards]       = useState(false);
  const [showEventDetail, setShowEventDetail] = useState(false);
  const [currentEvent,    setCurrentEvent]    = useState(null);
  const [voiceMessage,    setVoiceMessage]    = useState('');
  const [geofenceEvent,   setGeofenceEvent]   = useState(null);
  const [triggeredIds,    setTriggeredIds]    = useState(new Set());
  const [busLoading,      setBusLoading]      = useState(false);

  // TDX Token 快取
  const tdxTokenRef       = useRef(null);
  const tdxTokenExpiryRef = useRef(null);

  const { events, setEvents } = useAppStore();

  // 語音包

  const [settingsVisible, setSettingsVisible] = useState(false);

  // ── 初始化 ───────────────────────────────────────────
  useEffect(() => {
    loadEvents();
    startGPS();
  }, []);

  // ── 地圖就緒後初始化圖層 ─────────────────────────────
  // 1. 活動資料回來時，只更新活動標記（不要去動公車跟站牌）
  useEffect(() => {
    if (!mapReady || !events?.length) return;
    sendToMap('addEventMarkers', { events });
  }, [mapReady, events]);

  // 2. 地圖載入完成後：先抓公車 → 隔 2 秒抓站牌 → 之後每 15 秒更新一次公車
  useEffect(() => {
    if (!mapReady) return;
    let busInterval = null;

    const t1 = setTimeout(() => {
      fetchBuses();
      busInterval = setInterval(() => {
        fetchBuses();
      }, 15000);
    }, 800);

    // 錯開 2.5 秒再抓站牌，避免跟第一波公車撞車被 TDX 擋掉
    const t2 = setTimeout(() => {
      fetchBusStops();
    }, 2500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (busInterval) clearInterval(busInterval);
    };
  }, [mapReady]);

  // 從組隊列表按「View on map」進來：飛到該組隊的位置
  useEffect(() => {
    const f = route?.params?.focus;
    if (!f || !mapReady) return;
    sendToMap('flyTo', { lat: f.lat, lng: f.lng, zoom: 17 });
  }, [route?.params?.focus, mapReady]);

  // ── 追蹤單一路線的公車 ──────────────────────────────────
  const [trackRoute, setTrackRoute] = useState(null);
  const [trackInfo,  setTrackInfo]  = useState({ count: null, at: null, note: '' });
  const [tripOnMap,  setTripOnMap]  = useState(null);
  const trackingRef = useRef(false);

  useEffect(() => {
    const br = route?.params?.busRoute;
    if (br) setTrackRoute(br);
  }, [route?.params?.busRoute]);

  useEffect(() => {
    const t = route?.params?.showTrip;
    if (t) setTripOnMap(t);
  }, [route?.params?.showTrip]);

  useEffect(() => {
    if (!trackRoute || !mapReady) return undefined;
    let cancelled = false;
    let inflight  = false;
    let first     = true;
    let timer     = null;

    trackingRef.current = true;
    sendToMap('setBuses', { buses: [] });
    setTrackInfo({ count: null, at: null, note: '' });

    const run = async () => {
      if (inflight || cancelled) return;
      if (AppState.currentState !== 'active' || !navigation.isFocused()) return;
      inflight = true;
      try {
        const r = await BusService.live(trackRoute.city, trackRoute.name);
        if (cancelled) return;
        sendToMap('setRouteBuses', { buses: r.buses, fit: first });
        first = false;
        setTrackInfo({ count: r.buses.length, at: new Date(), note: r.stale ? 'Positions may be a little old' : '' });
      } catch (e) {
        if (!cancelled) setTrackInfo(prev => ({ ...prev, note: e.message }));
      } finally {
        inflight = false;
      }
    };
    const loop = () => {
      timer = setTimeout(async () => { await run(); if (!cancelled) loop(); }, 15000);
    };

    run();
    loop();
    const appSub   = AppState.addEventListener('change', st => { if (st === 'active') run(); });
    const focusSub = navigation.addListener('focus', run);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      appSub.remove();
      focusSub();
    };
  }, [trackRoute, mapReady, navigation]);

  const stopTracking = () => {
    trackingRef.current = false;
    setTrackRoute(null);
    navigation.setParams({ busRoute: undefined });
    sendToMap('clearRouteBuses', {});
    fetchBuses();
  };

  useEffect(() => {
    if (!mapReady) return;
    if (tripOnMap) sendToMap('showTrip', { stops: tripOnMap.stops });
    else sendToMap('clearTrip', {});
  }, [tripOnMap, mapReady]);

  const closeTripOnMap = () => {
    setTripOnMap(null);
    navigation.setParams({ showTrip: undefined });
  };

  // ── 位置更新 → DOGE + 地理圍欄 + 導航步驟 ────────────
  useEffect(() => {
    if (!realLocation || !mapReady) return;
    sendToMap('updateDoge', {
      lat: realLocation.latitude,
      lng: realLocation.longitude,
    });
    if (!isNavigating) checkGeofences(realLocation);
    if (isNavigating && navigationRoute) updateStep(realLocation);
  }, [realLocation, mapReady]);

  // ── GPS 持續追蹤 ─────────────────────────────────────
  const startGPS = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const initial = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setRealLocation({
        latitude:  initial.coords.latitude,
        longitude: initial.coords.longitude,
      });
      await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, distanceInterval: 8 },
        loc => setRealLocation({
          latitude:  loc.coords.latitude,
          longitude: loc.coords.longitude,
        })
      );
    } catch (e) { console.error('GPS:', e); }
  };

  const loadEvents = async () => {
    try {
      const all = await EventService.getAllEvents();
      setEvents(all);
    } catch (e) { console.error('Load events:', e); }
  };

  // ── TDX Token ────────────────────────────────────────
  const getTdxToken = async () => {
    if (tdxTokenRef.current && Date.now() < (tdxTokenExpiryRef.current || 0)) {
      return tdxTokenRef.current;
    }
    const r = await fetch(
      'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=client_credentials&client_id=${TDX_CLIENT_ID}&client_secret=${TDX_CLIENT_SECRET}`,
      }
    );
    const d = await r.json();
    tdxTokenRef.current       = d.access_token;
    tdxTokenExpiryRef.current = Date.now() + (d.expires_in - 300) * 1000;
    return d.access_token;
  };

  // ── 公車靜態載入 ─────────────────────────────────────
  const fetchBuses = async () => {
    if (trackingRef.current) return;
    try {
      setBusLoading(true);
      const token = await getTdxToken();
      const r     = await fetch(
        'https://tdx.transportdata.tw/api/basic/v2/Bus/RealTimeByFrequency/City/Taipei?$top=300&$format=JSON',
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const raw  = await r.json();
      const data = Array.isArray(raw) ? raw : (raw?.value ?? []);

      const buses = data
        .filter(b =>
          b?.BusPosition?.PositionLon &&
          b?.BusPosition?.PositionLat &&
          b?.DutyStatus === 1
        )
        .map(b => ({
          id:        b.PlateNumb,
          routeName: b.RouteName?.Zh_tw || '',
          lng:       b.BusPosition.PositionLon,
          lat:       b.BusPosition.PositionLat,
          heading:   b.Bearing || 0,
          speed:     b.Speed   || 0,
        }));

      console.log('✅ 公車數量:', buses.length);
      if (buses.length > 0) {
        sendToMap('setBuses', { buses });
      }
    } catch (e) {
      console.error('Bus fetch error:', e.message);
    } finally {
      setBusLoading(false);
    }
  };
  
  // ── 公車站牌（TDX V2 空間範圍查詢）───────────────────
  const fetchBusStops = async () => {
    try {
      const token = await getTdxToken();
      const points = [
        { lat: 25.0424, lng: 121.5065 }, // 西門
        { lat: 25.0478, lng: 121.5170 }, // 台北車站
        { lat: 25.0418, lng: 121.5449 }, // 忠孝復興
        { lat: 25.0330, lng: 121.5654 }, // 台北101
      ];
      const allStops = [];
      const seenIds = new Set();

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        try {
          const url =
            `https://tdx.transportdata.tw/api/basic/v2/Bus/Stop/City/Taipei` +
            `?$top=60&$spatialFilter=nearby(${p.lat},${p.lng},800)&$format=JSON`;
          const r = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!r.ok) {
            console.warn(`⚠️ 站牌 API 失敗 (${r.status})`);
            continue;
          }
          const list = await r.json();
          (Array.isArray(list) ? list : []).forEach(st => {
            const lon = st?.StopPosition?.PositionLon;
            const lat = st?.StopPosition?.PositionLat;
            const uid = st?.StopUID || `${lon}_${lat}`;
            if (!lon || !lat || seenIds.has(uid)) return;
            seenIds.add(uid);
            allStops.push({
              id:        uid,
              name:      st.StopName?.Zh_tw || '',
              nameEn:    st.StopName?.En    || '',
              routeName: '',
              lng:       lon,
              lat:       lat,
            });
          });
        } catch (e) {
          console.warn('⚠️ 站牌抓取例外:', e.message);
        }
        if (i < points.length - 1) {
          await new Promise(res => setTimeout(res, 1200));
        }
      }

      console.log('✅ 公車站牌:', allStops.length);
      if (allStops.length > 0) {
        sendToMap('addBusStops', { stops: allStops });
      }
    } catch (e) {
      console.error('Bus stops:', e);
    }
  };

  // ── 地理圍欄 ─────────────────────────────────────────
  const checkGeofences = useCallback((loc) => {
    if (!events?.length || geofenceEvent) return;
    events.forEach(ev => {
      if (triggeredIds.has(ev.id)) return;
      const d = LocationService.calculateDistance(
        loc.latitude, loc.longitude, ev.lat, ev.lng
      );
      if (d <= GEOFENCE_RADIUS_KM) {
        setGeofenceEvent({ ...ev, distance: d });
        setTriggeredIds(prev => new Set([...prev, ev.id]));
        speakText(`You are near ${ev.title}!`);
      }
    });
  }, [events, geofenceEvent, triggeredIds]);

  // ── 定位按鈕 ─────────────────────────────────────────
  const handleLocate = async () => {
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const lat = loc.coords.latitude;
      const lng = loc.coords.longitude;
      setRealLocation({ latitude: lat, longitude: lng });
      sendToMap('flyTo', { lat, lng, zoom: 17 });
      speakText('Found your location!');
    } catch (e) {
      console.error('Locate:', e);
    } finally {
      setTimeout(() => setIsLocating(false), 2000);
    }
  };

  const handleDemoLocate = () => {
  sendToMap('flyTo', { lng: 121.5065, lat: 25.0424, zoom: 15.5 });
};


  // ── 開始導航 ─────────────────────────────────────────
  const startNavigation = async (event) => {
    if (!realLocation) {
      speakText('Please wait for location detection.');
      return;
    }
    try {
      speakText(`Starting navigation to ${event.title}`);
      setIsNavigating(true);
      setCurrentStepIdx(0);

      let navRoute = null;

      for (const profile of ['walking', 'driving']) {
        try {
          const url =
            `https://api.mapbox.com/directions/v5/mapbox/${profile}/` +
            `${realLocation.longitude},${realLocation.latitude};${event.lng},${event.lat}` +
            `?steps=true&voice_instructions=true&banner_instructions=true` +
            `&geometries=geojson&language=zh&access_token=${MAPBOX_TOKEN}`;
          const r    = await fetch(url);
          const data = await r.json();

          if (data.routes?.length > 0) {
            const rt = data.routes[0];
            navRoute = {
              geometry: rt.geometry,
              distance: rt.distance,
              duration: rt.duration,
              steps: rt.legs[0].steps.map(s => ({
                instruction: s.maneuver.instruction,
                distance:    s.distance,
                duration:    s.duration,
                type:        s.maneuver.type,
                modifier:    s.maneuver.modifier || 'straight',
                location:    s.maneuver.location,
              })),
            };
            break;
          }
        } catch (_) {}
      }

      if (!navRoute) {
        speakText('Cannot find a route. Please try again.');
        setIsNavigating(false);
        return;
      }

      setNavigationRoute(navRoute);
      setNavigationTarget(event);
      sendToMap('drawRoute', { geometry: navRoute.geometry });
      sendToMap('flyTo', { lat: realLocation.latitude, lng: realLocation.longitude, zoom: 17 });

      if (navRoute.steps[0]) speakText(navRoute.steps[0].instruction);

      Animated.parallel([
        Animated.spring(topBannerAnim, { toValue: 0, tension: 65, friction: 10, useNativeDriver: true }),
        Animated.spring(bottomBarAnim, { toValue: 0, tension: 65, friction: 10, useNativeDriver: true }),
      ]).start();

    } catch (e) {
      speakText('Navigation error. Please try again.');
      setIsNavigating(false);
      console.error('Nav:', e);
    }
  };

  // ── 更新導航步驟 ─────────────────────────────────────
  const updateStep = (loc) => {
    if (!navigationRoute?.steps) return;
    let minDist = Infinity, idx = 0;
    navigationRoute.steps.forEach((s, i) => {
      const [sLng, sLat] = s.location || [0, 0];
      const d = Math.sqrt(
        Math.pow((loc.longitude - sLng) * 111320 * Math.cos(loc.latitude * Math.PI / 180), 2) +
        Math.pow((loc.latitude  - sLat) * 110540, 2)
      );
      if (d < minDist) { minDist = d; idx = i; }
    });
    if (idx !== currentStepIdx) {
      setCurrentStepIdx(idx);
      speakText(navigationRoute.steps[idx]?.instruction || '');
    }
  };

  // ── 結束導航 ─────────────────────────────────────────
  const endNavigation = () => {
    Animated.parallel([
      Animated.timing(topBannerAnim, { toValue: -200, duration: 250, useNativeDriver: true }),
      Animated.timing(bottomBarAnim, { toValue:  300, duration: 250, useNativeDriver: true }),
    ]).start(() => {
      setNavigationRoute(null);
      setNavigationTarget(null);
      setIsNavigating(false);
      setCurrentStepIdx(0);
      sendToMap('clearRoute', {});
      speakText('Navigation ended.');
    });
  };

  // ── WebView 通訊 ─────────────────────────────────────
  const sendToMap = (action, data) => {
    webViewRef.current?.injectJavaScript(`
      if (window.handleMsg) window.handleMsg(${JSON.stringify({ action, data })});
      true;
    `);
  };

  const onWebMsg = (e) => {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      switch (msg.type) {
        case 'mapReady':
          console.log('✅ Mapbox 地圖載入完成');
          setMapReady(true);
          break;
        case 'mapError':
          console.error('❌ Mapbox 內部錯誤:', msg.data?.message);
          break;
        case 'eventClicked': {
          const ev = events.find(x => x.id === msg.data.id);
          if (ev) { setCurrentEvent(ev); setShowEventDetail(true); }
          break;
        }
        case 'busStopClicked':
          speakText(`Bus stop: ${msg.data.name}`);
          break;
        case 'mrtClicked':
          speakText(`MRT: ${msg.data.name}`);
          break;
      }
    } catch (_) {}
  };

  const speakText = (text) => {
    setVoiceMessage(text);
    Speech.speak(text, { language: 'en-US', rate: 0.9 });
  };

  const currentStep = navigationRoute?.steps?.[currentStepIdx]     || null;
  const nextStep    = navigationRoute?.steps?.[currentStepIdx + 1] || null;

  // ── Mapbox HTML ──────────────────────────────────────
  const mapHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.2.0/mapbox-gl.js"></script>
  <link  href="https://api.mapbox.com/mapbox-gl-js/v3.2.0/mapbox-gl.css" rel="stylesheet">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body,html{width:100%;height:100%;overflow:hidden;background:#0f172a}
    #map{width:100%;height:100%}

    .doge{font-size:32px;filter:drop-shadow(0 3px 8px rgba(0,0,0,.7));
          animation:bob 1.6s ease-in-out infinite alternate;cursor:default}
    @keyframes bob{from{transform:translateY(0)}to{transform:translateY(-5px)}}

    .bus-wrap{display:flex;flex-direction:column;align-items:center;cursor:pointer}
    .bus-tag{background:rgba(20,60,180,.8);color:#fff;font-size:8px;font-weight:700;
             padding:1px 4px;border-radius:3px;margin-bottom:1px;white-space:nowrap}
    .bus-svg{opacity:.65}

    .stop-dot{width:9px;height:9px;border-radius:50%;
              background:rgba(255,140,0,.75);border:1.5px solid rgba(255,210,100,.9);cursor:pointer}

    .mrt-wrap{position:relative;display:flex;flex-direction:column;align-items:center;cursor:pointer}
    .mrt-dot{width:13px;height:13px;border-radius:50%;border:2px solid white;
             box-shadow:0 1px 5px rgba(0,0,0,.5)}
    .mrt-name{position:absolute;bottom:16px;color:white;font-size:8px;font-weight:700;
              white-space:nowrap;pointer-events:none;text-shadow:0 1px 3px rgba(0,0,0,.9)}

    .ev-pin{font-size:26px;cursor:pointer;filter:drop-shadow(0 2px 5px rgba(0,0,0,.6))}
    .ev-pin:active{transform:scale(1.2)}

    .tp-pin{width:26px;height:26px;border-radius:50%;background:#f59e0b;color:#1a1a2e;
            font:700 13px sans-serif;display:flex;align-items:center;justify-content:center;
            border:2px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,.5);cursor:pointer}

    .mt-pin{display:flex;flex-direction:column;align-items:center;cursor:pointer;
            filter:drop-shadow(0 2px 5px rgba(0,0,0,.6))}
    .mt-ico{font-size:26px;line-height:1}
    .mt-cnt{background:#3b82f6;color:#fff;font-size:10px;font-weight:700;
            padding:1px 6px;border-radius:8px;margin-top:-2px;border:1.5px solid #fff}
  </style>
</head>
<body>
<div id="map"></div>
<script>
function sendRN(type,data){
  window.ReactNativeWebView?.postMessage(JSON.stringify({type,data}));
}

window.onerror = function(msg, url, line) {
  sendRN('mapError', { message: msg + ' (line ' + line + ')' });
};

mapboxgl.accessToken = '${MAPBOX_TOKEN}';

const map = new mapboxgl.Map({
  container:'map',
  style:'mapbox://styles/mapbox/streets-v12', // ← 原本是 dark-v11，改成這行
  center:[121.5065,25.0424], zoom:14, pitch:45, bearing:0,
  minZoom:11, maxZoom:19,
});

map.on('error', function(e) {
  const errMsg = (e && e.error && e.error.message) ? e.error.message : JSON.stringify(e);
  if (errMsg && errMsg.includes('glyphs > 65535')) return; // ← 加上這行，略過生僻字/Emoji警告
  sendRN('mapError', { message: errMsg });
});

let dogeMk = null;
const busMks={}, stopMks={}, mrtMks={}, evMks={}, mtMks={};

let rbReady=false, rbPrev={}, rbAnim=null;
function arrowImage(color){
  const c=document.createElement('canvas'); c.width=64; c.height=64;
  const g=c.getContext('2d'); g.translate(32,32);
  g.beginPath(); g.moveTo(0,-24); g.lineTo(17,18); g.lineTo(0,9); g.lineTo(-17,18); g.closePath();
  g.fillStyle=color; g.fill(); g.lineWidth=4; g.strokeStyle='#ffffff'; g.stroke();
  return g.getImageData(0,0,64,64);
}
function ensureBusLayer(){
  if(rbReady) return;
  map.addImage('bus-arrow-0',arrowImage('#3b82f6'),{pixelRatio:2});
  map.addImage('bus-arrow-1',arrowImage('#f59e0b'),{pixelRatio:2});
  map.addSource('route-buses',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  map.addLayer({id:'route-buses-halo',type:'circle',source:'route-buses',
    paint:{'circle-radius':16,'circle-color':'#ffffff','circle-opacity':.22}});
  map.addLayer({id:'route-buses-layer',type:'symbol',source:'route-buses',
    layout:{
      'icon-image':['case',['==',['get','d'],1],'bus-arrow-1','bus-arrow-0'],
      'icon-rotate':['get','h'],
      'icon-rotation-alignment':'map',
      'icon-pitch-alignment':'viewport',
      'icon-allow-overlap':true,'icon-ignore-placement':true,
      'icon-size':['interpolate',['linear'],['zoom'],11,0.55,16,0.95]
    }});
  map.on('click','route-buses-layer',function(e){
    const f=e.features&&e.features[0]; if(!f) return;
    const box=document.createElement('div'); box.style.cssText='font:12px sans-serif;padding:2px 4px';
    const a=document.createElement('b'); a.textContent=String(f.properties.id);
    const b=document.createElement('div'); b.textContent=f.properties.v+' km/h · '+(Number(f.properties.d)===1?'return':'outbound');
    box.appendChild(a); box.appendChild(b);
    new mapboxgl.Popup({offset:14,closeButton:false}).setLngLat(f.geometry.coordinates).setDOMContent(box).addTo(map);
  });
  rbReady=true;
}
function setRouteBuses(buses,fit){
  ensureBusLayer();
  if(rbAnim){ cancelAnimationFrame(rbAnim); rbAnim=null; }
  const prev=rbPrev, start=performance.now(), DUR=1000, STEP=90;
  let last=0;
  function frame(now){
    const t=Math.min((now-start)/DUR,1);
    if(now-last>=STEP||t===1){
      last=now;
      const feats=buses.map(function(b){
        const p=prev[b.id];
        const lat=p?p.lat+(b.lat-p.lat)*t:b.lat;
        const lng=p?p.lng+(b.lng-p.lng)*t:b.lng;
        return {type:'Feature',properties:{id:b.id,d:b.d,h:b.h,v:b.v},geometry:{type:'Point',coordinates:[lng,lat]}};
      });
      map.getSource('route-buses').setData({type:'FeatureCollection',features:feats});
    }
    rbAnim = t<1 ? requestAnimationFrame(frame) : null;
  }
  rbAnim=requestAnimationFrame(frame);
  const next={}; buses.forEach(function(b){ next[b.id]={lat:b.lat,lng:b.lng}; }); rbPrev=next;
  if(fit&&buses.length){
    const bb=new mapboxgl.LngLatBounds(); buses.forEach(function(b){ bb.extend([b.lng,b.lat]); });
    map.fitBounds(bb,{padding:{top:130,bottom:220,left:60,right:100},maxZoom:15,duration:1200});
  }
}
function clearRouteBuses(){
  if(rbAnim){ cancelAnimationFrame(rbAnim); rbAnim=null; }
  rbPrev={};
  const src=map.getSource('route-buses');
  if(src) src.setData({type:'FeatureCollection',features:[]});
}

let tripMks=[];
function clearTripLayer(){
  tripMks.forEach(function(m){ m.remove(); }); tripMks=[];
  const src=map.getSource('trip-line');
  if(src) src.setData({type:'Feature',geometry:{type:'LineString',coordinates:[]}});
}
function showTripLayer(stops){
  clearTripLayer();
  if(!map.getSource('trip-line')){
    map.addSource('trip-line',{type:'geojson',data:{type:'Feature',geometry:{type:'LineString',coordinates:[]}}});
    map.addLayer({id:'trip-line-layer',type:'line',source:'trip-line',
      paint:{'line-color':'#f59e0b','line-width':4,'line-dasharray':[2,1.5],'line-opacity':.95},
      layout:{'line-join':'round','line-cap':'round'}});
  }
  const coords=stops.map(function(s){ return [s.lng,s.lat]; });
  map.getSource('trip-line').setData({type:'Feature',geometry:{type:'LineString',coordinates:coords}});
  stops.forEach(function(s,i){
    const el=document.createElement('div'); el.className='tp-pin'; el.textContent=String(i+1);
    el.addEventListener('click',function(){
      new mapboxgl.Popup({offset:18,closeButton:false}).setLngLat([s.lng,s.lat]).setText(s.name).addTo(map);
    });
    tripMks.push(new mapboxgl.Marker({element:el}).setLngLat([s.lng,s.lat]).addTo(map));
  });
  if(coords.length){
    const bb=new mapboxgl.LngLatBounds(); coords.forEach(function(c){ bb.extend(c); });
    map.fitBounds(bb,{padding:{top:130,bottom:220,left:60,right:100},maxZoom:16,duration:1200});
  }
}

map.on('load',()=>{
  map.addSource('dem',{type:'raster-dem',url:'mapbox://mapbox.mapbox-terrain-dem-v1',tileSize:512});
  map.setTerrain({source:'dem',exaggeration:1.2});

  map.addLayer({
    id:'bldg',source:'composite','source-layer':'building',
    filter:['==','extrude','true'],type:'fill-extrusion',minzoom:14,
    paint: {
      // 改成與 streets-v12 相符的柔和淺米灰色（高樓層會略亮一點，更有立體感）
      'fill-extrusion-color': [
        'interpolate', ['linear'], ['get', 'height'],
        0, '#e6e2d8',
        50, '#edeae2',
        150, '#f5f3ee'
      ],
      'fill-extrusion-height': ['get', 'height'],
      'fill-extrusion-base': ['get', 'min_height'],
      'fill-extrusion-opacity': 0.35,
    },
  });

  map.addSource('route',{type:'geojson',data:{type:'Feature',geometry:{type:'LineString',coordinates:[]}}});
  map.addLayer({id:'route-bg',  type:'line',source:'route',
    paint:{'line-color':'white','line-width':12,'line-opacity':.3},
    layout:{'line-join':'round','line-cap':'round'}});
  map.addLayer({id:'route-main',type:'line',source:'route',
    paint:{'line-color':'#1A73E8','line-width':6,'line-opacity':.95},
    layout:{'line-join':'round','line-cap':'round'}});

  const el=document.createElement('div');
  el.className='doge'; el.innerHTML='🐕';
  dogeMk=new mapboxgl.Marker({element:el,anchor:'bottom'})
    .setLngLat([121.5065,25.0424]).addTo(map);

  sendRN('mapReady',{});
});

window.handleMsg=function({action,data}){
  switch(action){
    case 'updateDoge':
      dogeMk?.setLngLat([data.lng,data.lat]);
      break;

    case 'flyTo':
      map.flyTo({center:[data.lng,data.lat],zoom:data.zoom||17,pitch:50,duration:1500});
      break;

    case 'setBuses':
      Object.values(busMks).forEach(m=>m.remove());
      Object.keys(busMks).forEach(k=>delete busMks[k]);
      data.buses.forEach(b=>{
        const w=document.createElement('div'); w.className='bus-wrap';
        const tag=document.createElement('div'); tag.className='bus-tag';
        tag.textContent=b.routeName;
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('width','26');svg.setAttribute('height','26');
        svg.setAttribute('viewBox','0 0 32 32');svg.className='bus-svg';
        svg.innerHTML=\`
          <rect x="3" y="8" width="26" height="15" rx="3"
            fill="rgba(20,80,200,.45)" stroke="#5599EE" stroke-width="1.5"/>
          <line x1="3" y1="15" x2="29" y2="15" stroke="#7AB8F5" stroke-width=".8"/>
          <rect x="6" y="10" width="4" height="3" rx=".8"
            fill="rgba(180,220,255,.3)" stroke="#7AB8F5" stroke-width=".7"/>
          <rect x="12" y="10" width="4" height="3" rx=".8"
            fill="rgba(180,220,255,.3)" stroke="#7AB8F5" stroke-width=".7"/>
          <rect x="18" y="10" width="4" height="3" rx=".8"
            fill="rgba(180,220,255,.3)" stroke="#7AB8F5" stroke-width=".7"/>
          <circle cx="9"  cy="24" r="2.5" fill="none" stroke="#5599EE" stroke-width="1.5"/>
          <circle cx="23" cy="24" r="2.5" fill="none" stroke="#5599EE" stroke-width="1.5"/>
        \`;
        if(b.heading) svg.style.transform=\`rotate(\${b.heading-90}deg)\`;
        w.appendChild(tag); w.appendChild(svg);
        w.addEventListener('click',()=>{
          new mapboxgl.Popup({offset:15,closeButton:false})
            .setLngLat([b.lng,b.lat])
            .setHTML(\`<div style="font:12px sans-serif;padding:4px 6px">
              <b style="color:#1E50B4">🚌 \${b.routeName}</b><br>
              <span style="color:#555">\${b.speed} km/h</span>
            </div>\`).addTo(map);
        });
        busMks[b.id]=new mapboxgl.Marker({element:w,anchor:'bottom'})
          .setLngLat([b.lng,b.lat]).addTo(map);
      });
      break;

    case 'addBusStops':
      data.stops.forEach(s=>{
        if(stopMks[s.id]) return;
        const el=document.createElement('div'); el.className='stop-dot';
        el.addEventListener('click',()=>{
          sendRN('busStopClicked',{name:s.name});
          new mapboxgl.Popup({offset:10,closeButton:false})
            .setLngLat([s.lng,s.lat])
            .setHTML(\`<div style="font:11px sans-serif;padding:3px 6px">
              🚏 <b>\${s.name}</b>
              \${s.nameEn?'<br><span style=color:#666>'+s.nameEn+'</span>':''}
              \${s.routeName?'<br><span style=color:#888>'+s.routeName+'</span>':''}
            </div>\`).addTo(map);
        });
        stopMks[s.id]=new mapboxgl.Marker({element:el,anchor:'center'})
          .setLngLat([s.lng,s.lat]).addTo(map);
      });
      break;

    case 'addMrtStations':
      break;

    case 'addEventMarkers':
      data.events.forEach(ev=>{
        if(evMks[ev.id]) return;
        const el=document.createElement('div'); el.className='ev-pin';
        el.innerHTML=ev.tags?.includes('food')?'🍜':ev.tags?.includes('music')?'🎵':
                     ev.tags?.includes('art')?'🎨':ev.tags?.includes('history')?'🏛️':'📍';
        el.addEventListener('click',()=>sendRN('eventClicked',{id:ev.id}));
        evMks[ev.id]=new mapboxgl.Marker({element:el,anchor:'bottom'})
          .setLngLat([ev.lng,ev.lat]).addTo(map);
      });
      break;

    case 'setRouteBuses':   setRouteBuses(data.buses,data.fit); break;
    case 'clearRouteBuses': clearRouteBuses(); break;
    case 'showTrip':        showTripLayer(data.stops); break;
    case 'clearTrip':       clearTripLayer(); break;

    case 'addMeetupMarkers':
      Object.values(mtMks).forEach(mk=>mk.remove());
      Object.keys(mtMks).forEach(k=>delete mtMks[k]);
      data.meetups.forEach(mt=>{
        const el=document.createElement('div'); el.className='mt-pin';
        const ico=document.createElement('span'); ico.className='mt-ico'; ico.textContent='👥';
        const cnt=document.createElement('span'); cnt.className='mt-cnt';
        cnt.textContent=mt.member_count+'/'+mt.max_people;
        el.appendChild(ico); el.appendChild(cnt);
        el.addEventListener('click',()=>sendRN('meetupClicked',{id:mt.id}));
        mtMks[mt.id]=new mapboxgl.Marker({element:el,anchor:'bottom'})
          .setLngLat([mt.lng,mt.lat]).addTo(map);
      });
      break;

    case 'drawRoute':
      map.getSource('route').setData(data.geometry);
      break;

    case 'clearRoute':
      map.getSource('route').setData({type:'Feature',geometry:{type:'LineString',coordinates:[]}});
      break;
  }
};
</script>
</body>
</html>`;

  return (
    <View style={s.container}>
      {/* 地圖 */}
      <WebView
        ref={webViewRef}
        source={{ html: mapHTML, baseUrl: 'https://localhost' }}
        style={s.webView}
        onMessage={onWebMsg}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={['*']}
        mixedContentMode="always"
        allowUniversalAccessFromFileURLs
        allowFileAccess
        androidLayerType="hardware"
        startInLoadingState
      />

      {/* Apple Maps 頂部轉彎 Banner */}
      {isNavigating && (
        <TopNavBanner
          step={currentStep}
          nextStep={nextStep}
          slideAnim={topBannerAnim}
        />
      )}

      {/* 語音提示（非導航時）*/}
      {!isNavigating && <VoiceGuide message={voiceMessage} />}

      {/* 追蹤中的公車路線 / 顯示中的行程（深色毛玻璃卡片） */}
      {!isNavigating && (trackRoute || tripOnMap) && (
        <View style={s.hudStack} pointerEvents="box-none">
          {trackRoute && (
            <View style={s.hudWrapper}>
              <BlurView intensity={65} tint="dark" style={s.hud}>
                <View style={s.hudIconBadge}>
                  <Ionicons name="bus" size={18} color="#60A5FA" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.hudTitle}>{trackRoute.name}</Text>
                  <Text style={s.hudSub} numberOfLines={2}>
                    {trackInfo.at === null
                      ? (trackInfo.note || 'Finding buses…')
                      : trackInfo.count === 0
                        ? 'No buses on this route right now'
                        : `${trackInfo.count} bus${trackInfo.count === 1 ? '' : 'es'} running · updated ${trackInfo.at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`}
                    {trackInfo.at !== null && trackInfo.note ? `\n${trackInfo.note}` : ''}
                  </Text>
                </View>
                <TouchableOpacity style={s.hudClose} onPress={stopTracking} accessibilityLabel="Stop tracking this route">
                  <Ionicons name="close" size={20} color="#CBD5E1" />
                </TouchableOpacity>
              </BlurView>
            </View>
          )}

          {tripOnMap && (
            <View style={s.hudWrapper}>
              <BlurView intensity={65} tint="dark" style={s.hud}>
                <View style={s.hudIconBadge}>
                  <Ionicons name="map" size={18} color="#34D399" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.hudTitle} numberOfLines={1}>{tripOnMap.title}</Text>
                  <Text style={s.hudSub}>
                    {tripOnMap.stops.length} stop{tripOnMap.stops.length === 1 ? '' : 's'} · straight lines between stops
                  </Text>
                </View>
                <TouchableOpacity style={s.hudClose} onPress={closeTripOnMap} accessibilityLabel="Hide trip">
                  <Ionicons name="close" size={20} color="#CBD5E1" />
                </TouchableOpacity>
              </BlurView>
            </View>
          )}
        </View>
      )}

      {/* 右側深色毛玻璃浮動按鈕群組 */}
      {!isNavigating && (
        <View style={s.rightBtns}>
          {busLoading && (
            <View style={s.loadingDotWrapper}>
              <BlurView intensity={60} tint="dark" style={s.loadingDot}>
                <ActivityIndicator size="small" color="#60A5FA" />
              </BlurView>
            </View>
          )}

          {/* 展示用：一鍵飛回西門町 */}
          <TouchableOpacity
            style={s.glassBtnWrapper}
            onPress={handleDemoLocate}
            activeOpacity={0.75}
          >
            <BlurView intensity={70} tint="dark" style={s.glassBtn}>
              <Ionicons name="location" size={22} color="#FBBF24" />
            </BlurView>
          </TouchableOpacity>

          

          {/* 定位 */}
          <TouchableOpacity
            style={[s.glassBtnWrapper, isLocating && s.glassBtnActive]}
            onPress={handleLocate}
            activeOpacity={0.75}
          >
            <BlurView intensity={70} tint="dark" style={s.glassBtn}>
              <Ionicons
                name="navigate"
                size={22}
                color={isLocating ? '#60A5FA' : '#FFFFFF'}
              />
            </BlurView>
          </TouchableOpacity>

          {/* 滑卡推薦 */}
          <TouchableOpacity
            style={s.glassBtnWrapper}
            onPress={() => setShowCards(true)}
            activeOpacity={0.75}
          >
            <BlurView intensity={70} tint="dark" style={s.glassBtn}>
              <Ionicons name="compass" size={23} color="#FFFFFF" />
            </BlurView>
          </TouchableOpacity>

          {/* 即時公車 */}
          <TouchableOpacity
            style={s.glassBtnWrapper}
            onPress={() => navigation.navigate('BusKeypad')}
            activeOpacity={0.75}
          >
            <BlurView intensity={70} tint="dark" style={s.glassBtn}>
              <Ionicons name="bus" size={22} color="#FFFFFF" />
            </BlurView>
          </TouchableOpacity>

          {/* 行程規劃 */}
          <TouchableOpacity
            style={s.glassBtnWrapper}
            onPress={() => navigation.navigate('Trips')}
            activeOpacity={0.75}
          >
            <BlurView intensity={70} tint="dark" style={s.glassBtn}>
              <Ionicons name="briefcase" size={21} color="#FFFFFF" />
            </BlurView>
          </TouchableOpacity>

          {/* 旅客組隊 */}
          <TouchableOpacity
            style={s.glassBtnWrapper}
            onPress={() => navigation.navigate('Meetups')}
            activeOpacity={0.75}
          >
            <BlurView intensity={70} tint="dark" style={s.glassBtn}>
              <Ionicons name="people" size={22} color="#FFFFFF" />
            </BlurView>
          </TouchableOpacity>

          {/* 設定（語音包下載＋登出） */}
          <TouchableOpacity
            style={s.glassBtnWrapper}
            onPress={() => setSettingsVisible(true)}
            activeOpacity={0.75}
          >
            <BlurView intensity={70} tint="dark" style={s.glassBtn}>
              <Ionicons name="settings-outline" size={22} color="#FFFFFF" />
            </BlurView>
          </TouchableOpacity>
        </View>
      )}

      {/* Apple Maps 底部 ETA 條 */}
      {isNavigating && (
        <BottomETABar
          route={navigationRoute}
          currentStepIdx={currentStepIdx}
          targetEvent={navigationTarget}
          onEndRoute={endNavigation}
          slideAnim={bottomBarAnim}
        />
      )}

      {/* 地理圍欄彈窗 */}
      {geofenceEvent && !isNavigating && (
        <GeofenceAlert
          event={geofenceEvent}
          onNavigate={ev => { setGeofenceEvent(null); startNavigation(ev); }}
          onDismiss={() => setGeofenceEvent(null)}
        />
      )}

      {/* Tinder 滑卡 */}
      {showCards && (
        <SwipeCards
          events={events}
          onSwipe={(ev, dir) => {
            if (dir === 'right') { setShowCards(false); startNavigation(ev); }
          }}
          onClose={() => setShowCards(false)}
        />
      )}

      {/* 活動詳情 Modal */}
      <Modal visible={showEventDetail} transparent animationType="slide">
        <HistoricalEventCard
          event={currentEvent}
          onClose={() => setShowEventDetail(false)}
          onNavigate={(lat, lng) => {
            setShowEventDetail(false);
            startNavigation({ ...currentEvent, lat, lng });
          }}
        />
      </Modal>

      {/* 👇 直接貼在這裡（</Modal> 跟 </View> 中間） */}
      {/* 設定視窗（語音包＋登出） */}
      <SettingsModal
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
        navigation={navigation}
      />
    </View>
  );
}

// ── Styles (Dark Glassmorphism) ───────────────────────────
const s = StyleSheet.create({
  container: { flex: 1, width, height, backgroundColor: '#0f172a' },
  webView:   { flex: 1, width, height, backgroundColor: '#0f172a' },

  hudStack: { position: 'absolute', left: 16, right: 82, bottom: 36, gap: 10 },
  hudWrapper: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 10,
  },
  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 6,
    gap: 10,
  },
  hudIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hudTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  hudSub:   { color: '#CBD5E1', fontSize: 12, marginTop: 2 },
  hudClose: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },

  rightBtns: {
    position: 'absolute',
    right: 16,
    bottom: 90,
    alignItems: 'center',
    gap: 12,
  },
  glassBtnWrapper: {
    width: 50,
    height: 50,
    borderRadius: 25,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
  glassBtnActive: {
    borderColor: '#60A5FA',
    borderWidth: 1.5,
  },
  glassBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  loadingDotWrapper: {
    width: 38,
    height: 38,
    borderRadius: 19,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  loadingDot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
  },
});

// ── Apple Maps Navigation Styles ──────────────────────────
const nav = StyleSheet.create({
  topBanner: {
    position: 'absolute', top: 0, left: 0, right: 0,
    backgroundColor: 'rgba(28, 28, 30, 0.94)',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: .45, shadowRadius: 8, elevation: 15,
  },
  topRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 0 : 12,
    gap: 10,
  },
  arrowBox:   { width: 64, height: 64, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  infoBox:    { flex: 1 },
  distNum:    { color: 'white', fontSize: 38, fontWeight: '700', lineHeight: 44 },
  distUnit:   { color: '#8E8E93', fontSize: 16, fontWeight: '400' },
  streetName: { color: 'white', fontSize: 18, fontWeight: '400', marginTop: 2 },
  nextBox:    { alignItems: 'center', gap: 2 },
  nextLabel:  { color: '#636366', fontSize: 10 },
  fullInstr:  { color: '#8E8E93', fontSize: 12, paddingHorizontal: 16, paddingTop: 4 },

  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(28, 28, 30, 0.94)',
    borderTopLeftRadius: 18, borderTopRightRadius: 18,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 },
    shadowOpacity: .4, shadowRadius: 10, elevation: 15,
  },
  progressTrack: { height: 3, backgroundColor: '#2C2C2E',
                   borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: 'hidden' },
  progressFill:  { height: '100%', backgroundColor: '#1A73E8' },
  bottomRow:     { flexDirection: 'row', alignItems: 'center',
                   paddingHorizontal: 16, paddingTop: 14, gap: 8 },
  etaBlock:      { flex: 1, alignItems: 'center' },
  etaBig:        { color: 'white', fontSize: 20, fontWeight: '700' },
  etaSub:        { color: '#8E8E93', fontSize: 11, marginTop: 2 },
  etaDivider:    { width: 1, height: 32, backgroundColor: '#48484A' },
  endBtn:        { backgroundColor: '#FF3B30', paddingHorizontal: 20, paddingVertical: 12,
                   borderRadius: 12, marginLeft: 8 },
  endBtnText:    { color: 'white', fontSize: 16, fontWeight: '700' },
  destName:      { color: '#8E8E93', fontSize: 13, paddingHorizontal: 16,
                   paddingTop: 8, paddingBottom: 4 },
});