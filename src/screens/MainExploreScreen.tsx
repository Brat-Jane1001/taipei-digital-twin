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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';

import MapScreen from './MapScreen';
<<<<<<< Updated upstream
import { useAppStore, speakSiriStyle } from '../store/appStore';
=======
import { useAppStore, speakSiriStyle, DEMO_TAIPEI_STATION } from '../store/appStore';
import useUserLocation from '../hooks/useUserLocation';
import MeetupService from '../services/MeetupService';
import BusService from '../services/BusService';
>>>>>>> Stashed changes

const { width, height } = Dimensions.get('window');
const SWIPE_THRESHOLD = width * 0.22;

<<<<<<< Updated upstream
const HIGH_RATING_PLACES = [
  {
    id: 'gm-sp-1',
    title: '台北 101 觀景台',
    category: 'spot',
    environment: 'indoor',
    googleRating: 4.6,
    reviewCount: 68500,
    distance_km: 4.8,
    location: '信義區',
    lat: 25.0339,
    lng: 121.5645,
    image: 'https://images.unsplash.com/photo-1508964942454-1a56651d54ac?w=800',
    tags: ['室內觀景', '地標建築', '雨天首選', '城市夜景'],
    description:
      '台灣最具代表性摩天大樓，89 樓室內觀景台全天候不受天氣影響，可 360 度俯瞰台北盆地。',
    review: 'Google 精選評論：下雨天來室內看雲霧繚繞的台北也別有一番風味，動線規劃極佳。',
  },
  {
    id: 'gm-sp-2',
    title: '國立故宮博物院',
    category: 'spot',
    environment: 'indoor',
    googleRating: 4.6,
    reviewCount: 41200,
    distance_km: 6.9,
    location: '士林區',
    lat: 25.1023,
    lng: 121.5485,
    image: 'https://images.unsplash.com/photo-1552993873-0dd1110e025f?w=800',
    tags: ['歷史文物', '室內展館', '雨天首選', '深度文化'],
    description:
      '世界級中華藝術文化殿堂，館藏翠玉白菜與肉形石等國寶，冷氣恆溫適合半日深度參觀。',
    review: 'Google 精選評論：館藏極為豐富，語音導覽解說詳細，非常適合安排一個下午慢慢看。',
  },
  {
    id: 'gm-sp-3',
    title: '松山文創園區',
    category: 'spot',
    environment: 'indoor',
    googleRating: 4.5,
    reviewCount: 34800,
    distance_km: 3.9,
    location: '信義區',
    lat: 25.0439,
    lng: 121.5605,
    image: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800',
    tags: ['文創設計', '室內展館', '手作體驗', '咖啡廳'],
    description:
      '日治時期菸廠古蹟轉型，製菸工廠長廊與誠品松菸提供大量室內展覽與設計選物空間。',
    review: 'Google 精選評論：老建築與現代設計結合得很好，就算外面飄雨也能在室內逛很久。',
  },
  {
    id: 'gm-sp-4',
    title: '大安森林公園',
    category: 'spot',
    environment: 'outdoor',
    googleRating: 4.6,
    reviewCount: 39600,
    distance_km: 2.7,
    location: '大安區',
    lat: 25.0301,
    lng: 121.5356,
    image: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?w=800',
    tags: ['戶外綠地', '晴天散步', '生態池', '野餐放空'],
    description:
      '台北市中心「都市之肺」，擁有大面積草坪、生態水池與林蔭步道，晴天散步極為舒適。',
    review: 'Google 精選評論：天氣好時在草地上曬太陽、看松鼠與水鳥非常療癒。',
  },
  {
    id: 'gm-fd-1',
    title: '鼎泰豐 信義店 / 新生店',
    category: 'food',
    environment: 'indoor',
    googleRating: 4.6,
    reviewCount: 24300,
    distance_km: 2.2,
    location: '大安區',
    lat: 25.0338,
    lng: 121.5326,
    image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800',
    tags: ['米其林推薦', '室內餐廳', '小籠包', '精緻台菜'],
    description:
      '享譽國際的黃金 18 摺小籠包與排骨蛋炒飯，全室內舒適冷氣空間，無論晴雨都是首選。',
    review: 'Google 精選評論：服務與餐點品質十年如一日，小籠包皮薄多汁必點。',
  },
  {
    id: 'gm-fd-2',
    title: '阜杭豆漿（華山市場）',
    category: 'food',
    environment: 'indoor',
    googleRating: 4.2,
    reviewCount: 19800,
    distance_km: 1.5,
    location: '中正區',
    lat: 25.0442,
    lng: 121.5248,
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800',
    tags: ['米其林必比登', '室內美食街', '傳統早餐', '厚餅夾蛋'],
    description:
      '連續多年獲米其林必比登推介，位於華山市場二樓室內美食廣場，厚燒餅與鹹豆漿人氣極高。',
    review: 'Google 精選評論：樓梯排隊都在室內不用淋雨，厚餅夾油條現烤超香。',
  },
  {
    id: 'gm-fd-3',
    title: '林東芳牛肉麵',
    category: 'food',
    environment: 'indoor',
    googleRating: 4.2,
    reviewCount: 13600,
    distance_km: 3.1,
    location: '中山區',
    lat: 25.0468,
    lng: 121.5435,
    image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=800',
    tags: ['老字號牛肉麵', '室內用餐', '雨天暖胃', '花干必點'],
    description:
      '台北經典半筋半肉牛肉麵，湯頭清甜帶有中藥香氣，搭配特製牛油與滷花干，雨天來一碗最暖胃。',
    review: 'Google 精選評論：下雨微涼的天氣喝一口熱騰騰牛骨湯超級滿足！',
  },
  {
    id: 'gm-ev-1',
    title: '華山 1914 文化創意產業園區特展',
    category: 'event',
    environment: 'indoor',
    googleRating: 4.5,
    reviewCount: 46200,
    distance_km: 1.8,
    location: '中正區',
    lat: 25.0441,
    lng: 121.5294,
    image: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800',
    tags: ['室內特展', '文創市集', '藝文演出', '雨天備案'],
    description:
      '倉庫群內常設多檔國際插畫、設計與沉浸式光影室內特展，週末另有戶外草地活動。',
    review: 'Google 精選評論：每個週末都有不同主題展覽，室內看展不受天氣影響。',
  },
];

