import React, { useMemo, useRef, useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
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

const { width, height } = Dimensions.get('window');
const SWIPE_THRESHOLD = width * 0.22;

// 上方 Icon 分類：景點、美食、活動
const CATEGORIES = [
  { id: 'spot', label: '🏛️ 景點', tag: 'spot' },
  { id: 'food', label: '🍜 美食', tag: 'food' },
  { id: 'event', label: '🎉 活動', tag: 'event' },
];

// 候選探索資料庫（帶有特徵向量 tags，供 KNN 相似度計算）
const EXPLORE_POOL = [
  {
    id: 'sp-1',
    title: '大稻埕迪化街歷史街區',
    category: 'spot',
    distance_km: 0.6,
    location: '大同區',
    image: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?w=800',
    tags: ['歷史古蹟', '百年建築', '文創咖啡', '文化散步'],
    description:
      '保留日治時期巴洛克式立面與傳統閩南街屋，融合老字號南北貨、手作工藝與河岸夕陽景觀。',
    review: '林同學：傍晚從永樂市場一路散步到大稻埕碼頭非常舒服，很有老台北味道。',
  },
  {
    id: 'sp-2',
    title: '剝皮寮歷史街區',
    category: 'spot',
    distance_km: 1.4,
    location: '萬華區',
    image: 'https://images.unsplash.com/photo-1552993873-0dd1110e025f?w=800',
    tags: ['歷史古蹟', '百年建築', '藝文特展', '文化散步'],
    description:
      '橫跨清代、日治與戰後三個時期的紅磚拱圈騎樓，常設台北鄉土教育與當代藝術特展。',
    review: '陳同學：紅磚拱圈拍照超有質感，展覽也很豐富！',
  },
  {
    id: 'fd-1',
    title: '寧夏夜市老字號美食巡禮',
    category: 'food',
    distance_km: 0.9,
    location: '大同區',
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800',
    tags: ['在地小吃', '夜間氛圍', '排隊美食', '銅板美味'],
    description:
      '匯集圓環邊蚵仔煎、劉芋仔蛋黃芋餅與方家雞肉飯，是台北最具代表性的傳統夜市。',
    review: '張同學：每攤都是幾十年老店，建議傍晚六點前到比較不用排太久。',
  },
  {
    id: 'fd-2',
    title: '永康街牛肉麵與芒果冰',
    category: 'food',
    distance_km: 2.1,
    location: '大安區',
    image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=800',
    tags: ['在地小吃', '排隊美食', '文創咖啡', '外籍旅客最愛'],
    description:
      '巷弄間藏有紅燒牛肉麵名店、手作茶館與精品咖啡廳，兼具飲食文化與散步氛圍。',
    review: '吳同學：吃完牛肉麵再去旁邊巷子喝手沖咖啡，動線超順。',
  },
  {
    id: 'ev-1',
    title: '西門紅樓週末創意市集',
    category: 'event',
    distance_km: 1.1,
    location: '萬華區',
    image: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800',
    tags: ['週末市集', '手作設計', '夜間氛圍', '藝文特展'],
    description:
      '八角樓百年紅磚建築前廣場聚集台灣原創設計品牌、插畫家與街頭音樂演出。',
    review: '王同學：假日市集很多原創小物，氣氛很棒。',
  },
  {
    id: 'ev-2',
    title: '華山 1914 夜間草地音樂與特展',
    category: 'event',
    distance_km: 1.8,
    location: '中正區',
    image: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800',
    tags: ['藝文特展', '夜間氛圍', '週末市集', '文化散步'],
    description:
      '舊酒廠倉庫群改建的藝文聚落，週末夜晚常有獨立樂團演出與戶外市集。',
    review: '周同學：晚上燈光打在老倉庫上很有氣氛，很適合揪朋友一起來。',
  },
];

// 預設現場 Meetup 揪團活動（若後端尚未回傳時顯示）
const DEFAULT_MEETUPS = [
  {
    id: 'mt-1',
    title: '大稻埕夕陽散步＋碼頭微醺團',
    host_name: '冠霖',
    time: '今晚 17:30',
    member_count: 3,
    max_people: 5,
    joined: false,
  },
  {
    id: 'mt-2',
    title: '寧夏夜市美食拼桌團（一起分食多吃幾攤）',
    host_name: '傳淼',
    time: '今晚 19:00',
    member_count: 2,
    max_people: 4,
    joined: false,
  },
];

// KNN 餘弦相似度計算函式
function computeCosineSimilarity(
  userVector: Record<string, number>,
  itemTags: string[]
): number {
  const keys = Object.keys(userVector);
  if (keys.length === 0) return 0;

  let dot = 0;
  let normUser = 0;
  for (const k of keys) {
    const w = userVector[k];
    normUser += w * w;
    if (itemTags.includes(k) && w > 0) {
      dot += w * 1;
    }
  }
  if (dot <= 0 || normUser === 0) return 0;
  const normItem = Math.sqrt(itemTags.length || 1);
  return dot / (Math.sqrt(normUser) * normItem);
}

type Props = NativeStackScreenProps<RootStackParamList, 'MainExplore'> & {
  relatedMeetups?: any[];
};

export default function MainExploreScreen({
  navigation,
  route,
  relatedMeetups,
}: Props) {
  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['18%', '56%', '90%'], []);
  const [sheetIndex, setSheetIndex] = useState(1);

  // 搜尋與三大分類
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('spot');
  const [isSpeaking, setIsSpeaking] = useState(false);

  // 左上方天氣
  const [weather, setWeather] = useState({ temp: '22°C', icon: '⛅', desc: '多雲時晴' });

  // 滑卡序列（初始隨機洗牌）與使用者偏好特徵向量（KNN 權重）
  const [deck, setDeck] = useState<any[]>(() =>
    [...EXPLORE_POOL].sort(() => Math.random() - 0.5)
  );
  const [cardIndex, setCardIndex] = useState(0);
  const [userPrefs, setUserPrefs] = useState<Record<string, number>>({});
  const [swipeCount, setSwipeCount] = useState(0);

  // Meetup 現場揪團列表（支援即時 +1）
  const [meetups, setMeetups] = useState<any[]>(
    relatedMeetups && relatedMeetups.length > 0 ? relatedMeetups : DEFAULT_MEETUPS
  );

  useEffect(() => {
    if (relatedMeetups && relatedMeetups.length > 0) {
      setMeetups(relatedMeetups);
    }
  }, [relatedMeetups]);

  useEffect(() => {
    fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=25.0478&longitude=121.5170&current_weather=true'
    )
      .then((res) => res.json())
      .then((data) => {
        if (data?.current_weather) {
          const t = Math.round(data.current_weather.temperature);
          const isRain = data.current_weather.weathercode >= 51;
          setWeather({
            temp: `${t}°C`,
            icon: isRain ? '🌧️' : '⛅',
            desc: isRain ? '有雨備案' : '舒適多雲',
          });
        }
      })
      .catch(() => {});
  }, []);

  // 依照搜尋與分類過濾目前滑卡池
  const filteredDeck = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deck.filter((item) => {
      const matchCat = !activeCategory || item.category === activeCategory;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.tags.some((t: string) => t.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [deck, activeCategory, searchQuery]);

  const currentCard = filteredDeck[cardIndex % Math.max(filteredDeck.length, 1)] || EXPLORE_POOL[0];

  // 處理左滑（不喜歡 -1）與右滑（喜歡 +2），動態更新 KNN 偏好向量
  const handleSwipeDecision = useCallback(
    (direction: 'left' | 'right') => {
      if (!currentCard) return;
      const delta = direction === 'right' ? 2 : -1;
      setUserPrefs((prev) => {
        const next = { ...prev };
        (currentCard.tags || []).forEach((tag: string) => {
          next[tag] = (next[tag] || 0) + delta;
        });
        return next;
      });
      setSwipeCount((c) => c + 1);
      setCardIndex((idx) => idx + 1);
    },
    [currentCard]
  );

  // 原生左右滑卡手勢（不依賴會報錯的舊套件）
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

  // KNN AI 推薦清單：尚未滑卡時為隨機探索；滑卡後依偏好向量即時計算相似度排序
  const aiRecommendations = useMemo(() => {
    const hasPositivePref = Object.values(userPrefs).some((v) => v > 0);
    const candidates = EXPLORE_POOL.filter((item) => item.id !== currentCard?.id);

    if (!hasPositivePref) {
      // 冷啟動階段：隨機推薦
      return candidates.slice(0, 2).map((item) => ({
        ...item,
        isRandom: true,
        matchPercent: null,
      }));
    }

    // 已有滑卡偏好：計算 KNN 餘弦相似度並由高到低排序
    return candidates
      .map((item) => {
        const sim = computeCosineSimilarity(userPrefs, item.tags);
        const matchPercent = Math.min(99, Math.max(62, Math.round(60 + sim * 39)));
        return {
          ...item,
          isRandom: false,
          simScore: sim,
          matchPercent,
        };
      })
      .sort((a, b) => b.simScore - a.simScore)
      .slice(0, 2);
  }, [userPrefs, currentCard]);

  // 揪團 +1 切換
  const handleJoinMeetup = (id: string) => {
    setMeetups((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        if (m.joined) {
          return { ...m, joined: false, member_count: Math.max(1, m.member_count - 1) };
        }
        if (m.member_count >= m.max_people) return m;
        return { ...m, joined: true, member_count: m.member_count + 1 };
      })
    );
  };

  const toggleAudioGuide = () => {
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      Speech.speak(`${currentCard.title}。${currentCard.description}`, {
        language: 'zh-TW',
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
      });
    }
  };

  const handleSheetChanges = useCallback((index: number) => {
    setSheetIndex(index);
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      {/* 第一層（底層）：3D 台北城市地圖 */}
      <View style={styles.mapLayer}>
        <MapScreen navigation={navigation} route={route} />
      </View>

      {/* 第二層（頂部懸浮）：左上方天氣 + Search Bar + 三大分類（景點、美食、活動） */}
      <SafeAreaView style={styles.topOverlay} pointerEvents="box-none">
        <View style={styles.topBarRow}>
          {/* 左上方天氣 */}
          <View style={styles.weatherPill}>
            <Text style={styles.weatherIcon}>{weather.icon}</Text>
            <View>
              <Text style={styles.weatherTemp}>{weather.temp}</Text>
              <Text style={styles.weatherDesc}>{weather.desc}</Text>
            </View>
          </View>

          {/* 找回的上方 Search Bar */}
          <View style={styles.searchGlassBar}>
            <Ionicons name="search" size={16} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="搜尋景點、美食、活動或標籤..."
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
            <TouchableOpacity
              style={{ marginLeft: 8 }}
              onPress={() => navigation.navigate('Trips')}
            >
              <Ionicons name="calendar-outline" size={20} color="#38BDF8" />
            </TouchableOpacity>
          </View>
        </View>

        {/* 三大分類膠囊：景點、美食、活動 */}
        <View style={styles.categoryRow}>
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.categoryChip, isActive && styles.categoryChipActive]}
                onPress={() => {
                  setActiveCategory(cat.id);
                  setCardIndex(0);
                }}
              >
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
      </SafeAreaView>

      {/* 第三層（底部毛玻璃抽屜）：滑卡區 + Meetup 揪團 + KNN AI 推薦欄 */}
      <BottomSheet
        ref={sheetRef}
        index={1}
        snapPoints={snapPoints}
        onChange={handleSheetChanges}
        handleIndicatorStyle={styles.handleIndicator}
        backgroundStyle={styles.glassSheetBg}
      >
        <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
          {/* 標題與語音導覽 */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.spotTitle} numberOfLines={1}>
                {currentCard.title}
              </Text>
              <Text style={styles.spotDistance}>
                📍 距離 {currentCard.distance_km} km · {currentCard.location}（左右滑動卡片訓練推薦）
              </Text>
            </View>
            <TouchableOpacity style={styles.audioIconBtn} onPress={toggleAudioGuide}>
              <Ionicons
                name={isSpeaking ? 'stop-circle' : 'volume-high'}
                size={20}
                color="#38BDF8"
              />
            </TouchableOpacity>
          </View>

          {/* 【區塊 A：可左右滑動的探索主卡 + 評論】 */}
          {sheetIndex >= 1 && (
            <Animated.View
              {...panResponder.panHandlers}
              style={[
                styles.swipeSectionCard,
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
                      <View key={idx} style={styles.miniTagBox}>
                        <Text style={styles.miniTagText}>#{tag}</Text>
                      </View>
                    ))}
                  </View>
                  <Text style={styles.cardDescText} numberOfLines={3}>
                    {currentCard.description}
                  </Text>
                </View>
              </View>

              {/* 評論區 */}
              <View style={styles.commentBox}>
                <Text style={styles.commentLabel}>💬 旅人評論</Text>
                <Text style={styles.commentText} numberOfLines={2}>
                  {currentCard.review}
                </Text>
              </View>

              {/* 滑卡操作列（左滑略過 / 右滑喜歡） */}
              <View style={styles.swipeActionRow}>
                <TouchableOpacity
                  style={styles.passMiniBtn}
                  onPress={() => triggerSwipe('left')}
                >
                  <Text style={styles.passMiniText}>✕ 左滑略過</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.likeMiniBtn}
                  onPress={() => triggerSwipe('right')}
                >
                  <Text style={styles.likeMiniText}>♥ 右滑喜歡</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          )}

          {/* 【區塊 B：找回的 Meetup 現場揪團活動】 */}
          {sheetIndex >= 1 && (
            <View style={styles.meetupSection}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionHeading}>👥 Meetup 現場揪團 ({meetups.length})</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Map')}>
                  <Text style={styles.sectionLink}>在地圖檢視 →</Text>
                </TouchableOpacity>
              </View>

              {meetups.map((m) => (
                <View key={m.id} style={styles.meetupCard}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.meetupTitle} numberOfLines={1}>
                      {m.title}
                    </Text>
                    <Text style={styles.meetupMeta}>
                      發起人：{m.host_name} · {m.time} · 名額 {m.member_count}/{m.max_people}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[
                      styles.joinBtn,
                      m.joined && styles.joinedBtn,
                    ]}
                    onPress={() => handleJoinMeetup(m.id)}
                  >
                    <Text style={styles.joinBtnText}>
                      {m.joined ? '已 +1 ✓' : '+1 加入'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {/* 分隔線 */}
          {sheetIndex >= 1 && <View style={styles.sectionDivider} />}

          {/* 【區塊 C：KNN AI 推薦欄位（初始隨機推薦 ➔ 隨滑卡次數動態匹配相似類型）】 */}
          {sheetIndex >= 1 && (
            <View style={styles.knnSection}>
              <View style={styles.aiBadgeHeader}>
                <View style={styles.aiPill}>
                  <Text style={styles.aiPillText}>
                    {swipeCount === 0
                      ? '🎲 AI 推薦 · 探索隨機精選'
                      : `✨ AI 推薦 · KNN 偏好匹配（已學習 ${swipeCount} 次滑卡）`}
                  </Text>
                </View>
              </View>

              {aiRecommendations.map((rec: any) => (
                <TouchableOpacity
                  key={rec.id}
                  style={styles.knnCard}
                  activeOpacity={0.85}
                  onPress={() => {
                    const idx = filteredDeck.findIndex((x) => x.id === rec.id);
                    if (idx >= 0) setCardIndex(idx);
                  }}
                >
                  <View style={styles.cardTopSplit}>
                    <Image source={{ uri: rec.image }} style={styles.leftSquareImage} />
                    <View style={styles.rightInfoCol}>
                      <View style={styles.tagGrid}>
                        {(rec.tags || []).slice(0, 4).map((t: string, i: number) => (
                          <View key={i} style={styles.knnTagBox}>
                            <Text style={styles.knnTagText}>#{t}</Text>
                          </View>
                        ))}
                      </View>
                      <Text style={styles.cardDescText} numberOfLines={3}>
                        {rec.description}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.commentBox}>
                    <Text style={styles.commentLabel}>
                      {rec.isRandom
                        ? `💬 評論 · 隨機探索推薦 · 距離 ${rec.distance_km} km`
                        : `💬 評論 · KNN 相似度 ${rec.matchPercent}% · 距離 ${rec.distance_km} km`}
                    </Text>
                    <Text style={styles.commentText} numberOfLines={1}>
                      {rec.review}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </BottomSheetScrollView>
      </BottomSheet>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width, height, backgroundColor: '#0B1120' },
  mapLayer: { flex: 1, width, height, backgroundColor: '#0B1120' },

  // 頂部懸浮區（左上方天氣 + Search Bar + 三大分類）
  topOverlay: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  topBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginTop: 6,
    gap: 8,
  },
  weatherPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
  },
  weatherIcon: { fontSize: 18 },
  weatherTemp: { color: '#F8FAFC', fontSize: 13, fontWeight: '700' },
  weatherDesc: { color: '#94A3B8', fontSize: 10 },

  searchGlassBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 21,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 13, color: '#F8FAFC' },

  categoryRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingTop: 10,
    gap: 8,
  },
  categoryChip: {
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
  },
  categoryChipActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.25)',
    borderColor: '#38BDF8',
  },
  categoryText: { fontSize: 13, fontWeight: '600', color: '#CBD5E1' },
  categoryTextActive: { color: '#F8FAFC', fontWeight: '700' },

  // 底部深色毛玻璃抽屜
  glassSheetBg: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  handleIndicator: { backgroundColor: 'rgba(255, 255, 255, 0.35)', width: 42 },
  sheetContent: { paddingHorizontal: 16, paddingBottom: 44 },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  spotTitle: { fontSize: 18, fontWeight: '700', color: '#F8FAFC' },
  spotDistance: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  audioIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // 滑卡區塊
  swipeSectionCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 18,
    padding: 12,
  },
  cardTopSplit: { flexDirection: 'row', gap: 12 },
  leftSquareImage: {
    width: 92,
    height: 92,
    borderRadius: 14,
    backgroundColor: '#1E293B',
  },
  rightInfoCol: { flex: 1, justifyContent: 'space-between' },
  tagGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  miniTagBox: {
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  miniTagText: { fontSize: 10, color: '#7DD3FC', fontWeight: '600' },
  cardDescText: { fontSize: 12, color: '#CBD5E1', lineHeight: 17, marginTop: 4 },

  commentBox: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  commentLabel: { fontSize: 11, fontWeight: '700', color: '#E2E8F0', marginBottom: 2 },
  commentText: { fontSize: 12, color: '#94A3B8', lineHeight: 17 },

  swipeActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  passMiniBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(248, 113, 113, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.35)',
    alignItems: 'center',
  },
  passMiniText: { color: '#FCA5A5', fontSize: 12, fontWeight: '700' },
  likeMiniBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(52, 211, 153, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.4)',
    alignItems: 'center',
  },
  likeMiniText: { color: '#6EE7B7', fontSize: 12, fontWeight: '700' },

  // Meetup 揪團區塊
  meetupSection: {
    marginTop: 14,
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeading: { fontSize: 14, fontWeight: '700', color: '#F8FAFC' },
  sectionLink: { fontSize: 12, color: '#38BDF8', fontWeight: '600' },
  meetupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  meetupTitle: { fontSize: 13, fontWeight: '700', color: '#F8FAFC' },
  meetupMeta: { fontSize: 11, color: '#94A3B8', marginTop: 3 },
  joinBtn: {
    backgroundColor: '#38BDF8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  joinedBtn: {
    backgroundColor: 'rgba(52, 211, 153, 0.25)',
    borderWidth: 1,
    borderColor: '#34D399',
  },
  joinBtnText: { color: '#0F172A', fontSize: 12, fontWeight: '700' },

  sectionDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginVertical: 14,
  },

  // KNN AI 推薦區
  knnSection: { gap: 10 },
  aiBadgeHeader: { flexDirection: 'row', alignItems: 'center' },
  aiPill: {
    backgroundColor: 'rgba(244, 63, 94, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(251, 113, 133, 0.55)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  aiPillText: { color: '#FDA4AF', fontSize: 12, fontWeight: '700' },

  knnCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.68)',
    borderWidth: 1,
    borderColor: 'rgba(251, 113, 133, 0.28)',
    borderRadius: 18,
    padding: 12,
  },
  knnTagBox: {
    backgroundColor: 'rgba(251, 113, 133, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(251, 113, 133, 0.35)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  knnTagText: { fontSize: 10, color: '#FECDD3', fontWeight: '600' },
});