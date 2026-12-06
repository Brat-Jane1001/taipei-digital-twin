/**
 * src/screens/CreateMeetupScreen.js
 * 發起同好揪團（自動帶入使用者附近最近捷運站 / 地標，並支援 Geocoding 真實集合點座標）
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import useUserLocation from '../hooks/useUserLocation';
import { calcDistanceKm } from '../utils/geo';

const MAPBOX_TOKEN =
  'pk.eyJ1IjoiY29vbGVzdDEwMDEiLCJhIjoiY21uYmY2cnNpMHRiaDJxcTI4NHRmbnB2MSJ9.wFN8MhodEVQ04Rp17A4V8A';

const NEARBY_STATIONS = [
  { name: '捷運台北車站 M8 出口', lat: 25.0462, lng: 121.5175 },
  { name: '捷運西門站 6 號出口', lat: 25.0421, lng: 121.5082 },
  { name: '捷運中山站 4 號出口', lat: 25.0527, lng: 121.5204 },
  { name: '捷運忠孝復興站 2 號出口', lat: 25.0416, lng: 121.5438 },
  { name: '捷運古亭站 3 號出口', lat: 25.0260, lng: 121.5293 },
  { name: '捷運大安森林公園站 2 號出口', lat: 25.0332, lng: 121.5349 },
  { name: '捷運市政府站 2 號出口', lat: 25.0411, lng: 121.5652 },
  { name: '捷運新店區公所站 1 號出口', lat: 24.9673, lng: 121.5413 },
  { name: '臺南火車站前站出口', lat: 22.9971, lng: 120.2126 },
  { name: '國立臺南大學府城校區正門口', lat: 22.9844, lng: 120.2076 },
];

const CATEGORIES = ['咖啡探店', '夜市美食', '藝文看展', '歷史散步'];

export default function CreateMeetupScreen({ navigation }) {
  const { coords, label: placeLabel, isFallback } = useUserLocation();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('咖啡探店');
  const [dateLabel, setDateLabel] = useState('本週六 15:00');
  const [locationText, setLocationText] = useState('');
  const [meetingCoords, setMeetingCoords] = useState(null);
  const [nearestSuggestion, setNearestSuggestion] = useState(null);
  const [promptAnswer, setPromptAnswer] = useState('');
  const [maxPeople, setMaxPeople] = useState(4);

  // 依據使用者當前 GPS 自動找出最近的捷運站或地標作為預設集合點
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

  const handleSubmit = async () => {
    if (!title.trim()) return;

    let finalCoords = meetingCoords || { lat: coords.latitude, lng: coords.longitude };
    const finalLocation =
      locationText.trim() || nearestSuggestion?.name || placeLabel || '目前位置附近集合';

    // 若使用者自行輸入了新的集合地址，即時透過 Mapbox Geocoding 轉成真實經緯度
    if (
      locationText.trim() &&
      nearestSuggestion &&
      locationText.trim() !== nearestSuggestion.name
    ) {
      try {
        const url =
          `[https://api.mapbox.com/geocoding/v5/mapbox.places/$](https://api.mapbox.com/geocoding/v5/mapbox.places/$){encodeURIComponent(locationText.trim())}.json` +
          `?country=tw&language=zh-Hant&limit=1&proximity=${coords.longitude},${coords.latitude}&access_token=${MAPBOX_TOKEN}`;
        const r = await fetch(url);
        const d = await r.json();
        if (d?.features?.[0]?.center) {
          finalCoords = {
            lat: d.features[0].center[1],
            lng: d.features[0].center[0],
          };
        }
      } catch (_) {}
    }

    const newMeetup = {
      id: `m-${Date.now()}`,
      hostName: '我 · 探索者',
      hostBadge: '在地帶路 · 即時定位發起',
      avatarInitial: '我',
      avatarBg: '#DBEAFE',
      avatarColor: '#1D4ED8',
      title: title.trim(),
      category,
      dateLabel: dateLabel.trim() || '本週六 15:00',
      location: finalLocation,
      lat: finalCoords.lat,
      lng: finalCoords.lng,
      spotsLeft: Math.max(1, maxPeople - 1),
      totalSpots: maxPeople,
      coverImage: '[https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800](https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800)',
      promptQuestion: '這次揪團最期待的亮點',
      promptAnswer:
        promptAnswer.trim() || '歡迎喜歡探索城市角落的朋友一起加入，輕鬆散步聊天！',
      interests: [category, '城市漫步', '新朋友'],
      joined: true,
      myNote: '揪團發起人',
    };

    navigation.navigate('Meetups', { newMeetup });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.circleBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={22} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>發起同好揪團</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>揪團活動主題</Text>
        <TextInput
          style={styles.input}
          placeholder="例如：週六下午古亭獨立書店與咖啡散步"
          placeholderTextColor="#94A3B8"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>主題分類</Text>
        <View style={styles.chipRow}>
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setCategory(cat)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>集合地點（已自動偵測離你最近的車站／地標）</Text>
        <TextInput
          style={styles.input}
          placeholder={nearestSuggestion?.name || '輸入集合捷運站或地標'}
          placeholderTextColor="#94A3B8"
          value={locationText}
          onChangeText={setLocationText}
        />
        {nearestSuggestion && (
          <TouchableOpacity
            style={styles.nearestPill}
            onPress={() => {
              setLocationText(nearestSuggestion.name);
              setMeetingCoords({
                lat: nearestSuggestion.lat,
                lng: nearestSuggestion.lng,
              });
            }}
          >
            <Ionicons name="navigate-circle" size={16} color="#2563EB" />
            <Text style={styles.nearestPillText}>
              最近預設地標：{nearestSuggestion.name}（點擊套用）
            </Text>
          </TouchableOpacity>
        )}

        <Text style={styles.label}>活動時間</Text>
        <TextInput
          style={styles.input}
          placeholder="例如：本週六 15:00"
          placeholderTextColor="#94A3B8"
          value={dateLabel}
          onChangeText={setDateLabel}
        />

        <Text style={styles.label}>人數上限：{maxPeople} 人</Text>
        <View style={styles.chipRow}>
          {[2, 3, 4, 5, 6].map((n) => (
            <TouchableOpacity
              key={n}
              style={[styles.chip, maxPeople === n && styles.chipActive]}
              onPress={() => setMaxPeople(n)}
            >
              <Text style={[styles.chipText, maxPeople === n && styles.chipTextActive]}>
                {n} 人團
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>破冰小語（給想加入的旅伴看）</Text>
        <TextInput
          style={[styles.input, { height: 90, textAlignVertical: 'top', paddingTop: 12 }]}
          placeholder="聊聊這趟行程想怎麼玩、希望認識什麼樣的旅伴..."
          placeholderTextColor="#94A3B8"
          value={promptAnswer}
          onChangeText={setPromptAnswer}
          multiline
        />

        <TouchableOpacity
          style={[styles.submitBtn, !title.trim() && { backgroundColor: '#CBD5E1' }]}
          disabled={!title.trim()}
          onPress={handleSubmit}
        >
          <Text style={styles.submitBtnText}>發布揪團到探索牆</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F5F7FA' },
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
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  content: { padding: 18, paddingBottom: 40 },
  label: { fontSize: 13, fontWeight: '800', color: '#0F172A', marginTop: 14, marginBottom: 6 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: '#0F172A',
  },
  nearestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  nearestPillText: { fontSize: 12, fontWeight: '700', color: '#1D4ED8' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  chipActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: '#FFFFFF', fontWeight: '700' },
  submitBtn: {
    marginTop: 24,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
});