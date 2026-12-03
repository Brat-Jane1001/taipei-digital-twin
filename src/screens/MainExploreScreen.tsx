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
import { useAppStore, speakSiriStyle } from '../store/appStore';

const { width, height } = Dimensions.get('window');
const SWIPE_THRESHOLD = width * 0.22;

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
  const snapPoints = useMemo(() => ['16%', '54%', '88%'], []);
  const [sheetIndex, setSheetIndex] = useState(route?.params?.openAI ? 2 : 1);

  const [isNavigating, setIsNavigating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('spot');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeTripRoute, setActiveTripRoute] = useState<any>(null);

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
    language,
    t,
    voiceVolume,
    voiceEnabled,
  } = useAppStore();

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
    if (route?.params?.openAI) {
      sheetRef.current?.snapToIndex(2);
    }
  }, [route?.params?.openAI]);

  useEffect(() => {
    const params: any = route?.params;
    if (params?.tripDayRoute?.stops?.length > 0) {
      const stops = params.tripDayRoute.stops;
      setActiveTripRoute(params.tripDayRoute);
      setTimeout(() => {
        if (mapRef.current?.showTripRoute) {
          mapRef.current.showTripRoute(stops);
        } else {
          mapRef.current?.flyTo(stops[0].lat, stops[0].lng, 14.5);
        }
      }, 300);
    }

    if (params?.navigateSpot) {
      const spot = params.navigateSpot;
      setActiveTripRoute(null);
      setTimeout(() => {
        mapRef.current?.startNavigation(spot);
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
    const eligiblePool = unifiedPool.filter(
      (item) =>
        (item.category === 'spot' || item.category === 'food') &&
        (item.reviewCount || 0) >= 2500 &&
        item.id !== currentCard?.id
    );

    const hasPositivePref = Object.values(userPrefs).some((v) => v > 0);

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
  }, [unifiedPool, userPrefs, currentCard, weather.condition, reshuffleTick]);

  const toggleAudioGuide = () => {
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
    } else {
      if (!voiceEnabled || voiceVolume <= 0) return;
      setIsSpeaking(true);
      speakSiriStyle(`${currentCard.title}。${currentCard.description}`, {
        language,
        volume: voiceVolume,
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
      });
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
          onNavigationChange={setIsNavigating}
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