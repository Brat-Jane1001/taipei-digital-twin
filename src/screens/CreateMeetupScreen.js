/**
<<<<<<< Updated upstream
 * CreateMeetupScreen.js - 發起同好微旅行揪團（修復 getDisplayName 閃退，純白現代設計）
=======
 * src/screens/CreateMeetupScreen.js
 * 發起同好揪團（即時地址 Search Bar 自動補全＋送出至後台審核上架＋地圖同步顯示）
>>>>>>> Stashed changes
 */

import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
<<<<<<< Updated upstream
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
=======
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import useUserLocation from '../hooks/useUserLocation';
import { useAppStore } from '../store/appStore';
import { API_BASE } from '../config';
import { calcDistanceKm } from '../utils/geo';

const MAPBOX_TOKEN =
  'pk.eyJ1IjoiY29vbGVzdDEwMDEiLCJhIjoiY21uYmY2cnNpMHRiaDJxcTI4NHRmbnB2MSJ9.wFN8MhodEVQ04Rp17A4V8A';

const NEARBY_STATIONS = [
  { name: '捷運台北車站 M8 出口', lat: 25.0462, lng: 121.5175 },
  { name: '捷運西門站 6 號出口', lat: 25.0421, lng: 121.5082 },
  { name: '捷運中山站 4 號出口', lat: 25.0527, lng: 121.5204 },
  { name: '捷運忠孝復興站 2 號出口', lat: 25.0416, lng: 121.5438 },
  { name: '捷運古亭站 3 號出口', lat: 25.026, lng: 121.5293 },
  { name: '捷運大安森林公園站 2 號出口', lat: 25.0332, lng: 121.5349 },
  { name: '捷運市政府站 2 號出口', lat: 25.0411, lng: 121.5652 },
  { name: '捷運新店區公所站 1 號出口', lat: 24.9673, lng: 121.5413 },
];
>>>>>>> Stashed changes

const CATEGORIES = ['咖啡探店', '夜市美食', '藝文看展', '歷史散步'];

const PRESET_SPOTS = [
  { name: '大稻埕迪化街歷史街區', lat: 25.0558, lng: 121.5096 },
  { name: '華山 1914 文化創意產業園區', lat: 25.0441, lng: 121.5294 },
  { name: '寧夏夜市入口', lat: 25.0559, lng: 121.5153 },
  { name: '國立中正紀念堂自由廣場', lat: 25.0355, lng: 121.5197 },
  { name: '西門紅樓八角樓前', lat: 25.0420, lng: 121.5069 },
];

const PROMPT_QUESTIONS = [
  '這趟微旅行最期待的瞬間',
  '我的理想旅伴條件',
  '看完展／逛完街後的隱藏行程',
];

function buildNextDays() {
  const weeks = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
  const list = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const label =
      i === 0
        ? '今天'
        : i === 1
        ? '明天'
        : `${d.getMonth() + 1}/${d.getDate()} ${weeks[d.getDay()]}`;
    list.push(label);
  }
  return list;
}

export default function CreateMeetupScreen({ navigation }) {
<<<<<<< Updated upstream
  const days = useMemo(buildNextDays, []);
=======
  const { coords, label: placeLabel, isFallback } = useUserLocation();
  const { userProfile } = useAppStore();
>>>>>>> Stashed changes

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('咖啡探店');
  const [selectedDay, setSelectedDay] = useState(days[1] || '明天');
  const [timeSlot, setTimeSlot] = useState('15:00');
  const [selectedSpot, setSelectedSpot] = useState(PRESET_SPOTS[0]);
  const [maxPeople, setMaxPeople] = useState(3);
  const [promptQ, setPromptQ] = useState(PROMPT_QUESTIONS[0]);
  const [promptA, setPromptA] = useState('');

<<<<<<< Updated upstream
  const handlePublish = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      Alert.alert('請輸入揪團標題', '例如：週六下午大稻埕手沖咖啡散步局');
      return;
    }

    const newMeetup = {
      id: `m-${Date.now()}`,
      hostName: '我 · 探索者',
      hostBadge: '台北數位孿生 · 揪團主',
      avatarInitial: '我',
      avatarBg: '#FEF9C3',
      avatarColor: '#854D0E',
      title: cleanTitle,
      category,
      dateLabel: `${selectedDay} ${timeSlot}`,
      location: selectedSpot.name,
      lat: selectedSpot.lat,
      lng: selectedSpot.lng,
      spotsLeft: maxPeople,
      totalSpots: maxPeople + 1,
      coverImage: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?w=800',
      promptQuestion: promptQ,
      promptAnswer:
        promptA.trim() || '歡迎喜歡輕鬆散步、認識新朋友的同好一起 +1 同行！',
      interests: [category, '台北探索', '微旅行'],
      joined: true,
      myNote: '我發起的微旅行揪團',
    };
