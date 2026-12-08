import React, { useMemo, useRef, useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
  Dimensions,
  Animated,
  PanResponder,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from '../../App';

import MapScreen from './MapScreen';
import { useAppStore, speakSiriStyle, DEMO_TAIPEI_STATION } from '../store/appStore';
import useUserLocation from '../hooks/useUserLocation';
import MeetupService from '../services/MeetupService';
import BusService from '../services/BusService';

const MapScreenAny = MapScreen as React.ComponentType<any>;
const { width, height } = Dimensions.get('window');
const SWIPE_THRESHOLD = width * 0.22;

const MAPBOX_TOKEN =
  'pk.eyJ1IjoiY29vbGVzdDEwMDEiLCJhIjoiY21uYmY2cnNpMHRiaDJxcTI4NHRmbnB2MSJ9.wFN8MhodEVQ04Rp17A4V8A';

const BACKEND_BASE_URL = 'https://tpdgt.onrender.com';
const MIN_QUALITY_RATING = 4.0;

// 大台北常見地標即時快取（確保零延遲秒出正確座標，不會被門牌號碼誤導）
const TAIPEI_PRESET_PLACES = [
  { id: 'preset-101', title: '台北101', subtitle: '臺北市信義區信義路五段7號', lat: 25.033964, lng: 121.564468 },
  { id: 'preset-tps', title: '台北車站', subtitle: '臺北市中正區北平西路3號', lat: 25.04776, lng: 121.517055 },
  { id: 'preset-huashan', title: '華山1914文化創意產業園區', subtitle: '臺北市中正區八德路一段1號', lat: 25.04413, lng: 121.529384 },
  { id: 'preset-songshan', title: '松山文創園區', subtitle: '臺北市信義區光復南路133號', lat: 25.043934, lng: 121.560586 },
  { id: 'preset-ximen', title: '西門町 / 捷運西門站', subtitle: '臺北市萬華區寶慶路32-1號', lat: 25.04209, lng: 121.508103 },
  { id: 'preset-gongguan', title: '公館商圈 / 捷運公館站', subtitle: '臺北市中正區羅斯福路四段64-1號', lat: 25.014908, lng: 121.534216 },
  { id: 'preset-zhongshan', title: '捷運中山站 / 心中山線形公園', subtitle: '臺北市大同區南京西路16號', lat: 25.052685, lng: 121.520392 },
  { id: 'preset-xinyi', title: '信義威秀影城', subtitle: '臺北市信義區松壽路20號', lat: 25.035568, lng: 121.566927 },
  { id: 'preset-daan', title: '大安森林公園', subtitle: '臺北市大安區新生南路二段1號', lat: 25.029659, lng: 121.536287 },
  { id: 'preset-shilin', title: '士林夜市 / 捷運劍潭站', subtitle: '臺北市士林區基河路101號', lat: 25.087925, lng: 121.524148 },
  { id: 'preset-raohe', title: '饒河街觀光夜市', subtitle: '臺北市松山區饒河街', lat: 25.050926, lng: 121.577531 },
  { id: 'preset-tamsui', title: '淡水老街 / 捷運淡水站', subtitle: '新北市淡水區中正路', lat: 25.167818, lng: 121.445561 },
  { id: 'preset-banqiao', title: '板橋車站 / 新板特區', subtitle: '新北市板橋區縣民大道二段7號', lat: 25.01425, lng: 121.46373 },
  { id: 'preset-xindian', title: '碧潭風景區 / 捷運新店站', subtitle: '新北市新店區北宜路一段', lat: 24.957853, lng: 121.537625 },
  { id: 'preset-xiangshan', title: '象山親山步道', subtitle: '臺北市信義區信義路五段150巷', lat: 25.02736, lng: 121.57078 },
  { id: 'preset-miramar', title: '美麗華百樂園', subtitle: '臺北市中山區敬業三路20號', lat: 25.083596, lng: 121.557536 },
];

function buildPlaceSnapshotUrl(lng: number, lat: number, category: string): string {
  const safeLng = Number(lng).toFixed(6);
  const safeLat = Number(lat).toFixed(6);
  const pinColor =
    category === 'food' ? 'ea580c' : category === 'event' ? '7c3aed' : '2563eb';
  const pinIcon =
    category === 'food' ? 'restaurant' : category === 'event' ? 'star' : 'marker';
  return `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/static/pin-l-${pinIcon}+${pinColor}(${safeLng},${safeLat})/${safeLng},${safeLat},16.5,0/400x400@2x?access_token=${MAPBOX_TOKEN}`;
}

function calcDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function computeWeatherAwareKNNScore(
  userVector: Record<string, number>,
  item: any,
  weatherCondition: 'rain' | 'hot' | 'pleasant'
): { score: number; weatherMatched: boolean } {
  const keys = Object.keys(userVector);
  const features = [...(item.tags || []), `cat:${item.category}`];

  let dot = 0;
  let normUser = 0;
  for (const k of keys) {
    const w = Number(userVector[k]) || 0;
    normUser += w * w;
    if (features.includes(k) && w > 0) {
      dot += w * 1;
    }
  }

  const baseCosine =
    dot > 0 && normUser > 0 ? dot / (Math.sqrt(normUser) * Math.sqrt(features.length)) : 0;

  let weatherBonus = 0;
  let weatherMatched = false;

  if (weatherCondition === 'rain' || weatherCondition === 'hot') {
    if (item.environment === 'indoor') {
      weatherBonus = 0.35;
      weatherMatched = true;
    } else {
      weatherBonus = -0.25;
    }
  } else {
    if (item.environment === 'outdoor') {
      weatherBonus = 0.22;
      weatherMatched = true;
    }
  }

  return {
    score: baseCosine + weatherBonus,
    weatherMatched,
  };
}

function formatMeetupTime(m: any): string {
  if (m.starts_at) {
    const d = new Date(m.starts_at);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleString('zh-TW', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
    }
  }
  return m.time || '近期舉辦';
}

function looksLikeBusRoute(raw: string): boolean {
  const q = String(raw || '').trim();
  if (!q || q.length > 10) return false;
  if (/^\d{1,4}[A-Za-z東南西北區副直]?$/.test(q)) return true;
  if (/^(紅|藍|綠|棕|橘|小|市民小巴|內科|南軟|跳蛙|F|R|BL|G|BR|O)\s*\d+/i.test(q)) return true;
  if (/幹線$/.test(q)) return true;
  if (q.toUpperCase() === 'TEST') return true;
  return false;
}

type Props = NativeStackScreenProps<RootStackParamList, 'MainExplore'>;

export default function MainExploreScreen({ navigation, route }: Props) {
  const mapRef = useRef<any>(null);
  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['15%', '48%', '76%'], []);
  const [sheetIndex, setSheetIndex] = useState(route?.params?.openAI ? 2 : 1);

  const [isNavigating, setIsNavigating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSuggestions, setSearchSuggestions] = useState<any[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [suppressSuggestions, setSuppressSuggestions] = useState(false);

  const [activeCategory, setActiveCategory] = useState<string>('spot');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeTripRoute, setActiveTripRoute] = useState<any>(null);
  const [trackedBusRoute, setTrackedBusRoute] = useState<{ city: string; name: string } | null>(null);
  const [pendingTripStop, setPendingTripStop] = useState<any>(null);

  // 每 15 秒更新正在追蹤的公車即時位置與站牌到站時間
  useEffect(() => {
    if (!trackedBusRoute) return;
    let cancelled = false;
    const pollBuses = async () => {
      try {
        const [buses, stops] = await Promise.all([
          BusService.getLiveCrossCity(trackedBusRoute.name),
          BusService.getStopsWithEtaCrossCity(trackedBusRoute.name),
        ]);
        if (cancelled) return;
        mapRef.current?.setBuses?.(trackedBusRoute.name, buses, false);
        if (stops.length > 0) {
          mapRef.current?.setBusStops?.(trackedBusRoute.name, stops, false);
        }
      } catch (_) {}
    };
    const timer = setInterval(pollBuses, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [trackedBusRoute]);

  const [dbPlaces, setDbPlaces] = useState<any[]>([]);
  const [approvedMeetups, setApprovedMeetups] = useState<any[]>([]);
  const [busRoutesCache, setBusRoutesCache] = useState<any[]>([]);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState(true);
  const [isLoadingMeetups, setIsLoadingMeetups] = useState(false);
  const [reloadTrigger, setReloadTrigger] = useState(0);
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});

  const { coords, label: placeLabel, isDemo } = useUserLocation();

  const safeCoords = useMemo(
    () =>
      coords && Number.isFinite(coords.latitude) && Number.isFinite(coords.longitude)
        ? coords
        : {
            latitude: DEMO_TAIPEI_STATION.latitude,
            longitude: DEMO_TAIPEI_STATION.longitude,
          },
    [coords]
  );

  const isOutsideTaipei = useMemo(() => {
    if (isDemo || !coords) return false;
    return (
      calcDistanceKm(
        coords.latitude,
        coords.longitude,
        DEMO_TAIPEI_STATION.latitude,
        DEMO_TAIPEI_STATION.longitude
      ) > 30
    );
  }, [coords, isDemo]);

  const anchorCoords = useMemo(
    () =>
      isOutsideTaipei
        ? {
            latitude: DEMO_TAIPEI_STATION.latitude,
            longitude: DEMO_TAIPEI_STATION.longitude,
          }
        : safeCoords,
    [isOutsideTaipei, safeCoords]
  );

  const anchorLat = anchorCoords.latitude;
  const anchorLng = anchorCoords.longitude;

  const [weather, setWeather] = useState<{
    temp: string;
    icon: string;
    desc: string;
    condition: 'rain' | 'hot' | 'pleasant';
  }>({
    temp: '--°C',
    icon: '⛅',
    desc: '載入中',
    condition: 'pleasant',
  });

  const {
    demoMode,
    toggleDemoMode,
    userPrefs,
    swipeCount,
    recordSwipePreference,
    addHistory,
    language,
    t,
    voiceVolume,
    voiceEnabled,
    tripDays,
    addStopToTripDay,
    userProfile,
  } = useAppStore() as any;

  const handleConfirmAddStopToDay = (dayNum: number) => {
    if (!pendingTripStop) return;
    const target = pendingTripStop;
    addStopToTripDay(dayNum, target);
    setPendingTripStop(null);
    Alert.alert(
      '已加入行程',
      `已將「${target.title || target.name}」加入 Day ${dayNum}`,
      [
        { text: '繼續探索', style: 'cancel' },
        { text: '查看行程', onPress: () => navigation.navigate('Trips') },
      ]
    );
  };

  useEffect(() => {
    let cancelled = false;
    fetch(`${BACKEND_BASE_URL}/api/bus/routes`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && Array.isArray(json?.data)) {
          setBusRoutesCache(json.data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const placeGridKey = `${anchorLat.toFixed(3)},${anchorLng.toFixed(3)}`;

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const loadNearbyPlaces = async () => {
      setIsLoadingPlaces(true);
      try {
        const responses = await Promise.all(
          ['spot', 'food'].map((cat) =>
            fetch(
              `${BACKEND_BASE_URL}/api/nearby-places?lat=${anchorLat}&lng=${anchorLng}&category=${cat}`,
              { signal: controller.signal }
            )
              .then((r) => (r.ok ? r.json() : { places: [] }))
              .catch(() => ({ places: [] }))
          )
        );

        if (cancelled) return;

        const mergedRows: any[] = [];
        const seenIds = new Set<string>();
        for (const payload of responses) {
          const list = Array.isArray(payload?.places) ? payload.places : [];
          for (const row of list) {
            if (!row?.id || seenIds.has(row.id)) continue;
            if (row.category !== 'spot' && row.category !== 'food') continue;
            if (Number(row.rating || 4.3) < MIN_QUALITY_RATING) continue;
            seenIds.add(row.id);
            mergedRows.push(row);
          }
        }

        setDbPlaces(mergedRows);
      } catch (err) {
        console.error('載入周邊推薦失敗:', err);
      } finally {
        clearTimeout(timeoutId);
        if (!cancelled) {
          setIsLoadingPlaces(false);
        }
      }
    };

    loadNearbyPlaces();
    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [placeGridKey, anchorLat, anchorLng, reloadTrigger]);

  const loadApprovedMeetups = useCallback(async () => {
    setIsLoadingMeetups(true);
    try {
      let rawList: any[] = [];

      if (typeof (MeetupService as any)?.list === 'function') {
        const res = await (MeetupService as any).list();
        if (Array.isArray(res)) rawList = res;
      } else {
        const res = await fetch(`${BACKEND_BASE_URL}/api/meetups`);
        if (res.ok) {
          const json = await res.json();
          rawList = Array.isArray(json?.data)
            ? json.data
            : Array.isArray(json)
            ? json
            : [];
        }
      }

      const approved = rawList.filter(
        (m: any) =>
          m &&
          (m.status === 'approved' ||
            m.status === 'published' ||
            m.is_approved === true ||
            !m.status)
      );

      setApprovedMeetups(approved);
      mapRef.current?.setMeetups?.(approved);
    } catch (_) {
      setApprovedMeetups([]);
    } finally {
      setIsLoadingMeetups(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadApprovedMeetups();
    }, [loadApprovedMeetups])
  );

  const handleJoinMeetupFromMap = async (card: any) => {
    if (!card?.rawMeetupId) return;
    try {
      await (MeetupService as any).join(
        card.rawMeetupId,
        (userProfile?.name || '探索玩家').trim().slice(0, 30)
      );
      await loadApprovedMeetups();
      Alert.alert('報名成功', `已加入「${card.title}」，可點擊導航前往集合地點！`);
    } catch (err: any) {
      Alert.alert('無法報名', err?.message || '此活動可能已額滿或已報名');
    }
  };

  // 查詢特定公車路線並亮出雙北該路所有班次（去程與返程）
  const handleSelectBusRoute = async (routeName: string) => {
    const clean = String(routeName || '').trim();
    if (!clean) return;
    try {
      const [allBuses, allStops] = await Promise.all([
        BusService.getLiveCrossCity(clean),
        BusService.getStopsWithEtaCrossCity(clean),
      ]);

      if (allBuses.length === 0 && allStops.length === 0) {
        setTrackedBusRoute(null);
        mapRef.current?.clearBuses?.();
        Alert.alert('查無公車路線', `找不到「${clean}」的雙北公車路線或目前無營運資料`);
        return;
      }

      setTrackedBusRoute({ city: 'ALL', name: clean });
      setSuppressSuggestions(true);
      setSearchSuggestions([]);
      sheetRef.current?.snapToIndex(0);
      if (allStops.length > 0) {
        mapRef.current?.setBusStops?.(clean, allStops, allBuses.length === 0);
      }
      if (allBuses.length > 0) {
        mapRef.current?.setBuses?.(clean, allBuses, true);
      } else {
        Alert.alert(
          '目前無執勤班次',
          `已在地圖顯示「${clean}」沿線 ${allStops.length} 個站牌（點擊站牌可看發車／到站狀態）`
        );
      }
    } catch (_) {
      Alert.alert('公車查詢失敗', '暫時無法取得即時公車動態，請稍後再試');
    }
  };

  const meetupCards = useMemo(() => {
    return (approvedMeetups || [])
      .filter((m: any) => m.lat != null && m.lng != null)
      .map((m: any) => {
        const mLat = Number(m.lat);
        const mLng = Number(m.lng);
        const dist = calcDistanceKm(anchorLat, anchorLng, mLat, mLng);
        const fallbackImg = buildPlaceSnapshotUrl(mLng, mLat, 'event');
        const customImg =
          typeof m.image === 'string' &&
          m.image.startsWith('http') &&
          !m.image.includes('unsplash.com')
            ? m.image
            : fallbackImg;
        const locLabel = m.location || m.location_name || '社群揪團活動';
        const timeLabel = formatMeetupTime(m);

        return {
          id: `meetup-${m.id}`,
          rawMeetupId: m.id,
          isHost: Boolean(m.is_host),
          joined: Boolean(m.joined),
          title: m.title,
          category: 'event',
          environment: 'indoor',
          googleRating: 4.9,
          distance_km: Number(dist.toFixed(1)),
          location: locLabel,
          fullAddress: locLabel,
          lat: mLat,
          lng: mLng,
          image: customImg,
          fallbackImage: fallbackImg,
          tags: [
            '官方審核通過',
            `${m.member_count || 1}/${m.max_people || 6}人`,
            m.host_name ? `主揪 ${m.host_name}` : '用戶發起揪團',
          ],
          description: m.description || `集合地點：${locLabel}`,
          review: `時間：${timeLabel} · 地點：${locLabel}`,
        };
      })
      .sort((a, b) => a.distance_km - b.distance_km);
  }, [approvedMeetups, anchorLat, anchorLng]);

  const spotAndFoodCards = useMemo(() => {
    const mapped = (dbPlaces || [])
      .filter((row: any) => row.category === 'spot' || row.category === 'food')
      .map((row: any) => {
        const pLat = Number(row.lat);
        const pLng = Number(row.lng);
        const dist = calcDistanceKm(anchorLat, anchorLng, pLat, pLng);
        const snapshotUrl = buildPlaceSnapshotUrl(pLng, pLat, row.category);
        const rawUrl = String(row.image_url || '');
        const validImage =
          rawUrl.startsWith('http') && !rawUrl.includes('unsplash.com')
            ? rawUrl
            : snapshotUrl;

        return {
          id: row.id,
          title: row.title,
          category: row.category,
          environment: row.environment || 'indoor',
          googleRating: Number(row.rating || 4.3),
          distance_km: Number(dist.toFixed(1)),
          location: row.district || '大台北地區',
          fullAddress: row.full_address || row.district || '',
          lat: pLat,
          lng: pLng,
          image: validImage,
          fallbackImage: snapshotUrl,
          tags: Array.isArray(row.tags) ? row.tags : ['雙北精選'],
          description: row.description || `地址：${row.full_address || row.district}`,
          review: row.opening_hours
            ? `地址：${row.full_address} · 聯絡/時間：${row.opening_hours}`
            : `地址：${row.full_address || row.district}`,
        };
      })
      .sort((a, b) => a.distance_km - b.distance_km);

    const seenTitles = new Set<string>();
    return mapped.filter((item) => {
      if (seenTitles.has(item.title)) return false;
      seenTitles.add(item.title);
      return true;
    });
  }, [dbPlaces, anchorLat, anchorLng]);

  const unifiedPoolRef = useRef<any[]>([]);
  unifiedPoolRef.current = [...meetupCards, ...spotAndFoodCards];

  const busRoutesRef = useRef<any[]>([]);
  busRoutesRef.current = busRoutesCache;

  // 搜尋提示詞（已修復無限渲染問題 + 內建地標秒出 + 後端 /api/geocode + Nominatim 三層保底）
  useEffect(() => {
    if (suppressSuggestions) {
      setSearchSuggestions((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const q = searchQuery.trim();
    if (!q) {
      setSearchSuggestions((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const qNorm = q.toLowerCase().replace(/\s+/g, '');

    // 1. 匹配內建熱門地標（零延遲秒出台北101等正確座標）
    const presetMatches = TAIPEI_PRESET_PLACES.filter(
      (p) =>
        p.title.toLowerCase().replace(/\s+/g, '').includes(qNorm) ||
        p.subtitle.toLowerCase().replace(/\s+/g, '').includes(qNorm)
    ).map((p) => ({
      id: p.id,
      title: p.title,
      subtitle: p.subtitle,
      lat: p.lat,
      lng: p.lng,
      sourceItem: null,
    }));

    // 2. 匹配雙北公車路線
    const seenBusNames = new Set<string>();
    const busMatches: any[] = [];
    for (const r of busRoutesRef.current) {
      const name = String(r.n || '');
      if (!name || seenBusNames.has(name)) continue;
      if (name.toLowerCase().includes(q.toLowerCase())) {
        seenBusNames.add(name);
        busMatches.push({
          id: `bus-${name}`,
          isBus: true,
          busRoute: name,
          title: `🚌 ${name} 號公車`,
          subtitle: `${r.f || ''} ↔ ${r.t || ''} · 點擊在地圖顯示所有班次`,
        });
        if (busMatches.length >= 2) break;
      }
    }

    if (looksLikeBusRoute(q) && !seenBusNames.has(q)) {
      busMatches.unshift({
        id: `bus-direct-${q}`,
        isBus: true,
        busRoute: q,
        title: `🚌 ${q} 公車即時動態`,
        subtitle: '跨台北市與新北市查詢 · 顯示車輛與去返程站牌',
      });
    }

    // 3. 匹配本地景點 / 美食 / 揪團
    const localMatches = unifiedPoolRef.current
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q.toLowerCase()) ||
          item.location.toLowerCase().includes(q.toLowerCase()) ||
          (item.tags || []).some((tag: string) => tag.toLowerCase().includes(q.toLowerCase()))
      )
      .slice(0, 3)
      .map((item) => ({
        id: item.id,
        title: item.title,
        subtitle: `${item.location} · ⭐ ${item.googleRating} · 距${isOutsideTaipei ? '北車' : '您'} ${item.distance_km} km`,
        lat: item.lat,
        lng: item.lng,
        sourceItem: item,
      }));

    const initialCombined = [...presetMatches, ...busMatches, ...localMatches].slice(0, 6);
    setSearchSuggestions(initialCombined);

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearchingPlaces(true);
      try {
        let remoteMatches: any[] = [];

        // 優先呼叫後端 /api/geocode
        const res = await fetch(
          `${BACKEND_BASE_URL}/api/geocode?q=${encodeURIComponent(q)}&lat=${anchorLat}&lng=${anchorLng}`
        ).catch(() => null);
        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          const list = Array.isArray(json?.data) ? json.data : [];
          remoteMatches = list
            .map((item: any, idx: number) => ({
              id: `geo-sug-${item.id || idx}`,
              title: item.name || q,
              subtitle: item.fullAddress || item.name || '台灣',
              lat: Number(item.lat),
              lng: Number(item.lng),
              sourceItem: null,
            }))
            .filter((x: any) => Number.isFinite(x.lat) && Number.isFinite(x.lng));
        }

        // 若後端尚未更新或無回傳，直連 Nominatim 備援
        if (remoteMatches.length === 0) {
          const nomUrl =
            `https://nominatim.openstreetmap.org/search?format=json&countrycodes=tw&accept-language=zh-TW&limit=4&q=${encodeURIComponent(q)}`;
          const nr = await fetch(nomUrl, {
            headers: { 'User-Agent': 'TaipeiDigitalTwinApp/1.0' },
          }).catch(() => null);
          if (nr && nr.ok) {
            const nj = await nr.json().catch(() => []);
            remoteMatches = (Array.isArray(nj) ? nj : [])
              .map((item: any, idx: number) => {
                const parts = String(item.display_name || q).split(',').map((s) => s.trim());
                return {
                  id: `nom-sug-${item.place_id || idx}`,
                  title: parts[0] || q,
                  subtitle: parts.slice(0, 3).join(' · '),
                  lat: Number(item.lat),
                  lng: Number(item.lon),
                  sourceItem: null,
                };
              })
              .filter((x: any) => Number.isFinite(x.lat) && Number.isFinite(x.lng));
          }
        }

        if (!cancelled && remoteMatches.length > 0) {
          const seen = new Set([...presetMatches, ...localMatches].map((x) => x.title));
          const merged = [
            ...presetMatches,
            ...busMatches,
            ...remoteMatches.filter((x: any) => !seen.has(x.title)),
            ...localMatches,
          ].slice(0, 6);
          setSearchSuggestions(merged);
        }
      } catch (_) {
      } finally {
        if (!cancelled) setIsSearchingPlaces(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, suppressSuggestions, isOutsideTaipei, anchorLat, anchorLng]);

  const handleToggleDemoMode = () => {
    const nextIsDemo = toggleDemoMode();
    if (nextIsDemo) {
      Alert.alert(
        '切換成DEMO MODE',
        '預設位置已切換為「台北車站」（25.0478, 121.5170）',
        [{ text: '確定' }]
      );
      mapRef.current?.flyTo?.(
        DEMO_TAIPEI_STATION.latitude,
        DEMO_TAIPEI_STATION.longitude,
        15.5
      );
      if (voiceEnabled && voiceVolume > 0) {
        speakSiriStyle('已切換成 DEMO MODE，目前預設位置為台北車站。', {
          language: 'zh-TW',
          volume: voiceVolume,
        });
      }
    } else {
      Alert.alert(
        '已切回手機即時定位',
        '位置已恢復跟隨手機真實 GPS 定位',
        [{ text: '確定' }]
      );
      if (voiceEnabled && voiceVolume > 0) {
        speakSiriStyle('已恢復跟隨手機即時定位。', {
          language: 'zh-TW',
          volume: voiceVolume,
        });
      }
    }
  };

  const categories = useMemo(
    () => [
      { id: 'spot', label: t.catSpot, icon: 'business-outline' as const },
      { id: 'food', label: t.catFood, icon: 'restaurant-outline' as const },
      { id: 'event', label: t.catEvent, icon: 'sparkles-outline' as const },
    ],
    [t]
  );

  const [reshuffleTick, setReshuffleTick] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);

  useEffect(() => {
    if (route?.params?.openAI) {
      sheetRef.current?.snapToIndex(2);
    }
  }, [route?.params?.openAI]);

  useEffect(() => {
    const params: any = route?.params;
    if (!params) return;

    if (params.busRoute?.name) {
      setSuppressSuggestions(true);
      setSearchSuggestions([]);
      setSearchQuery(params.busRoute.name);
      setTimeout(() => {
        handleSelectBusRoute(params.busRoute.name);
      }, 350);
    }

    if (params.tripDayRoute?.stops?.length > 0) {
      setActiveTripRoute(params.tripDayRoute);
      setTimeout(() => {
        mapRef.current?.showTripRoute?.(params.tripDayRoute.stops);
      }, 350);
    } else if (params.showTrip?.stops?.length > 0) {
      setActiveTripRoute({
        tripTitle: params.showTrip.title || '行程路線',
        day: 1,
        stops: params.showTrip.stops.map((s: any, idx: number) => ({
          id: s.id || `sh-${idx}`,
          name: s.name || s.title,
          lat: s.lat,
          lng: s.lng,
        })),
      });
      setTimeout(() => {
        mapRef.current?.showTripRoute?.(params.showTrip.stops);
      }, 350);
    }

    if (params.focus?.lat && params.focus?.lng) {
      sheetRef.current?.snapToIndex(0);
      setTimeout(() => {
        mapRef.current?.flyTo?.(params.focus.lat, params.focus.lng, 16.5);
      }, 350);
    }

    if (params.navigateSpot) {
      setActiveTripRoute(null);
      setTimeout(() => {
        mapRef.current?.startNavigation?.(params.navigateSpot);
      }, 300);
    }
  }, [route?.params]);

  const safeLat = safeCoords.latitude;
  const safeLng = safeCoords.longitude;
  const weatherGridKey = `${safeLat.toFixed(2)},${safeLng.toFixed(2)}`;

  useEffect(() => {
    let cancelled = false;
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${safeLat}&longitude=${safeLng}&current_weather=true`
    )
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data?.current_weather) {
          const tempNum = Math.round(data.current_weather.temperature);
          const code = data.current_weather.weathercode;
          const isRain = code >= 51;
          const isHot = tempNum >= 32;
          const cond = isRain ? 'rain' : isHot ? 'hot' : 'pleasant';
          const wKey = isRain ? 'drizzle' : isHot ? 'hot' : 'pleasant';
          setWeather({
            temp: `${tempNum}°C`,
            icon: isRain ? '🌧️' : isHot ? '☀️' : '⛅',
            desc: t.weather[wKey].title,
            condition: cond,
          });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [weatherGridKey, safeLat, safeLng, t]);

  const filteredDeck = useMemo(() => {
    const trimmed = searchQuery.trim();
    const isTrackingCurrentRoute =
      Boolean(trackedBusRoute?.name) &&
      trimmed.toLowerCase() === String(trackedBusRoute?.name || '').toLowerCase();
    const q = isTrackingCurrentRoute ? '' : trimmed.toLowerCase();
    const sourcePool = activeCategory === 'event' ? meetupCards : spotAndFoodCards;

    return sourcePool.filter((item) => {
      const matchCat = item.category === activeCategory;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        (item.tags || []).some((tag: string) => tag.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [activeCategory, meetupCards, spotAndFoodCards, searchQuery, trackedBusRoute]);

  const currentCard: any =
    filteredDeck.length > 0 ? filteredDeck[cardIndex % filteredDeck.length] : null;

  const handleStartNavigate = (spot: any) => {
    if (!spot?.lat || !spot?.lng) return;
    setActiveTripRoute(null);
    addHistory({
      title: spot.title || spot.name,
      category:
        spot.category === 'food' ? t.catFood : spot.category === 'event' ? t.catEvent : t.catSpot,
    });
    mapRef.current?.startNavigation(spot);
  };

  const handlePreviewOnMap = (item: any) => {
    if (!item?.lat || !item?.lng) return;
    addHistory({
      title: item.title,
      category:
        item.category === 'food' ? t.catFood : item.category === 'event' ? t.catEvent : t.catSpot,
    });
    sheetRef.current?.snapToIndex(0);
    mapRef.current?.flyTo(item.lat, item.lng, 16.5, item.title);
  };

  const handleSwipeDecision = useCallback(
    (direction: 'left' | 'right') => {
      if (!currentCard) return;
      recordSwipePreference(currentCard.tags || [], currentCard.category, direction);
      setCardIndex((idx) => idx + 1);
    },
    [currentCard, recordSwipePreference]
  );

  const swipeAnim = useRef(new Animated.ValueXY()).current;
  const triggerSwipe = (dir: 'left' | 'right') => {
    const toX = dir === 'right' ? width * 0.9 : -width * 0.9;
    Animated.timing(swipeAnim, {
      toValue: { x: toX, y: 0 },
      duration: 200,
      useNativeDriver: false,
    }).start(() => {
      swipeAnim.setValue({ x: 0, y: 0 });
      handleSwipeDecision(dir);
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12,
        onPanResponderMove: (_, g) => {
          swipeAnim.setValue({ x: g.dx, y: 0 });
        },
        onPanResponderRelease: (_, g) => {
          if (g.dx > SWIPE_THRESHOLD) {
            triggerSwipe('right');
          } else if (g.dx < -SWIPE_THRESHOLD) {
            triggerSwipe('left');
          } else {
            Animated.spring(swipeAnim, {
              toValue: { x: 0, y: 0 },
              friction: 6,
              useNativeDriver: false,
            }).start();
          }
        },
      }),
    [currentCard]
  );

  const aiRecommendations = useMemo(() => {
    const eligiblePool = spotAndFoodCards.filter(
      (item) =>
        (item.googleRating || 0) >= MIN_QUALITY_RATING &&
        item.id !== currentCard?.id
    );

    const hasPositivePref = Object.values(userPrefs || {}).some((v) => Number(v) > 0);

    if (!hasPositivePref) {
      const weatherPreferred = eligiblePool.filter((item) =>
        weather.condition === 'rain' || weather.condition === 'hot'
          ? item.environment === 'indoor'
          : true
      );
      const sourceList = weatherPreferred.length >= 3 ? weatherPreferred : eligiblePool;
      return shuffleArray(sourceList)
        .slice(0, 3)
        .map((item) => ({
          ...item,
          isRandom: true,
          weatherMatched:
            (weather.condition === 'rain' && item.environment === 'indoor') ||
            (weather.condition === 'pleasant' && item.environment === 'outdoor'),
          matchPercent: null,
        }));
    }

    return eligiblePool
      .map((item) => {
        const { score, weatherMatched } = computeWeatherAwareKNNScore(
          userPrefs,
          item,
          weather.condition
        );
        const matchPercent = Math.min(99, Math.max(64, Math.round(62 + score * 36)));
        return {
          ...item,
          isRandom: false,
          weatherMatched,
          simScore: score,
          matchPercent,
        };
      })
      .sort((a, b) => b.simScore - a.simScore)
      .slice(0, 3);
  }, [spotAndFoodCards, userPrefs, currentCard, weather.condition, reshuffleTick]);

  const toggleAudioGuide = () => {
    if (!currentCard) return;
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
    } else {
      if (!voiceEnabled || voiceVolume <= 0) return;
      setIsSpeaking(true);
      speakSiriStyle(`${currentCard.title}。${currentCard.description}`, {
        language,
        volume: voiceVolume,
      });
      setTimeout(() => setIsSpeaking(false), 6000);
    }
  };

  const handleSheetChanges = useCallback((index: number) => {
    setSheetIndex(index);
  }, []);

  const goBackHome = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Home');
    }
  };

  const resolveImageUri = (item: any) =>
    failedImageIds[item.id] ? item.fallbackImage : item.image;

  const shouldShowExploreSheet = !isNavigating && !activeTripRoute;

  return (
    <GestureHandlerRootView style={styles.root}>
      <View style={styles.mapLayer}>
        <MapScreenAny
          ref={mapRef}
          navigation={navigation}
          route={route}
          onNavigationChange={setIsNavigating}
          onClearMap={() => {
            setTrackedBusRoute(null);
            setActiveTripRoute(null);
            setSuppressSuggestions(false);
            setSearchQuery('');
          }}
        />
      </View>

      {!isNavigating && (
        <SafeAreaView style={styles.topOverlay} pointerEvents="box-none">
          <View style={styles.topBarRow}>
            <TouchableOpacity style={styles.whiteCircleBtn} onPress={goBackHome}>
              <Ionicons name="chevron-back" size={20} color="#0F172A" />
            </TouchableOpacity>

            <View style={styles.searchWhiteBar}>
              <Ionicons name="search" size={16} color="#64748B" />
              <TextInput
                style={styles.searchInput}
                placeholder="搜尋地點、美食或公車號（如 307）"
                placeholderTextColor="#94A3B8"
                value={searchQuery}
                returnKeyType="search"
                onFocus={() => setSuppressSuggestions(false)}
                onSubmitEditing={() => {
                  const cleanQ = searchQuery.trim();
                  const exactPreset = TAIPEI_PRESET_PLACES.find(
                    (p) => p.title.toLowerCase() === cleanQ.toLowerCase()
                  );
                  if (!exactPreset && looksLikeBusRoute(cleanQ)) {
                    setSuppressSuggestions(true);
                    setSearchSuggestions([]);
                    handleSelectBusRoute(cleanQ);
                    return;
                  }
                  const exactBus = searchSuggestions.find((s) => s.isBus);
                  if (exactBus) {
                    setSuppressSuggestions(true);
                    setSearchSuggestions([]);
                    handleSelectBusRoute(exactBus.busRoute);
                    return;
                  }
                  const firstPlace = searchSuggestions[0];
                  if (firstPlace && firstPlace.lat && firstPlace.lng) {
                    setSuppressSuggestions(true);
                    setSearchQuery(firstPlace.title);
                    setSearchSuggestions([]);
                    sheetRef.current?.snapToIndex(0);
                    mapRef.current?.flyTo?.(firstPlace.lat, firstPlace.lng, 16.5, firstPlace.title);
                  }
                }}
                onChangeText={(text) => {
                  setSuppressSuggestions(false);
                  setSearchQuery(text);
                  setCardIndex(0);
                }}
              />
              {isSearchingPlaces && (
                <ActivityIndicator size="small" color="#2563EB" style={{ marginRight: 4 }} />
              )}
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    const isTrackingThisRoute =
                      Boolean(trackedBusRoute?.name) &&
                      searchQuery.trim().toLowerCase() ===
                        String(trackedBusRoute?.name || '').toLowerCase();
                    setSearchQuery('');
                    setSearchSuggestions([]);
                    setSuppressSuggestions(true);
                    if (!isTrackingThisRoute) {
                      setTrackedBusRoute(null);
                      mapRef.current?.clearBuses?.();
                    }
                  }}
                >
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={[styles.demoPillBtn, demoMode && styles.demoPillBtnActive]}
              onPress={handleToggleDemoMode}
              activeOpacity={0.85}
            >
              <Text style={[styles.demoPillText, demoMode && styles.demoPillTextActive]}>
                {demoMode ? 'DEMO' : 'GPS'}
              </Text>
            </TouchableOpacity>
          </View>

          {!suppressSuggestions &&
            searchQuery.trim().length > 0 &&
            searchSuggestions.length > 0 && (
              <View style={styles.autocompleteDropdown}>
                <View style={styles.autocompleteHeaderBar}>
                  <Text style={styles.autocompleteHeaderHint}>搜尋建議</Text>
                  <TouchableOpacity
                    style={styles.collapseSuggestionsBtn}
                    onPress={() => {
                      setSuppressSuggestions(true);
                      setSearchSuggestions([]);
                    }}
                  >
                    <Text style={styles.collapseSuggestionsText}>收合清單</Text>
                    <Ionicons name="chevron-up" size={14} color="#475569" />
                  </TouchableOpacity>
                </View>

                {searchSuggestions.map((sug) => (
                  <View key={sug.id} style={styles.autocompleteRow}>
                    <TouchableOpacity
                      style={styles.autocompleteMain}
                      onPress={() => {
                        if (sug.isBus) {
                          setSuppressSuggestions(true);
                          setSearchQuery(sug.busRoute);
                          setSearchSuggestions([]);
                          handleSelectBusRoute(sug.busRoute);
                          return;
                        }
                        setSuppressSuggestions(true);
                        setSearchQuery(sug.title);
                        setSearchSuggestions([]);
                        if (sug.sourceItem) {
                          setActiveCategory(sug.sourceItem.category);
                          const pool =
                            sug.sourceItem.category === 'event' ? meetupCards : spotAndFoodCards;
                          const idx = pool
                            .filter((x) => x.category === sug.sourceItem.category)
                            .findIndex((x) => x.id === sug.sourceItem.id);
                          if (idx >= 0) setCardIndex(idx);
                        }
                        sheetRef.current?.snapToIndex(0);
                        mapRef.current?.flyTo?.(sug.lat, sug.lng, 16.5, sug.title);
                      }}
                    >
                      <Ionicons
                        name={sug.isBus ? 'bus-outline' : 'location-outline'}
                        size={16}
                        color={sug.isBus ? '#D97706' : '#2563EB'}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.autocompleteTitle} numberOfLines={1}>
                          {sug.title}
                        </Text>
                        <Text style={styles.autocompleteSub} numberOfLines={1}>
                          {sug.subtitle}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    {!sug.isBus && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <TouchableOpacity
                          style={styles.autocompleteAddTripBtn}
                          onPress={() => {
                            setSuppressSuggestions(true);
                            setSearchSuggestions([]);
                            setPendingTripStop({
                              title: sug.title,
                              lat: sug.lat,
                              lng: sug.lng,
                              location: sug.subtitle,
                              category: 'spot',
                            });
                          }}
                        >
                          <Text style={styles.autocompleteAddTripText}>＋行程</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.autocompleteNavBtn}
                          onPress={() => {
                            setSuppressSuggestions(true);
                            setSearchSuggestions([]);
                            handleStartNavigate({
                              title: sug.title,
                              lat: sug.lat,
                              lng: sug.lng,
                              category: 'spot',
                            });
                          }}
                        >
                          <Ionicons name="navigate" size={13} color="#FFFFFF" />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}

          {!activeTripRoute && (
            <View style={styles.categoryRow}>
              {categories.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    activeOpacity={0.85}
                    style={[styles.categoryChip, isActive && styles.categoryChipActive]}
                    onPress={() => {
                      setActiveCategory(cat.id);
                      setCardIndex(0);
                      setTrackedBusRoute(null);
                      mapRef.current?.clearBuses?.();
                      if (cat.id === 'event') {
                        loadApprovedMeetups();
                      }
                    }}
                  >
                    <Ionicons
                      name={cat.icon}
                      size={15}
                      color={isActive ? '#FFFFFF' : '#475569'}
                    />
                    <Text
                      style={[
                        styles.categoryText,
                        isActive && styles.categoryTextActive,
                      ]}
                    >
                      {cat.label}
                    </Text>
                    {cat.id === 'event' && approvedMeetups.length > 0 && (
                      <View style={styles.meetupCountDot}>
                        <Text style={styles.meetupCountText}>{approvedMeetups.length}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {isOutsideTaipei && !activeTripRoute && (
            <View style={styles.remotePreviewBanner}>
              <Ionicons name="compass-outline" size={14} color="#1D4ED8" />
              <Text style={styles.remotePreviewText} numberOfLines={1}>
                目前位於{placeLabel || '外縣市'} · 正在遠端預覽「台北數位孿生」（距離以台北車站計算）
              </Text>
            </View>
          )}

          {activeTripRoute && (
            <View style={styles.tripRouteBanner}>
              <View style={styles.tripRouteHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                  <Ionicons name="map" size={15} color="#003580" />
                  <Text style={styles.tripRouteTitle} numberOfLines={1}>
                    {activeTripRoute.tripTitle} · Day {activeTripRoute.day} (
                    {activeTripRoute.stops.length} {t.stopsCountUnit})
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.exitTripRouteBtn}
                  onPress={() => {
                    setActiveTripRoute(null);
                    setSheetIndex(1);
                    mapRef.current?.clearTripRoute?.();
                  }}
                >
                  <Text style={styles.exitTripRouteText}>{t.endRouteBtn}</Text>
                  <Ionicons name="close-circle" size={17} color="#DC2626" />
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingTop: 8 }}
              >
                {activeTripRoute.stops.map((st: any, idx: number) => (
                  <TouchableOpacity
                    key={st.id}
                    style={styles.tripStopChip}
                    onPress={() => handleStartNavigate(st)}
                  >
                    <Text style={styles.tripStopNum}>#{idx + 1}</Text>
                    <Text style={styles.tripStopName}>{st.name}</Text>
                    <Ionicons name="navigate" size={12} color="#006CE4" />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </SafeAreaView>
      )}

      {shouldShowExploreSheet && (
        <BottomSheet
          ref={sheetRef}
          index={sheetIndex}
          snapPoints={snapPoints}
          topInset={136}
          onChange={handleSheetChanges}
          handleIndicatorStyle={styles.handleIndicator}
          backgroundStyle={styles.whiteSheetBg}
        >
          <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
            {!currentCard ? (
              <View style={{ paddingVertical: 28, alignItems: 'center', gap: 10 }}>
                {activeCategory === 'event' ? (
                  isLoadingMeetups ? (
                    <>
                      <ActivityIndicator size="small" color="#7C3AED" />
                      <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '600' }}>
                        正在檢查已審核通過的揪團活動...
                      </Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="people-outline" size={28} color="#94A3B8" />
                      <Text style={{ fontSize: 13.5, color: '#334155', fontWeight: '700' }}>
                        目前尚無經後端審核通過的揪團活動
                      </Text>
                      <Text style={{ fontSize: 12, color: '#64748B', textAlign: 'center' }}>
                        用戶發起 Meetup 並通過後端 Approve 後，會自動顯示於此分頁與地圖上
                      </Text>
                      <TouchableOpacity
                        style={[styles.retryBtn, { backgroundColor: '#7C3AED' }]}
                        onPress={loadApprovedMeetups}
                      >
                        <Ionicons name="refresh" size={14} color="#FFFFFF" />
                        <Text style={styles.retryBtnText}>重新整理活動</Text>
                      </TouchableOpacity>
                    </>
                  )
                ) : isLoadingPlaces ? (
                  <>
                    <ActivityIndicator size="small" color="#2563EB" />
                    <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '600' }}>
                      正在即時搜尋周邊地點...
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '600' }}>
                      目前周邊暫無搜尋結果（若 Render 剛喚醒請再按一次）
                    </Text>
                    <TouchableOpacity
                      style={styles.retryBtn}
                      onPress={() => setReloadTrigger((v) => v + 1)}
                    >
                      <Ionicons name="refresh" size={14} color="#FFFFFF" />
                      <Text style={styles.retryBtnText}>重新搜尋</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            ) : (
              <>
                <View style={styles.headerRow}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.spotTitle} numberOfLines={1}>
                      {currentCard.title}
                    </Text>
                    <View style={styles.metaRow}>
                      <Ionicons name="star" size={13} color="#F59E0B" />
                      <Text style={styles.ratingText}>{currentCard.googleRating}</Text>
                      <Text style={styles.spotDistance} numberOfLines={1}>
                        · {currentCard.location} · 距{isOutsideTaipei ? '北車' : '您'}{' '}
                        {currentCard.distance_km} km ·{' '}
                        {currentCard.environment === 'indoor' ? t.indoorTag : t.outdoorTag}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.headerActions}>
                    <TouchableOpacity
                      style={styles.subtleIconBtn}
                      onPress={() => handlePreviewOnMap(currentCard)}
                    >
                      <Ionicons name="locate-outline" size={18} color="#0F172A" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.subtleIconBtn}
                      onPress={toggleAudioGuide}
                    >
                      <Ionicons
                        name={isSpeaking ? 'stop-circle' : 'volume-high-outline'}
                        size={18}
                        color={isSpeaking ? '#EF4444' : '#2563EB'}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.addTripIconBtn}
                      onPress={() => setPendingTripStop(currentCard)}
                    >
                      <Ionicons name="add-circle-outline" size={18} color="#2563EB" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.navStartBtn}
                      onPress={() => handleStartNavigate(currentCard)}
                    >
                      <Ionicons name="navigate" size={14} color="#FFFFFF" />
                      <Text style={styles.navStartBtnText}>{t.navBtn}</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {sheetIndex >= 1 && (
                  <Animated.View
                    {...panResponder.panHandlers}
                    style={[
                      styles.whiteFeatureCard,
                      { transform: [{ translateX: swipeAnim.x }] },
                    ]}
                  >
                    <View style={styles.cardTopSplit}>
                      <Image
                        source={{ uri: resolveImageUri(currentCard) }}
                        style={styles.leftSquareImage}
                        onError={() =>
                          setFailedImageIds((prev) => ({ ...prev, [currentCard.id]: true }))
                        }
                      />
                      <View style={styles.rightInfoCol}>
                        <View style={styles.tagGrid}>
                          {(currentCard.tags || []).slice(0, 3).map((tag: string, idx: number) => (
                            <View key={idx} style={styles.lightTagBox}>
                              <Text style={styles.lightTagText}>#{tag}</Text>
                            </View>
                          ))}
                        </View>
                        <Text style={styles.cardDescText} numberOfLines={4}>
                          {currentCard.description}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.commentBox}>
                      <Text style={styles.commentLabel}>
                        {currentCard.category === 'event' ? '揪團資訊' : '地點資訊'}
                      </Text>
                      <Text style={styles.commentText} numberOfLines={2}>
                        {currentCard.review}
                      </Text>
                    </View>

                    <View style={styles.swipeActionRow}>
                      <TouchableOpacity
                        style={styles.passLightBtn}
                        onPress={() => triggerSwipe('left')}
                      >
                        <Ionicons name="close" size={16} color="#64748B" />
                        <Text style={styles.passLightText}>{t.skipBtn}</Text>
                      </TouchableOpacity>
                      {currentCard.category === 'event' ? (
                        <TouchableOpacity
                          style={[
                            styles.likeLightBtn,
                            (currentCard.isHost || currentCard.joined) && {
                              backgroundColor: '#ECFDF5',
                              borderColor: '#A7F3D0',
                            },
                          ]}
                          disabled={currentCard.isHost || currentCard.joined}
                          onPress={() => handleJoinMeetupFromMap(currentCard)}
                        >
                          <Ionicons
                            name={
                              currentCard.isHost || currentCard.joined
                                ? 'checkmark-circle'
                                : 'hand-right-outline'
                            }
                            size={15}
                            color={currentCard.isHost || currentCard.joined ? '#059669' : '#2563EB'}
                          />
                          <Text
                            style={[
                              styles.likeLightText,
                              (currentCard.isHost || currentCard.joined) && { color: '#059669' },
                            ]}
                          >
                            {(() => {
                              const btnDict: Record<string, { host: string; joined: string; join: string }> = {
                                'zh-TW': { host: '我是主揪', joined: '已報名參加', join: '報名參加' },
                                'en-US': { host: 'Hosting', joined: 'Joined', join: 'Join Meetup' },
                                'ja-JP': { host: '主催者', joined: '参加済み', join: '参加する' },
                                'ko-KR': { host: '호스트', joined: '참여 완료', join: '참여하기' },
                              };
                              const d = btnDict[language] || btnDict['zh-TW'];
                              return currentCard.isHost ? d.host : currentCard.joined ? d.joined : d.join;
                            })()}
                          </Text>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          style={styles.likeLightBtn}
                          onPress={() => triggerSwipe('right')}
                        >
                          <Ionicons name="heart" size={15} color="#2563EB" />
                          <Text style={styles.likeLightText}>{t.likeBtn}</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </Animated.View>
                )}

                {sheetIndex >= 1 && activeCategory !== 'event' && aiRecommendations.length > 0 && (
                  <View style={styles.knnSection}>
                    <View style={styles.aiBadgeHeader}>
                      <View style={styles.aiPill}>
                        <Ionicons name="sparkles" size={13} color="#2563EB" />
                        <Text style={styles.aiPillText} numberOfLines={1}>
                          {swipeCount === 0
                            ? 'AI 智慧為您推薦'
                            : `AI 個人化精選 (${swipeCount})`}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.reshuffleBtn}
                        onPress={() => setReshuffleTick((tick) => tick + 1)}
                      >
                        <Ionicons name="refresh" size={13} color="#475569" />
                        <Text style={styles.reshuffleText}>{t.reshuffleBtn}</Text>
                      </TouchableOpacity>
                    </View>

                    {aiRecommendations.map((rec: any) => (
                      <View key={rec.id} style={styles.knnWhiteCard}>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => {
                            setActiveCategory(rec.category);
                            const idx = spotAndFoodCards
                              .filter((x) => x.category === rec.category)
                              .findIndex((x) => x.id === rec.id);
                            if (idx >= 0) setCardIndex(idx);
                            handlePreviewOnMap(rec);
                          }}
                        >
                          <View style={styles.cardTopSplit}>
                            <Image
                              source={{ uri: resolveImageUri(rec) }}
                              style={styles.leftSquareImage}
                              onError={() =>
                                setFailedImageIds((prev) => ({ ...prev, [rec.id]: true }))
                              }
                            />
                            <View style={styles.rightInfoCol}>
                              <View style={styles.knnTitleRow}>
                                <View style={styles.catTypeBadge}>
                                  <Text style={styles.catTypeBadgeText}>
                                    {rec.category === 'food' ? t.catFood : t.catSpot}
                                  </Text>
                                </View>
                                <Text style={styles.knnCardTitle} numberOfLines={1}>
                                  {rec.title}
                                </Text>
                                <TouchableOpacity
                                  style={styles.miniAddTripBtn}
                                  onPress={() => setPendingTripStop(rec)}
                                >
                                  <Text style={styles.miniAddTripText}>＋行程</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={styles.miniNavBtn}
                                  onPress={() => handleStartNavigate(rec)}
                                >
                                  <Ionicons name="navigate" size={11} color="#FFFFFF" />
                                  <Text style={styles.miniNavText}>{t.navBtn}</Text>
                                </TouchableOpacity>
                              </View>

                              <View style={styles.googleSubRow}>
                                <Ionicons name="star" size={12} color="#F59E0B" />
                                <Text style={styles.googleSubText}>
                                  {rec.googleRating} · {rec.distance_km} km ·{' '}
                                  {rec.environment === 'indoor' ? t.indoorTag : t.outdoorTag}
                                </Text>
                              </View>

                              <View style={styles.tagGrid}>
                                {(rec.tags || []).slice(0, 3).map((tag: string, i: number) => (
                                  <View key={i} style={styles.lightTagBox}>
                                    <Text style={styles.lightTagText}>#{tag}</Text>
                                  </View>
                                ))}
                              </View>
                            </View>
                          </View>
                        </TouchableOpacity>

                        <View style={styles.commentBox}>
                          <Text style={styles.commentLabel}>
                            {rec.isRandom ? rec.location : `${rec.location} · 契合度 ${rec.matchPercent}%`}
                          </Text>
                          <Text style={styles.commentText} numberOfLines={2}>
                            {rec.description}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}
          </BottomSheetScrollView>
        </BottomSheet>
      )}

      <Modal
        visible={Boolean(pendingTripStop)}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingTripStop(null)}
      >
        <View style={styles.dayPickerBackdrop}>
          <View style={styles.dayPickerCard}>
            <Text style={styles.dayPickerTitle}>加入哪一天行程？</Text>
            <Text style={styles.dayPickerSub} numberOfLines={1}>
              📍 {pendingTripStop?.title || pendingTripStop?.name}
            </Text>

            <View style={{ gap: 8, marginVertical: 14 }}>
              {(tripDays || [{ day: 1, stops: [] }]).map((d: any) => (
                <TouchableOpacity
                  key={d.day}
                  style={styles.dayOptionBtn}
                  onPress={() => handleConfirmAddStopToDay(d.day)}
                >
                  <Text style={styles.dayOptionText}>
                    Day {d.day}（目前 {d.stops?.length || 0} 站）
                  </Text>
                  <Ionicons name="add-circle" size={18} color="#2563EB" />
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={[styles.dayOptionBtn, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}
                onPress={() => handleConfirmAddStopToDay((tripDays?.length || 1) + 1)}
              >
                <Text style={[styles.dayOptionText, { color: '#1D4ED8' }]}>
                  ＋ 新增 Day {(tripDays?.length || 1) + 1} 並加入
                </Text>
                <Ionicons name="calendar-outline" size={17} color="#1D4ED8" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.dayPickerCancelBtn}
              onPress={() => setPendingTripStop(null)}
            >
              <Text style={styles.dayPickerCancelText}>取消</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width, height, backgroundColor: '#F5F7FA' },
  mapLayer: { flex: 1, width, height },
  topOverlay: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  topBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginTop: 6,
    gap: 6,
  },
  whiteCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  searchWhiteBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    height: 38,
    borderRadius: 19,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  searchInput: { flex: 1, marginLeft: 6, fontSize: 12.5, color: '#0F172A' },
  autocompleteDropdown: {
    marginHorizontal: 14,
    marginTop: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 8,
  },
  autocompleteHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  autocompleteHeaderHint: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  collapseSuggestionsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  collapseSuggestionsText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  autocompleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 8,
  },
  autocompleteMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  autocompleteTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  autocompleteSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  autocompleteNavBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoPillBtn: {
    height: 38,
    paddingHorizontal: 10,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  demoPillBtnActive: {
    backgroundColor: '#D97706',
    borderColor: '#D97706',
  },
  demoPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F172A',
  },
  demoPillTextActive: {
    color: '#FFFFFF',
  },
  categoryRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingTop: 10,
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  categoryChipActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  categoryText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  categoryTextActive: { color: '#FFFFFF', fontWeight: '700' },
  meetupCountDot: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    marginLeft: 2,
  },
  meetupCountText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  remotePreviewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: 14,
    marginTop: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  remotePreviewText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '600',
    color: '#1E40AF',
  },
  tripRouteBanner: {
    marginHorizontal: 14,
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  tripRouteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tripRouteTitle: { fontSize: 13, fontWeight: '800', color: '#003580', flex: 1 },
  exitTripRouteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  exitTripRouteText: { fontSize: 11.5, fontWeight: '800', color: '#DC2626' },
  tripStopChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  tripStopNum: { fontSize: 11, fontWeight: '800', color: '#003580' },
  tripStopName: { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  whiteSheetBg: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 12,
  },
  handleIndicator: { backgroundColor: '#CBD5E1', width: 40 },
  sheetContent: { paddingHorizontal: 18, paddingBottom: 44 },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  retryBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  spotTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A', letterSpacing: -0.3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  ratingText: { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  spotDistance: { fontSize: 11.5, color: '#64748B', flexShrink: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  subtleIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navStartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0F172A',
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 18,
  },
  navStartBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  whiteFeatureCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 22,
    padding: 14,
    marginBottom: 16,
  },
  cardTopSplit: { flexDirection: 'row', gap: 12 },
  leftSquareImage: { width: 90, height: 90, borderRadius: 16, backgroundColor: '#E2E8F0' },
  rightInfoCol: { flex: 1, justifyContent: 'space-between' },
  tagGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  lightTagBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  lightTagText: { fontSize: 11, color: '#475569', fontWeight: '600' },
  cardDescText: { fontSize: 12, color: '#475569', lineHeight: 17, marginTop: 4 },
  commentBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  commentLabel: { fontSize: 11, fontWeight: '700', color: '#0F172A', marginBottom: 2 },
  commentText: { fontSize: 12, color: '#64748B', lineHeight: 17 },
  swipeActionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  passLightBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  passLightText: { color: '#64748B', fontSize: 13, fontWeight: '700' },
  likeLightBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  likeLightText: { color: '#2563EB', fontSize: 13, fontWeight: '700' },
  knnSection: { gap: 10 },
  aiBadgeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 2,
  },
  aiPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  aiPillText: { color: '#1E3A8A', fontSize: 11.5, fontWeight: '700', flex: 1 },
  reshuffleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  reshuffleText: { color: '#475569', fontSize: 11, fontWeight: '600' },
  knnWhiteCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 20,
    padding: 14,
  },
  knnTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 6,
  },
  catTypeBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  catTypeBadgeText: { fontSize: 10, fontWeight: '700', color: '#475569' },
  knnCardTitle: { flex: 1, fontSize: 14, fontWeight: '800', color: '#0F172A' },
  googleSubRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 },
  googleSubText: { fontSize: 11, color: '#475569', fontWeight: '600' },
  miniNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#0F172A',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  miniNavText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  autocompleteAddTripBtn: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 8,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autocompleteAddTripText: { fontSize: 11.5, fontWeight: '800', color: '#2563EB' },
  addTripIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniAddTripBtn: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 10,
  },
  miniAddTripText: { color: '#2563EB', fontSize: 10.5, fontWeight: '800' },
  dayPickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  dayPickerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 20,
  },
  dayPickerTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  dayPickerSub: { fontSize: 13, color: '#475569', marginTop: 4 },
  dayOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dayOptionText: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  dayPickerCancelBtn: {
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayPickerCancelText: { fontSize: 14, fontWeight: '700', color: '#475569' },
});