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

const MAPBOX_TOKEN =
  'pk.eyJ1IjoiY29vbGVzdDEwMDEiLCJhIjoiY21uYmY2cnNpMHRiaDJxcTI4NHRmbnB2MSJ9.wFN8MhodEVQ04Rp17A4V8A';

// 常見地標／公園／美食保底表：避免外部地理搜尋缺漏時搜不到熱門地點
const FAMOUS_TAIWAN_PLACES = [
  {
    id: 'preset-daan-park',
    name: '大安森林公園',
    aliases: ['大安公園', '森林公園', 'daan park', 'daan forest park'],
    address: '台北市大安區新生南路二段1號',
    lat: 25.033006,
    lng: 121.535461,
  },
  {
    id: 'preset-din-tai-fung-xinyi',
    name: '鼎泰豐 新生店',
    aliases: ['鼎泰豐', 'dintaifung', 'din tai fung', '鼎泰豐新生'],
    address: '台北市大安區信義路二段194號',
    lat: 25.033565,
    lng: 121.530576,
  },
  {
    id: 'preset-din-tai-fung-101',
    name: '鼎泰豐 台北101店',
    aliases: ['鼎泰豐101', '101鼎泰豐'],
    address: '台北市信義區市府路45號B1',
    lat: 25.033964,
    lng: 121.564468,
  },
  {
    id: 'preset-taipei-101',
    name: '臺北101',
    aliases: ['台北101', '台北 101', '臺北 101', 'taipei 101', '101'],
    address: '台北市信義區信義路五段7號',
    lat: 25.033964,
    lng: 121.564468,
  },
  {
    id: 'preset-ximending',
    name: '西門町',
    aliases: ['西門', 'ximending'],
    address: '台北市萬華區成都路',
    lat: 25.042185,
    lng: 121.508106,
  },
  {
    id: 'preset-dadaocheng',
    name: '大稻埕碼頭',
    aliases: ['大稻埕', '迪化街'],
    address: '台北市大同區民生西路底',
    lat: 25.05743,
    lng: 121.50945,
  },
  {
    id: 'preset-chiang-kai-shek',
    name: '中正紀念堂',
    aliases: ['自由廣場', '中正紀念堂捷運站'],
    address: '台北市中正區中山南路21號',
    lat: 25.034632,
    lng: 121.521869,
  },
  {
    id: 'preset-huashan',
    name: '華山1914文化創意產業園區',
    aliases: ['華山', '華山文創', '華山1914'],
    address: '台北市中正區八德路一段1號',
    lat: 25.044162,
    lng: 121.529464,
  },
  {
    id: 'preset-songshan-cultural',
    name: '松山文創園區',
    aliases: ['松菸', '松山文創'],
    address: '台北市信義區光復南路133號',
    lat: 25.043652,
    lng: 121.560602,
  },
];

function normalizeTaipeiChars(str) {
  return String(str || '')
    .replace(/台/g, '臺')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function extractPlaceTitle(feature, fallback) {
  const props = feature?.properties || {};
  const rawName =
    props.name ||
    props.name_preferred ||
    feature?.text_zh ||
    feature?.text ||
    fallback;
  return String(rawName || fallback).trim();
}

function isGreaterTaipeiResult(place) {
  const text = `${place.name} ${place.address}`;
  return /台北|臺北|新北|基隆|信義|大安|中正|中山|萬華|松山|士林|北投|內湖|南港|文山|板橋|三重|中和|永和|新莊|新店|淡水|汐止/.test(
    text
  );
}

function scorePlaceMatch(place, normQ) {
  const normName = normalizeTaipeiChars(place.name);
  let score = 0;
  if (normName === normQ) score += 100;
  else if (normName.startsWith(normQ)) score += 60;
  else if (normName.includes(normQ)) score += 40;

  if (isGreaterTaipeiResult(place)) score += 20;
  if (String(place.id || '').startsWith('preset-')) score += 10;
  return score;
}

function matchPresetPlaces(cleanQuery) {
  const normQ = normalizeTaipeiChars(cleanQuery);
  if (!normQ) return [];
  return FAMOUS_TAIWAN_PLACES.filter((p) => {
    const candidates = [p.name, ...(p.aliases || [])].map(normalizeTaipeiChars);
    return candidates.some((c) => c.includes(normQ) || normQ.includes(c));
  }).map(({ aliases, ...rest }) => rest);
}

async function searchPlacesByName(query, proximityCoords) {
  const clean = query.trim();
  if (!clean) return [];

  const normQ = normalizeTaipeiChars(clean);
  const presetMatches = matchPresetPlaces(clean);
  const prox = proximityCoords
    ? `&proximity=${proximityCoords.longitude},${proximityCoords.latitude}`
    : '&proximity=121.517,25.0478';

  const variantQueries = Array.from(
    new Set([clean, clean.replace(/台/g, '臺'), clean.replace(/臺/g, '台')])
  );

  const collected = [...presetMatches];

  // 1. 先查 OpenStreetMap Nominatim（對公園、餐廳、店家名稱較友善）
  for (const qVariant of variantQueries.slice(0, 2)) {
    try {
      const nomUrl =
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=tw&limit=6&q=${encodeURIComponent(qVariant)}`;
      const res = await fetch(nomUrl, {
        headers: { 'Accept-Language': 'zh-TW', 'User-Agent': 'TaipeiNowApp/1.0' },
      });
      const list = await res.json();
      if (Array.isArray(list)) {
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          const addr = item.address || {};
          const placeName =
            item.name ||
            addr.tourism ||
            addr.amenity ||
            addr.leisure ||
            addr.shop ||
            addr.restaurant ||
            (item.display_name || '').split(',')[0] ||
            clean;
          collected.push({
            id: `nom-${i}-${item.place_id}`,
            name: String(placeName).trim(),
            address: item.display_name || '',
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon),
          });
        }
      }
    } catch (_) {}
  }

  // 2. 再補查 Mapbox POI / 地標 / 行政區
  for (const qVariant of variantQueries.slice(0, 2)) {
    try {
      const poiUrl =
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(qVariant)}.json` +
        `?country=tw&language=zh-Hant&types=poi,place,locality,neighborhood&limit=6${prox}&access_token=${MAPBOX_TOKEN}`;
      const res = await fetch(poiUrl);
      const data = await res.json();
      if (Array.isArray(data?.features)) {
        for (const f of data.features) {
          if (!Array.isArray(f.center) || f.center.length < 2) continue;
          collected.push({
            id: f.id,
            name: extractPlaceTitle(f, clean),
            address: f.place_name || '',
            lat: Number(f.center[1]),
            lng: Number(f.center[0]),
          });
        }
      }
    } catch (_) {}
  }

  const uniqueMap = new Map();
  for (const item of collected) {
    if (!Number.isFinite(item.lat) || !Number.isFinite(item.lng)) continue;
    const key = `${normalizeTaipeiChars(item.name)}-${item.lat.toFixed(3)}-${item.lng.toFixed(3)}`;
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, item);
    }
  }

  return Array.from(uniqueMap.values())
    .sort((a, b) => scorePlaceMatch(b, normQ) - scorePlaceMatch(a, normQ))
    .slice(0, 6);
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