=======
  const [addressResults, setAddressResults] = useState([]);
  const [searchingAddress, setSearchingAddress] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let best = NEARBY_STATIONS[0];
    let minD = Infinity;
    for (const st of NEARBY_STATIONS) {
      const d = calcDistanceKm({ from: coords, to: { lat: st.lat, lng: st.lng } });
      if (d < minD) {
        minD = d;
        best = st;
      }
    }

    if (minD <= 8) {
      setNearestSuggestion(best);
      if (!locationText) {
        setLocationText(best.name);
        setMeetingCoords({ lat: best.lat, lng: best.lng });
      }
    } else if (!isFallback && placeLabel) {
      const localName = `${placeLabel}周邊集合點`;
      setNearestSuggestion({ name: localName, lat: coords.latitude, lng: coords.longitude });
      if (!locationText) {
        setLocationText(localName);
        setMeetingCoords({ lat: coords.latitude, lng: coords.longitude });
      }
    }
  }, [coords.latitude, coords.longitude, placeLabel, isFallback]);

  useEffect(() => {
    const q = locationText.trim();
    if (q.length < 2) {
      setAddressResults([]);
      return;
    }
    if (nearestSuggestion && q === nearestSuggestion.name) {
      setAddressResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearchingAddress(true);
      try {
        const url =
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(q)}.json` +
          `?country=tw&language=zh-Hant&limit=5&proximity=${coords.longitude},${coords.latitude}&access_token=${MAPBOX_TOKEN}`;
        const r = await fetch(url);
        const d = await r.json();
        if (Array.isArray(d?.features)) {
          setAddressResults(
            d.features.map((f) => ({
              id: f.id,
              name: f.text || q,
              fullAddress: f.place_name || f.text || q,
              lat: f.center[1],
              lng: f.center[0],
            }))
          );
        }
      } catch (_) {
        setAddressResults([]);
      } finally {
        setSearchingAddress(false);
      }
    }, 350);
>>>>>>> Stashed changes

    return () => clearTimeout(timer);
  }, [locationText, coords.latitude, coords.longitude]);

  const handleSubmit = async () => {
    if (!title.trim() || submitting) return;
    setSubmitting(true);

    try {
      let finalCoords = meetingCoords || { lat: coords.latitude, lng: coords.longitude };
      const finalLocation =
        locationText.trim() || nearestSuggestion?.name || placeLabel || '目前位置附近集合';

      const payload = {
        title: title.trim(),
        description:
          promptAnswer.trim() || '歡迎喜歡探索城市角落的朋友一起加入，輕鬆散步聊天！',
        location: finalLocation,
        lat: finalCoords.lat,
        lng: finalCoords.lng,
        starts_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
        date_label: dateLabel.trim() || '本週六 15:00',
        max_people: maxPeople,
        tags: [category, '城市漫步', '新朋友'],
        host_name: userProfile?.name || '探索者',
        host_key:
          userProfile?.user_key ||
          (userProfile?.google_sub ? `google_${userProfile.google_sub}` : `guest_${Date.now()}`),
      };

      const res = await fetch(`${API_BASE}/api/meetups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || '無法送出組隊申請');
      }

      Alert.alert(
        '已送出組隊申請',
        '你的揪團已送交後台管理員審核！管理員核准上架後，將立即出現在「同好揪團」牆與 3D 地圖上。',
        [
          {
            text: '前往揪團列表',
            onPress: () => navigation.navigate('Meetups', { tab: 'mine' }),
          },
        ]
      );
    } catch (e) {
      Alert.alert('送出失敗', e.message || '請確認網路連線後再試一次');
    } finally {
      setSubmitting(false);
    }
  };

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Meetups');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.circleBtn} onPress={goBack}>
          <Ionicons name="close" size={22} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>發起微旅行揪團</Text>
        <View style={{ width: 40 }} />
      </View>

