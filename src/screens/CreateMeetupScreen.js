/**
 * CreateMeetupScreen.js - 發起同好微旅行揪團（修復 getDisplayName 閃退，純白現代設計）
 */

import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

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
  const days = useMemo(buildNextDays, []);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('咖啡探店');
  const [selectedDay, setSelectedDay] = useState(days[1] || '明天');
  const [timeSlot, setTimeSlot] = useState('15:00');
  const [selectedSpot, setSelectedSpot] = useState(PRESET_SPOTS[0]);
  const [maxPeople, setMaxPeople] = useState(3);
  const [promptQ, setPromptQ] = useState(PROMPT_QUESTIONS[0]);
  const [promptA, setPromptA] = useState('');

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

    navigation.navigate('Meetups', { newMeetup });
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

        {/* 2. 日期與集合地點 */}
        <View style={styles.card}>
          <Text style={styles.label}>選擇日期</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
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
  scroll: {
    flex: 1,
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