=======
const MAPBOX_TOKEN =
  process.env.EXPO_PUBLIC_MAPBOX_TOKEN ||
  'pk.eyJ1IjoiY29vbGVzdDEwMDEiLCJhIjoiY21uYmY2cnNpMHRiaDJxcTI4NHRmbnB2MSJ9.wFN8MhodEVQ04Rp17A4V8A';

const BACKEND_BASE_URL = 'https://tpdgt.onrender.com';
const MIN_QUALITY_RATING = 4.0;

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

function looksLikeBusRoute(input: string): boolean {
  const s = input.trim();
  if (!s) return false;
  return /^(\d{1,4}[A-Za-z區副延]?|[紅藍綠棕橘黃小F]\d{1,3}[A-Za-z區副]?|.+幹線|市民小巴\d+|內科通勤專車\d+)$/.test(s);
}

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

>>>>>>> Stashed changes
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
    const w = userVector[k];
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

type Props = NativeStackScreenProps<RootStackParamList, 'MainExplore'>;

export default function MainExploreScreen({ navigation, route }: Props) {
  const mapRef = useRef<any>(null);
  const sheetRef = useRef<BottomSheet>(null);
  const skipNextSearchRef = useRef(false);
  const speechTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const snapPoints = useMemo(() => ['16%', '54%', '88%'], []);
  const [sheetIndex, setSheetIndex] = useState((route?.params as any)?.openAI ? 2 : 1);

  const [isNavigating, setIsNavigating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('spot');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeTripRoute, setActiveTripRoute] = useState<any>(null);
<<<<<<< Updated upstream
=======
  const [trackedBusRoute, setTrackedBusRoute] = useState<{ city: string; name: string } | null>(null);
  const [pickForDay, setPickForDay] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
      Speech.stop();
    };
  }, []);

  useEffect(() => {
    if (!trackedBusRoute) return;
    let cancelled = false;
    const pollBuses = async () => {
      try {
        const targetCity = trackedBusRoute.city === 'ALL' ? 'Taipei' : trackedBusRoute.city;
        const [liveRes, stopsRes] = await Promise.all([
          BusService.live(targetCity, trackedBusRoute.name),
          BusService.stops(targetCity, trackedBusRoute.name).catch(() => ({ stops: [] })),
        ]);
        if (cancelled) return;
        mapRef.current?.setBuses?.(trackedBusRoute.name, liveRes.buses || [], false);
        if (Array.isArray(stopsRes?.stops) && stopsRes.stops.length > 0) {
          mapRef.current?.setBusStops?.(stopsRes.stops, false);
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
>>>>>>> Stashed changes

  const [weather, setWeather] = useState<{
    temp: string;
    icon: string;
    desc: string;
    condition: 'rain' | 'hot' | 'pleasant';
  }>({
    temp: '22°C',
    icon: '⛅',
    desc: '22°C',
    condition: 'pleasant',
  });

  const {
    events,
    userPrefs,
    swipeCount,
    recordSwipePreference,
    addHistory,
    setTripDays,
    language,
    t,
    voiceVolume,
    voiceEnabled,
  } = useAppStore() as any;

<<<<<<< Updated upstream
=======
  useEffect(() => {
    let cancelled = false;
    BusService.getRoutes()
      .then((res) => {
        if (!cancelled && Array.isArray(res?.routes)) {
          setBusRoutesCache(res.routes);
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

  const handleSelectBusRoute = async (routeName: string, preferredCity?: string) => {
    const cleanRoute = String(routeName || '').trim();
    if (!cleanRoute) return;
    try {
      const targetCity = preferredCity && preferredCity !== 'ALL' ? preferredCity : 'Taipei';
      const [liveRes, stopsRes] = await Promise.all([
        BusService.live(targetCity, cleanRoute),
        BusService.stops(targetCity, cleanRoute).catch(() => ({ stops: [] })),
      ]);

      const allBuses = Array.isArray(liveRes?.buses) ? liveRes.buses : [];
      const allStops = Array.isArray(stopsRes?.stops) ? stopsRes.stops : [];

      if (allBuses.length === 0 && allStops.length === 0) {
        setTrackedBusRoute(null);
        mapRef.current?.clearBuses?.();
        Alert.alert('目前無執勤班次', `「${cleanRoute}」公車目前線上無執勤車輛或查無路線`);
        return;
      }

      setTrackedBusRoute({ city: liveRes.resolvedCity || targetCity, name: cleanRoute });
      sheetRef.current?.snapToIndex(0);

      if (allStops.length > 0) {
        mapRef.current?.setBusStops?.(allStops, allBuses.length === 0);
      }
      mapRef.current?.setBuses?.(cleanRoute, allBuses, allBuses.length > 0);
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

  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }

    const q = searchQuery.trim();
    if (!q) {
      setSearchSuggestions((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const qNorm = q.toLowerCase().replace(/\s+/g, '');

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

    const seenBusNames = new Set<string>();
    const busMatches: any[] = [];
    for (const r of busRoutesRef.current) {
      const name = String(r.name || r.n || '');
      if (!name || seenBusNames.has(name)) continue;
      if (name.toLowerCase().includes(q.toLowerCase())) {
        seenBusNames.add(name);
        busMatches.push({
          id: `bus-${name}`,
          isBus: true,
          busRoute: name,
          title: `🚌 ${name} 號公車`,
          subtitle: `${r.from || r.f || ''} ↔ ${r.to || r.t || ''} · 點擊在地圖顯示所有班次`,
        });
        if (busMatches.length >= 3) break;
      }
    }

    if (busMatches.length === 0 && looksLikeBusRoute(q)) {
      busMatches.push({
        id: `bus-direct-${q}`,
        isBus: true,
        busRoute: q,
        title: `🚌 追蹤「${q}」公車即時動態`,
        subtitle: '點擊直接在地圖顯示雙北全線班次與站牌',
      });
    }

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

    const initialCombined = [...busMatches, ...presetMatches, ...localMatches].slice(0, 6);
    setSearchSuggestions(initialCombined);

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearchingPlaces(true);
      try {
        let remoteMatches: any[] = [];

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
          const seen = new Set(
            [...busMatches, ...presetMatches, ...localMatches].map((x) => x.title)
          );
          const merged = [
            ...busMatches,
            ...presetMatches,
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
  }, [searchQuery, isOutsideTaipei, anchorLat, anchorLng]);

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

>>>>>>> Stashed changes
  const categories = useMemo(
    () => [
      { id: 'spot', label: t.catSpot, icon: 'business-outline' as const },
      { id: 'food', label: t.catFood, icon: 'restaurant-outline' as const },
      { id: 'event', label: t.catEvent, icon: 'sparkles-outline' as const },
    ],
    [t]
  );

  const unifiedPool = useMemo(() => {
    const mapEvents = (events || []).map((ev: any) => {
      const isFood = ev.tags?.includes('food') || ev.category === 'food';
      const isEvent = ev.tags?.includes('music') || ev.tags?.includes('art');
      return {
        id: `map-${ev.id}`,
        title: ev.title,
        category: isFood ? 'food' : isEvent ? 'event' : 'spot',
        environment: isFood ? 'indoor' : 'outdoor',
        googleRating: 4.5,
        reviewCount: 3200,
        distance_km: 1.2,
        location: 'Taipei',
        lat: ev.lat,
        lng: ev.lng,
        image:
          ev.image ||
          (isFood
            ? 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800'
            : 'https://images.unsplash.com/photo-1524661135-423995f22d0b?w=800'),
        tags: ev.tags?.length
          ? ev.tags
          : isFood
          ? ['在地小吃', '室內用餐']
          : ['歷史古蹟', '文化散步'],
        description:
          ev.description || 'Google Maps 高人氣探索地點，支援即時路線規劃與語音導覽。',
        review: 'Google 精選評論：台北必訪高評價熱門地標。',
      };
    });

    const seenTitles = new Set(HIGH_RATING_PLACES.map((x) => x.title));
    const uniqueMapEvents = mapEvents.filter((x: any) => !seenTitles.has(x.title));
    return shuffleArray([...HIGH_RATING_PLACES, ...uniqueMapEvents]);
  }, [events]);

  const [reshuffleTick, setReshuffleTick] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);

  useEffect(() => {
    if ((route?.params as any)?.openAI) {
      sheetRef.current?.snapToIndex(2);
    }
  }, [(route?.params as any)?.openAI]);

  useEffect(() => {
    const params: any = route?.params;
<<<<<<< Updated upstream
    if (params?.tripDayRoute?.stops?.length > 0) {
      const stops = params.tripDayRoute.stops;
      setActiveTripRoute(params.tripDayRoute);
      setTimeout(() => {
        if (mapRef.current?.showTripRoute) {
          mapRef.current.showTripRoute(stops);
        } else {
          mapRef.current?.flyTo(stops[0].lat, stops[0].lng, 14.5);
        }
=======
    if (!params) return;

    if (params.pickForDay) {
      setPickForDay(Number(params.pickForDay));
      sheetRef.current?.snapToIndex(1);
    }

    if (params.busRoute?.name) {
      const targetBus = {
        city: params.busRoute.city || 'Taipei',
        name: params.busRoute.name,
      };
      skipNextSearchRef.current = true;
      setSearchQuery(targetBus.name);
      setTimeout(() => {
        handleSelectBusRoute(targetBus.name, targetBus.city);
>>>>>>> Stashed changes
      }, 300);
    }

    if (params.navigateSpot) {
      const spot = params.navigateSpot;
      setActiveTripRoute(null);
      setTimeout(() => {
        mapRef.current?.startNavigation(spot);
      }, 300);
    }

    const incomingTrip = params.tripDayRoute || params.tripRoute;
    if (incomingTrip && Array.isArray(incomingTrip.stops) && incomingTrip.stops.length > 0) {
      setActiveTripRoute(incomingTrip);
      sheetRef.current?.snapToIndex(0);
      setTimeout(() => {
        mapRef.current?.showTripRoute(incomingTrip.stops);
      }, 300);
    }
  }, [route?.params]);

  useEffect(() => {
    fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=25.0478&longitude=121.5170&current_weather=true'
    )
      .then((res) => res.json())
      .then((data) => {
        if (data?.current_weather) {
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
  }, [t]);

  const filteredDeck = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedPool.filter((item) => {
      const matchCat = !activeCategory || item.category === activeCategory;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.tags.some((tag: string) => tag.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [unifiedPool, activeCategory, searchQuery]);

  const currentCard =
    filteredDeck[cardIndex % Math.max(filteredDeck.length, 1)] || unifiedPool[0];

  const currentCardRef = useRef<any>(null);
  currentCardRef.current = currentCard;
  const isSwipingRef = useRef(false);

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
    mapRef.current?.flyTo(item.lat, item.lng, 16.5);
  };

  const handleAddSpotToTrip = (spot: any) => {
    if (!spot?.lat || !spot?.lng || typeof setTripDays !== 'function') {
      (navigation as any).navigate('Trips');
      return;
    }
    const targetDay = pickForDay || 1;
    const newStop = {
      id: `st-${Date.now()}`,
      name: spot.title,
      lat: Number(spot.lat),
      lng: Number(spot.lng),
      timeSlot: '14:00',
      score: String(spot.googleRating || '4.5'),
      tag: spot.category === 'food' ? '美食' : '景點',
      note: spot.fullAddress || spot.location || '',
    };
    setTripDays((prev: any[]) =>
      (prev || []).map((d: any) =>
        d.day === targetDay ? { ...d, stops: [...(d.stops || []), newStop] } : d
      )
    );
    Alert.alert(
      `已加入 Day ${targetDay} 行程`,
      `「${spot.title}」已加入旅遊行程！`,
      [
        { text: '繼續探索', style: 'cancel' },
        { text: '查看行程', onPress: () => (navigation as any).navigate('Trips') },
      ]
    );
  };

  const handleSwipeDecision = useCallback(
    (direction: 'left' | 'right') => {
      const card = currentCardRef.current;
      if (!card) return;
      recordSwipePreference(card.tags || [], card.category, direction);
      setCardIndex((idx) => idx + 1);
    },
    [recordSwipePreference]
  );

  const swipeAnim = useRef(new Animated.ValueXY()).current;
  const triggerSwipe = useCallback(
    (dir: 'left' | 'right') => {
      if (isSwipingRef.current || !currentCardRef.current) return;
      isSwipingRef.current = true;
      const toX = dir === 'right' ? width * 0.9 : -width * 0.9;
      Animated.timing(swipeAnim, {
        toValue: { x: toX, y: 0 },
        duration: 200,
        useNativeDriver: false,
      }).start(() => {
        swipeAnim.setValue({ x: 0, y: 0 });
        handleSwipeDecision(dir);
        isSwipingRef.current = false;
      });
    },
    [handleSwipeDecision, swipeAnim]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          !isSwipingRef.current && Math.abs(g.dx) > 12,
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
    [triggerSwipe, swipeAnim]
  );

<<<<<<< Updated upstream
  const aiRecommendations = useMemo(() => {
    const eligiblePool = unifiedPool.filter(
      (item) =>
        (item.category === 'spot' || item.category === 'food') &&
        (item.reviewCount || 0) >= 2500 &&
        item.id !== currentCard?.id
=======
  const baseRecommendations = useMemo(() => {
    const eligiblePool = spotAndFoodCards.filter(
      (item) => (item.googleRating || 0) >= MIN_QUALITY_RATING
>>>>>>> Stashed changes
    );

    const hasPositivePref = Object.values(userPrefs).some((v) => v > 0);

    if (!hasPositivePref) {
      const weatherPreferred = eligiblePool.filter((item) =>
        weather.condition === 'rain' || weather.condition === 'hot'
          ? item.environment === 'indoor'
          : true
      );
      const sourceList = weatherPreferred.length >= 4 ? weatherPreferred : eligiblePool;
      return shuffleArray(sourceList)
        .slice(0, 5)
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
<<<<<<< Updated upstream
      .slice(0, 3);
  }, [unifiedPool, userPrefs, currentCard, weather.condition, reshuffleTick]);

  const toggleAudioGuide = () => {
=======
      .slice(0, 5);
  }, [spotAndFoodCards, userPrefs, weather.condition, reshuffleTick]);

  const aiRecommendations = useMemo(
    () =>
      baseRecommendations
        .filter((item) => item.id !== currentCard?.id)
        .slice(0, 3),
    [baseRecommendations, currentCard?.id]
  );

  const toggleAudioGuide = () => {
    if (!currentCard) return;
    if (speechTimerRef.current) {
      clearTimeout(speechTimerRef.current);
      speechTimerRef.current = null;
    }
>>>>>>> Stashed changes
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
    } else {
      if (!voiceEnabled || voiceVolume <= 0) return;
      const textToRead = `${currentCard.title}。${currentCard.description}`;
      const estimatedMs = Math.min(12000, Math.max(3000, textToRead.length * 160));
      setIsSpeaking(true);
      speakSiriStyle(textToRead, {
        language,
        volume: voiceVolume,
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
      });
<<<<<<< Updated upstream
=======
      speechTimerRef.current = setTimeout(() => {
        setIsSpeaking(false);
        speechTimerRef.current = null;
      }, estimatedMs);
>>>>>>> Stashed changes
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

  const shouldShowExploreSheet = !isNavigating && !activeTripRoute;

  return (
    <GestureHandlerRootView style={styles.root}>
      <View style={styles.mapLayer}>
        <MapScreen
          ref={mapRef}
          navigation={navigation}
          route={route}
          userCoords={coords}
          isDemoMode={isDemo}
          onNavigationChange={setIsNavigating}
          onOpenBusKeypad={() => (navigation as any).navigate('BusKeypad')}
          onQuickAddTrip={() => (navigation as any).navigate('Trips')}
          onClearAllOverlays={() => {
            setTrackedBusRoute(null);
            setActiveTripRoute(null);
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

            <TouchableOpacity
              style={styles.weatherPill}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Weather')}
            >
              <Text style={styles.weatherIcon}>{weather.icon}</Text>
              <View>
                <Text style={styles.weatherTemp}>{weather.temp}</Text>
                <Text style={styles.weatherDesc} numberOfLines={1}>
                  {weather.desc}
                </Text>
              </View>
            </TouchableOpacity>

            <View style={styles.searchWhiteBar}>
              <Ionicons name="search" size={16} color="#64748B" />
              <TextInput
                style={styles.searchInput}
                placeholder={t.searchPlaceholder}
                placeholderTextColor="#94A3B8"
                value={searchQuery}
<<<<<<< Updated upstream
=======
                returnKeyType="search"
                onSubmitEditing={() => {
                  const qClean = searchQuery.trim();
                  const exactBus =
                    searchSuggestions.find(
                      (s) => s.isBus && s.busRoute.toLowerCase() === qClean.toLowerCase()
                    ) || searchSuggestions.find((s) => s.isBus);

                  if (exactBus) {
                    setSearchSuggestions([]);
                    handleSelectBusRoute(exactBus.busRoute);
                    return;
                  }

                  if (looksLikeBusRoute(qClean)) {
                    setSearchSuggestions([]);
                    handleSelectBusRoute(qClean);
                    return;
                  }

                  const firstPlace = searchSuggestions[0];
                  if (firstPlace && firstPlace.lat && firstPlace.lng) {
                    skipNextSearchRef.current = true;
                    setSearchQuery(firstPlace.title);
                    setSearchSuggestions([]);
                    sheetRef.current?.snapToIndex(0);
                    mapRef.current?.flyTo?.(firstPlace.lat, firstPlace.lng, 16.5, firstPlace.title);
                  }
                }}
>>>>>>> Stashed changes
                onChangeText={(text) => {
                  setSearchQuery(text);
                  setCardIndex(0);
                }}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>
          </View>

<<<<<<< Updated upstream
=======
          {searchQuery.trim().length > 0 && searchSuggestions.length > 0 && (
            <View style={styles.autocompleteDropdown}>
              {searchSuggestions.map((sug) => (
                <View key={sug.id} style={styles.autocompleteRow}>
                  <TouchableOpacity
                    style={styles.autocompleteMain}
                    onPress={() => {
                      if (sug.isBus) {
                        skipNextSearchRef.current = true;
                        setSearchQuery(sug.busRoute);
                        setSearchSuggestions([]);
                        handleSelectBusRoute(sug.busRoute);
                        return;
                      }
                      skipNextSearchRef.current = true;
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
                    <TouchableOpacity
                      style={styles.autocompleteNavBtn}
                      onPress={() => {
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
                  )}
                </View>
              ))}
            </View>
          )}

>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
=======
                      if (cat.id === 'event') {
                        loadApprovedMeetups();
                      }
>>>>>>> Stashed changes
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
                  </TouchableOpacity>
                );
              })}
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
                    key={st.id || idx}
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
          onChange={handleSheetChanges}
          handleIndicatorStyle={styles.handleIndicator}
          backgroundStyle={styles.whiteSheetBg}
        >
          <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
            <View style={styles.headerRow}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.spotTitle} numberOfLines={1}>
                  {currentCard.title}
                </Text>
                <View style={styles.metaRow}>
                  <Ionicons name="star" size={13} color="#F59E0B" />
                  <Text style={styles.ratingText}>
                    {currentCard.googleRating} ({currentCard.reviewCount?.toLocaleString()}+{' '}
                    {t.reviewsUnit})
                  </Text>
                  <Text style={styles.spotDistance}>
                    · {currentCard.location} ·{' '}
                    {currentCard.environment === 'indoor' ? t.indoorTag : t.outdoorTag}
                  </Text>
                </View>
              </View>

<<<<<<< Updated upstream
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
                    source={{ uri: currentCard.image }}
                    style={styles.leftSquareImage}
                  />
                  <View style={styles.rightInfoCol}>
                    <View style={styles.tagGrid}>
                      {(currentCard.tags || []).slice(0, 3).map((tag: string, idx: number) => (
                        <View key={idx} style={styles.lightTagBox}>
                          <Text style={styles.lightTagText}>#{tag}</Text>
                        </View>
                      ))}
                    </View>
                    <Text style={styles.cardDescText} numberOfLines={3}>
                      {currentCard.description}
                    </Text>
=======
                  <View style={styles.headerActions}>
                    <TouchableOpacity
                      style={styles.subtleIconBtn}
                      onPress={() => handleAddSpotToTrip(currentCard)}
                    >
                      <Ionicons name="add-circle-outline" size={18} color="#2563EB" />
                    </TouchableOpacity>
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
                      style={styles.navStartBtn}
                      onPress={() => handleStartNavigate(currentCard)}
                    >
                      <Ionicons name="navigate" size={14} color="#FFFFFF" />
                      <Text style={styles.navStartBtnText}>{t.navBtn}</Text>
                    </TouchableOpacity>
>>>>>>> Stashed changes
                  </View>
                </View>

                <View style={styles.commentBox}>
                  <Text style={styles.commentLabel}>{t.travelerNote}</Text>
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
                  <TouchableOpacity
                    style={styles.likeLightBtn}
                    onPress={() => triggerSwipe('right')}
                  >
                    <Ionicons name="heart" size={15} color="#2563EB" />
                    <Text style={styles.likeLightText}>{t.likeBtn}</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            )}

            {sheetIndex >= 1 && (
              <View style={styles.knnSection}>
                <View style={styles.aiBadgeHeader}>
                  <View style={styles.aiPill}>
                    <Ionicons name="sparkles" size={13} color="#2563EB" />
                    <Text style={styles.aiPillText} numberOfLines={1}>
                      {swipeCount === 0
                        ? `AI Pick (2500+ ${t.reviewsUnit})`
                        : `KNN Match (${swipeCount})`}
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
                        const idx = unifiedPool
                          .filter((x) => x.category === rec.category)
                          .findIndex((x) => x.id === rec.id);
                        if (idx >= 0) setCardIndex(idx);
                        handlePreviewOnMap(rec);
                      }}
                    >
                      <View style={styles.cardTopSplit}>
                        <Image source={{ uri: rec.image }} style={styles.leftSquareImage} />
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
                              {rec.googleRating} ({rec.reviewCount?.toLocaleString()}+) ·{' '}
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
                        {rec.isRandom ? 'AI Pick' : `KNN ${rec.matchPercent}%`}
                      </Text>
                      <Text style={styles.commentText} numberOfLines={1}>
                        {rec.review}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </BottomSheetScrollView>
        </BottomSheet>
      )}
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
    gap: 8,
  },
  whiteCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
  weatherPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
    maxWidth: 118,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  weatherIcon: { fontSize: 17 },
  weatherTemp: { color: '#0F172A', fontSize: 13, fontWeight: '700' },
  weatherDesc: { color: '#64748B', fontSize: 10 },
  searchWhiteBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 13, color: '#0F172A' },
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  spotTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A', letterSpacing: -0.3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  ratingText: { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  spotDistance: { fontSize: 12, color: '#64748B' },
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
});