<<<<<<< Updated upstream
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 1. 活動標題 */}
        <View style={styles.card}>
          <Text style={styles.label}>揪團主題名稱</Text>
          <TextInput
            style={styles.input}
            placeholder="例如：大稻埕老宅咖啡＋河岸夕陽散步"
            placeholderTextColor="#94A3B8"
            value={title}
            onChangeText={setTitle}
            maxLength={50}
          />
=======
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>揪團活動主題</Text>
        <TextInput
          style={styles.input}
          placeholder="例如：週六下午古亭獨立書店與咖啡散步"
          placeholderTextColor="#94A3B8"
          value={title}
          onChangeText={setTitle}
        />
>>>>>>> Stashed changes

          <Text style={[styles.label, { marginTop: 14 }]}>活動類型</Text>
          <View style={styles.chipRow}>
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

<<<<<<< Updated upstream
        {/* 2. 日期與集合地點 */}
        <View style={styles.card}>
          <Text style={styles.label}>選擇日期</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
=======
        <Text style={styles.label}>集合地點 Search Bar（輸入地標或地址自動搜尋座標）</Text>
        <View style={styles.searchBarWrap}>
          <Ionicons name="search" size={18} color="#64748B" />
          <TextInput
            style={styles.searchBarInput}
            placeholder={nearestSuggestion?.name || '搜尋集合捷運站、咖啡廳或完整地址...'}
            placeholderTextColor="#94A3B8"
            value={locationText}
            onChangeText={(txt) => {
              setLocationText(txt);
              setMeetingCoords(null);
            }}
          />
          {searchingAddress ? (
            <ActivityIndicator size="small" color="#2563EB" />
          ) : locationText.length > 0 ? (
            <TouchableOpacity
              onPress={() => {
                setLocationText('');
                setAddressResults([]);
                setMeetingCoords(null);
              }}
            >
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          ) : null}
        </View>

        {addressResults.length > 0 && (
          <View style={styles.addressDropdown}>
            {addressResults.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.addressItem}
                onPress={() => {
                  setLocationText(item.fullAddress);
                  setMeetingCoords({ lat: item.lat, lng: item.lng });
                  setAddressResults([]);
                }}
              >
                <Ionicons name="location" size={16} color="#2563EB" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.addressName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.addressSub} numberOfLines={1}>
                    {item.fullAddress}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {meetingCoords && (
          <Text style={styles.coordBadge}>
            ✓ 已鎖定精準地點座標：{meetingCoords.lat.toFixed(5)}, {meetingCoords.lng.toFixed(5)}
          </Text>
        )}

        {nearestSuggestion && (
          <TouchableOpacity
            style={styles.nearestPill}
            onPress={() => {
              setLocationText(nearestSuggestion.name);
              setMeetingCoords({
                lat: nearestSuggestion.lat,
                lng: nearestSuggestion.lng,
              });
              setAddressResults([]);
            }}
>>>>>>> Stashed changes
          >
            {days.map((d) => {
              const active = selectedDay === d;
              return (
                <TouchableOpacity
                  key={d}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSelectedDay(d)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {d}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Text style={[styles.label, { marginTop: 14 }]}>集合時間與招募人數</Text>
          <View style={styles.rowBetween}>
            <View style={styles.chipRow}>
              {['10:30', '15:00', '18:30'].map((t) => {
                const active = timeSlot === t;
                return (
                  <TouchableOpacity
                    key={t}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setTimeSlot(t)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.stepper}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => setMaxPeople((n) => Math.max(1, n - 1))}
              >
                <Text style={styles.stepBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.stepVal}>徵 {maxPeople} 人</Text>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => setMaxPeople((n) => Math.min(8, n + 1))}
              >
                <Text style={styles.stepBtnText}>＋</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={[styles.label, { marginTop: 14 }]}>集合地點</Text>
          <View style={styles.spotList}>
            {PRESET_SPOTS.map((sp) => {
              const active = selectedSpot.name === sp.name;
              return (
                <TouchableOpacity
                  key={sp.name}
                  style={[styles.spotRow, active && styles.spotRowActive]}
                  onPress={() => setSelectedSpot(sp)}
                >
                  <Ionicons
                    name={active ? 'radio-button-on' : 'radio-button-off'}
                    size={18}
                    color={active ? '#2563EB' : '#94A3B8'}
                  />
                  <Text
                    style={[
                      styles.spotRowText,
                      active && { fontWeight: '700', color: '#0F172A' },
                    ]}
                  >
                    {sp.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

<<<<<<< Updated upstream
        {/* 3. Hinge 破冰話題設定 */}
        <View style={styles.card}>
          <Text style={styles.label}>選擇一個破冰話題讓同好更容易加入</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {PROMPT_QUESTIONS.map((q) => {
              const active = promptQ === q;
              return (
                <TouchableOpacity
                  key={q}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setPromptQ(q)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {q}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TextInput
            style={[styles.input, { minHeight: 84, marginTop: 10, textAlignVertical: 'top' }]}
            placeholder="寫下你想對同行夥伴說的話..."
            placeholderTextColor="#94A3B8"
            value={promptA}
            onChangeText={setPromptA}
            multiline
            maxLength={140}
          />
        </View>

        <TouchableOpacity
          style={styles.publishBtn}
          activeOpacity={0.85}
          onPress={handlePublish}
        >
          <Ionicons name="sparkles" size={18} color="#0F172A" />
          <Text style={styles.publishBtnText}>立即發布同好揪團</Text>
=======
        <Text style={styles.label}>破冰小語（給想加入的旅伴與審核管理員看）</Text>
        <TextInput
          style={[styles.input, { height: 90, textAlignVertical: 'top', paddingTop: 12 }]}
          placeholder="聊聊這趟行程想怎麼玩、希望認識什麼樣的旅伴..."
          placeholderTextColor="#94A3B8"
          value={promptAnswer}
          onChangeText={setPromptAnswer}
          multiline
        />

        <TouchableOpacity
          style={[styles.submitBtn, (!title.trim() || submitting) && { backgroundColor: '#CBD5E1' }]}
          disabled={!title.trim() || submitting}
          onPress={handleSubmit}
        >
          {submitting ? (
            <ActivityIndicator color="#0F172A" />
          ) : (
            <Text style={styles.submitBtnText}>送出組隊至後台審核</Text>
          )}
>>>>>>> Stashed changes
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
<<<<<<< Updated upstream
  scroll: {
    flex: 1,
=======
  searchBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 48,
    gap: 8,
  },
  searchBarInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  addressDropdown: {
    marginTop: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    overflow: 'hidden',
  },
  addressItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  addressName: { fontSize: 13.5, fontWeight: '700', color: '#0F172A' },
  addressSub: { fontSize: 11.5, color: '#64748B', marginTop: 1 },
  coordBadge: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#059669',
    marginTop: 6,
  },
  nearestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    alignSelf: 'flex-start',
>>>>>>> Stashed changes
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 44,
    gap: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'android' ? 10 : 12,
    fontSize: 14.5,
    color: '#0F172A',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 14,
  },
  chipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 6,
    height: 36,
  },
  stepBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  stepVal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
    paddingHorizontal: 6,
  },
  spotList: {
    gap: 6,
  },
  spotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
  },
  spotRowActive: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  spotRowText: {
    fontSize: 13.5,
    color: '#475569',
  },
  publishBtn: {
    backgroundColor: '#FACC15',
    height: 52,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  publishBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
});