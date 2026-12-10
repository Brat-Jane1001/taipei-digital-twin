/**
 * src/screens/TripsScreen.js
 * 我的旅遊行程規劃（支援地名／公園／美食點搜尋、整日地圖路線預覽、單點導航）
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Modal,
  Share,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/appStore';
import useUserLocation from '../hooks/useUserLocation';

const BACKEND_BASE_URL = 'https://tpdgt.onrender.com';

// 與 MainExploreScreen 同步的大台北常見地標快取（含熱門美食與景點）
const TAIPEI_PRESET_PLACES = [
  { id: 'preset-101', name: '台北101', address: '臺北市信義區信義路五段7號', lat: 25.033964, lng: 121.564468 },
  { id: 'preset-tps', name: '台北車站', address: '臺北市中正區北平西路3號', lat: 25.04776, lng: 121.517055 },
  { id: 'preset-huashan', name: '華山1914文化創意產業園區', address: '臺北市中正區八德路一段1號', lat: 25.04413, lng: 121.529384 },
  { id: 'preset-songshan', name: '松山文創園區', address: '臺北市信義區光復南路133號', lat: 25.043934, lng: 121.560586 },
  { id: 'preset-ximen', name: '西門町 / 捷運西門站', address: '臺北市萬華區寶慶路32-1號', lat: 25.04209, lng: 121.508103 },
  { id: 'preset-gongguan', name: '公館商圈 / 捷運公館站', address: '臺北市中正區羅斯福路四段64-1號', lat: 25.014908, lng: 121.534216 },
  { id: 'preset-zhongshan', name: '捷運中山站 / 心中山線形公園', address: '臺北市大同區南京西路16號', lat: 25.052685, lng: 121.520392 },
  { id: 'preset-xinyi', name: '信義威秀影城', address: '臺北市信義區松壽路20號', lat: 25.035568, lng: 121.566927 },
  { id: 'preset-daan', name: '大安森林公園', address: '臺北市大安區新生南路二段1號', lat: 25.029659, lng: 121.536287 },
  { id: 'preset-shilin', name: '士林夜市 / 捷運劍潭站', address: '臺北市士林區基河路101號', lat: 25.087925, lng: 121.524148 },
  { id: 'preset-raohe', name: '饒河街觀光夜市', address: '臺北市松山區饒河街', lat: 25.050926, lng: 121.577531 },
  { id: 'preset-tamsui', name: '淡水老街 / 捷運淡水站', address: '新北市淡水區中正路', lat: 25.167818, lng: 121.445561 },
  { id: 'preset-banqiao', name: '板橋車站 / 新板特區', address: '新北市板橋區縣民大道二段7號', lat: 25.01425, lng: 121.46373 },
  { id: 'preset-xindian', name: '碧潭風景區 / 捷運新店站', address: '新北市新店區北宜路一段', lat: 24.957853, lng: 121.537625 },
  { id: 'preset-xiangshan', name: '象山親山步道', address: '臺北市信義區信義路五段150巷', lat: 25.02736, lng: 121.57078 },
  { id: 'preset-miramar', name: '美麗華百樂園', address: '臺北市中山區敬業三路20號', lat: 25.083596, lng: 121.557536 },
  { id: 'preset-dtf-xinyi', name: '鼎泰豐 新生店', address: '臺北市大安區信義路二段194號', lat: 25.033565, lng: 121.530576 },
  { id: 'preset-dtf-101', name: '鼎泰豐 台北101店', address: '臺北市信義區市府路45號B1', lat: 25.033964, lng: 121.564468 },
];

function normalizeQuery(str) {
  return String(str || '')
    .replace(/臺/g, '台')
    .replace(/\s+/g, '')
    .toLowerCase();
}

async function searchPlacesByName(query, proximityCoords) {
  const clean = query.trim();
  if (!clean) return [];

  const qNorm = normalizeQuery(clean);
  const anchorLat = proximityCoords?.latitude ?? 25.0478;
  const anchorLng = proximityCoords?.longitude ?? 121.517;

  // 1. 內建熱門地標秒出
  const presetMatches = TAIPEI_PRESET_PLACES.filter(
    (p) =>
      normalizeQuery(p.name).includes(qNorm) ||
      normalizeQuery(p.address).includes(qNorm)
  );

  // 2. 優先呼叫後端 /api/geocode（與 MainExploreScreen 相同）
  let remoteMatches = [];
  try {
    const res = await fetch(
      `${BACKEND_BASE_URL}/api/geocode?q=${encodeURIComponent(clean)}&lat=${anchorLat}&lng=${anchorLng}`
    );
    if (res.ok) {
      const json = await res.json().catch(() => null);
      const list = Array.isArray(json?.data) ? json.data : [];
      remoteMatches = list
        .map((item, idx) => ({
          id: `geo-${item.id || idx}`,
          name: item.name || clean,
          address: item.fullAddress || item.name || '台灣',
          lat: Number(item.lat),
          lng: Number(item.lng),
        }))
        .filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng));
    }
  } catch (_) {}

  // 3. 若後端無回傳，直連 Nominatim 備援
  if (remoteMatches.length === 0) {
    try {
      const nomUrl =
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=tw&accept-language=zh-TW&limit=5&q=${encodeURIComponent(clean)}`;
      const nr = await fetch(nomUrl, {
        headers: { 'User-Agent': 'TaipeiDigitalTwinApp/1.0' },
      });
      if (nr.ok) {
        const nj = await nr.json().catch(() => []);
        remoteMatches = (Array.isArray(nj) ? nj : [])
          .map((item, idx) => {
            const parts = String(item.display_name || clean)
              .split(',')
              .map((s) => s.trim());
            return {
              id: `nom-${item.place_id || idx}`,
              name: parts[0] || clean,
              address: parts.slice(0, 3).join(' · '),
              lat: Number(item.lat),
              lng: Number(item.lon),
            };
          })
          .filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng));
      }
    } catch (_) {}
  }

  // 合併去重，保留前 6 筆
  const seen = new Set();
  const merged = [];
  for (const item of [...presetMatches, ...remoteMatches]) {
    const key = normalizeQuery(item.name);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
    if (merged.length >= 6) break;
  }
  return merged;
}

export default function TripsScreen({ navigation }) {
  const { t, tripTitle, tripDays, setTripDays } = useAppStore();
  const { coords } = useUserLocation();

  const [activeDay, setActiveDay] = useState(1);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [stopName, setStopName] = useState('');
  const [stopTime, setStopTime] = useState('15:00');
  const [stopNote, setStopNote] = useState('');

  const [geoResults, setGeoResults] = useState([]);
  const [selectedGeo, setSelectedGeo] = useState(null);
  const [isSearchingGeo, setIsSearchingGeo] = useState(false);

  const currentDayObj =
    tripDays.find((d) => d.day === activeDay) || tripDays[0];

  useEffect(() => {
    if (!addModalOpen) return;
    const q = stopName.trim();
    if (q.length < 1) {
      setGeoResults([]);
      return;
    }
    if (selectedGeo && selectedGeo.name === q) return;

    const timer = setTimeout(async () => {
      setIsSearchingGeo(true);
      const results = await searchPlacesByName(q, coords);
      setGeoResults(results);
      setIsSearchingGeo(false);
    }, 350);

    return () => clearTimeout(timer);
  }, [stopName, addModalOpen, coords, selectedGeo]);

  const handleAddDay = () => {
    const nextDayNum = tripDays.length + 1;
    setTripDays((prev) => [
      ...prev,
      { day: nextDayNum, subtitle: `Day ${nextDayNum}`, stops: [] },
    ]);
    setActiveDay(nextDayNum);
  };

  const handleAddStop = async () => {
    const cleanName = stopName.trim();
    if (!cleanName) return;

    let target = selectedGeo;
    if (!target) {
      if (geoResults.length > 0) {
        target = geoResults[0];
      } else {
        setIsSearchingGeo(true);
        const results = await searchPlacesByName(cleanName, coords);
        setIsSearchingGeo(false);
        if (results.length > 0) {
          target = results[0];
        }
      }
    }

    if (!target || !Number.isFinite(target.lat) || !Number.isFinite(target.lng)) {
      Alert.alert(
        '找不到該地名座標',
        '請輸入更完整的景點、餐廳或地標名稱（例如「鼎泰豐」、「大安森林公園」、「臺北101」），並點選下方搜尋結果。'
      );
      return;
    }

    const newStop = {
      id: `st-${Date.now()}`,
      name: target.name || cleanName,
      lat: target.lat,
      lng: target.lng,
      timeSlot: stopTime.trim() || '15:00',
      score: '9.5',
      tag: 'Place Stop',
      note: stopNote.trim() || target.address || '已定位真實地名座標',
    };

    setTripDays((prev) =>
      prev.map((d) =>
        d.day === currentDayObj.day
          ? { ...d, stops: [...d.stops, newStop] }
          : d
      )
    );
    setStopName('');
    setStopNote('');
    setSelectedGeo(null);
    setGeoResults([]);
    setAddModalOpen(false);
  };

  const handleDeleteStop = (stopId) => {
    setTripDays((prev) =>
      prev.map((d) =>
        d.day === currentDayObj.day
          ? { ...d, stops: d.stops.filter((s) => s.id !== stopId) }
          : d
      )
    );
  };

  const handleShareTrip = async () => {
    const lines = tripDays
      .map((d) => {
        const stopsText = (d.stops || [])
          .map((s, idx) => `${idx + 1}. ${s.timeSlot ? `${s.timeSlot} ` : ''}${s.name}`)
          .join(' -> ');
        return `Day ${d.day}: ${stopsText || '（無站點）'}`;
      })
      .join('\n');
    await Share.share({ message: `${tripTitle}\n${lines}` }).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={20} color="#0F172A" />
          <Text style={styles.backText}>{t.backBtn}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t.tripsScreenTitle}</Text>
        <TouchableOpacity onPress={handleShareTrip}>
          <Text style={styles.shareText}>{t.shareTripBtn}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.dayTabsRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16 }}>
            {tripDays.map((d) => {
              const selected = d.day === currentDayObj?.day;
              return (
                <TouchableOpacity
                  key={d.day}
                  style={[styles.dayTab, selected && styles.dayTabActive]}
                  onPress={() => setActiveDay(d.day)}
                >
                  <Text
                    style={[
                      styles.dayTabText,
                      selected && styles.dayTabTextActive,
                    ]}
                  >
                    Day {d.day}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity style={styles.addDayBtn} onPress={handleAddDay}>
              <Ionicons name="add" size={16} color="#2563EB" />
              <Text style={styles.addDayText}>{t.addDayBtn}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {currentDayObj?.stops?.length > 0 && (
          <TouchableOpacity
            style={styles.viewMapRouteBtn}
            onPress={() =>
              navigation.navigate('MainExplore', {
                tripDayRoute: {
                  tripTitle,
                  day: currentDayObj.day,
                  stops: currentDayObj.stops,
                },
              })
            }
          >
            <Ionicons name="map" size={17} color="#FFFFFF" />
            <Text style={styles.viewMapRouteText}>
              {t.viewDayRouteBtn(currentDayObj.day)}
            </Text>
          </TouchableOpacity>
        )}

        {!currentDayObj?.stops || currentDayObj.stops.length === 0 ? (
          <Text style={styles.emptyText}>{t.tripEmptyStops}</Text>
        ) : (
          currentDayObj.stops.map((st, index) => (
            <View key={st.id} style={styles.stopCard}>
              <View style={styles.stopTop}>
                <View style={styles.numBadge}>
                  <Text style={styles.numText}>{index + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stopName}>{st.name}</Text>
                  <Text style={styles.stopTime}>
                    {st.timeSlot} · ({st.lat?.toFixed(4)}, {st.lng?.toFixed(4)})
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.navMiniBtn}
                  onPress={() =>
                    navigation.navigate('MainExplore', { navigateSpot: st })
                  }
                >
                  <Ionicons name="navigate" size={13} color="#FFFFFF" />
                  <Text style={styles.navMiniText}>{t.navBtn}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={{ padding: 6 }}
                  onPress={() => handleDeleteStop(st.id)}
                >
                  <Ionicons name="trash-outline" size={18} color="#EF4444" />
                </TouchableOpacity>
              </View>
              {!!st.note && <Text style={styles.stopNote}>{st.note}</Text>}
            </View>
          ))
        )}

        <TouchableOpacity
          style={styles.addStopBtn}
          onPress={() => {
            setSelectedGeo(null);
            setGeoResults([]);
            setAddModalOpen(true);
          }}
        >
          <Ionicons name="add-circle" size={18} color="#2563EB" />
          <Text style={styles.addStopText}>{t.addStopBtn}</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={addModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t.tripStopModalTitle}</Text>
            <View style={styles.inputWithSpinner}>
              <TextInput
                style={[styles.modalInput, { flex: 1 }]}
                placeholder={t.tripStopNamePlaceholder}
                value={stopName}
                onChangeText={(txt) => {
                  setStopName(txt);
                  setSelectedGeo(null);
                }}
              />
              {isSearchingGeo && (
                <ActivityIndicator
                  size="small"
                  color="#2563EB"
                  style={{ position: 'absolute', right: 12 }}
                />
              )}
            </View>

            {geoResults.length > 0 && (
              <View style={styles.geoDropdown}>
                {geoResults.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.geoOption,
                      selectedGeo?.id === item.id && styles.geoOptionActive,
                    ]}
                    onPress={() => {
                      setSelectedGeo(item);
                      setStopName(item.name);
                      if (!stopNote.trim()) setStopNote(item.address);
                      setGeoResults([]);
                    }}
                  >
                    <Ionicons name="location" size={15} color="#2563EB" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.geoOptionTitle} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.geoOptionAddr} numberOfLines={1}>
                        {item.address}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {selectedGeo && (
              <Text style={styles.coordConfirmedText}>
                ✓ 已鎖定地名：{selectedGeo.name}（{selectedGeo.lat.toFixed(5)}, {selectedGeo.lng.toFixed(5)}）
              </Text>
            )}

            <TextInput
              style={styles.modalInput}
              placeholder={t.tripStopTimePlaceholder}
              value={stopTime}
              onChangeText={setStopTime}
            />
            <TextInput
              style={styles.modalInput}
              placeholder={t.tripStopNotePlaceholder}
              value={stopNote}
              onChangeText={setStopNote}
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setAddModalOpen(false)}
              >
                <Text style={styles.cancelText}>{t.cancelBtn}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAddStop}>
                <Text style={styles.saveText}>{t.saveBtn}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F5F7FA' },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  backText: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  shareText: { fontSize: 13, fontWeight: '700', color: '#2563EB' },
  dayTabsRow: { paddingVertical: 12, backgroundColor: '#FFFFFF' },
  dayTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
  },
  dayTabActive: { backgroundColor: '#0F172A' },
  dayTabText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  dayTabTextActive: { color: '#FFFFFF' },
  addDayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: '#EFF6FF',
  },
  addDayText: { fontSize: 12.5, fontWeight: '700', color: '#2563EB' },
  content: { padding: 16, gap: 12 },
  viewMapRouteBtn: {
    backgroundColor: '#003580',
    height: 46,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  viewMapRouteText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  emptyText: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 13.5,
    marginVertical: 24,
  },
  stopCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  stopTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  numBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { fontSize: 13, fontWeight: '800', color: '#2563EB' },
  stopName: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  stopTime: { fontSize: 12, color: '#64748B', marginTop: 2 },
  navMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0F172A',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  navMiniText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  stopNote: { marginTop: 8, fontSize: 12.5, color: '#475569' },
  addStopBtn: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  addStopText: { fontSize: 14, fontWeight: '800', color: '#2563EB' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 20,
    gap: 10,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  inputWithSpinner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: '#0F172A',
  },
  geoDropdown: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    overflow: 'hidden',
  },
  geoOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  geoOptionActive: {
    backgroundColor: '#EFF6FF',
  },
  geoOptionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  geoOptionAddr: {
    fontSize: 11,
    color: '#64748B',
  },
  coordConfirmedText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#16A34A',
  },
  modalBtnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: { fontSize: 14, fontWeight: '700', color: '#475569' },
  saveBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
});
