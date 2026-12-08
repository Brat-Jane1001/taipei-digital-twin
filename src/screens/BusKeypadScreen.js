/**
 * BusKeypadScreen.js - 純白現代公車路線查詢（支援多語系 ＋ 關 DEMO 在台南實測附近站牌）
 */

import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import useUserLocation from '../hooks/useUserLocation';
import { useAppStore, DEMO_TAIPEI_STATION } from '../store/appStore';
import BusService from '../services/BusService';

const PREFIX_KEYS = [
  { label: '紅', bg: '#FEE2E2', text: '#DC2626' },
  { label: '藍', bg: '#DBEAFE', text: '#2563EB' },
  { label: '綠', bg: '#DCFCE7', text: '#16A34A' },
  { label: '棕', bg: '#FEF3C7', text: '#B45309' },
  { label: '橘', bg: '#FFEDD5', text: '#EA580C' },
  { label: '小', bg: '#F1F5F9', text: '#475569' },
  { label: '幹線', bg: '#EDE9FE', text: '#7C3AED' },
];

const NUM_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['重設', '0', '⌫'],
];

const BUS_UI_I18N = {
  'zh-TW': {
    taipei: '台北市公車',
    newTaipei: '新北市公車',
    taipeiShort: '台北市',
    newTaipeiShort: '新北市',
    searching: '正在搜尋最近公車站牌…',
    nearest: (name, m, isLocalTainan) =>
      `${isLocalTainan ? '台南最近站牌' : '最近站牌'}：${name}（步行約 ${m}m）`,
    none: '附近 500m 內無公車站牌',
    placeholder: '請使用下方鍵盤輸入路線',
    matchedLabel: '符合路線（點擊直接在地圖追蹤）',
    tapToTrack: '點擊即時追蹤',
    submit: (r) => (r ? `在地圖上追蹤「${r}」公車動態` : '請先輸入公車路線號碼'),
    clear: '清除重填',
  },
  'en-US': {
    taipei: 'Taipei Bus',
    newTaipei: 'New Taipei Bus',
    taipeiShort: 'Taipei',
    newTaipeiShort: 'New Taipei',
    searching: 'Finding nearest bus stop…',
    nearest: (name, m, isLocalTainan) =>
      `${isLocalTainan ? 'Tainan Stop' : 'Nearest'}: ${name} (${m}m walk)`,
    none: 'No bus stops found within 500m',
    placeholder: 'Use the keypad below to enter a route',
    matchedLabel: 'Matching routes (tap to track on map)',
    tapToTrack: 'Tap to track live',
    submit: (r) => (r ? `Track Bus "${r}" on 3D Map` : 'Enter a bus route number'),
    clear: 'Clear',
  },
  'ja-JP': {
    taipei: '台北市バス',
    newTaipei: '新北市バス',
    taipeiShort: '台北市',
    newTaipeiShort: '新北市',
    searching: '最寄りのバス停を検索中…',
    nearest: (name, m, isLocalTainan) =>
      `${isLocalTainan ? '台南最寄り' : '最寄り'}：${name}（徒歩約 ${m}m）`,
    none: '周囲 500m 以内にバス停がありません',
    placeholder: '下のキーパッドで路線番号を入力',
    matchedLabel: '一致する路線（タップして地図で追跡）',
    tapToTrack: 'タップして追跡',
    submit: (r) => (r ? `「${r}」を 3D マップで追跡` : '路線番号を入力してください'),
    clear: 'クリア',
  },
  'ko-KR': {
    taipei: '타이베이 시내버스',
    newTaipei: '신베이 시내버스',
    taipeiShort: '타이베이',
    newTaipeiShort: '신베이',
    searching: '가장 가까운 정류장 검색 중…',
    nearest: (name, m, isLocalTainan) =>
      `${isLocalTainan ? '타이난 정류장' : '최근접 정류장'}: ${name} (도보 약 ${m}m)`,
    none: '반경 500m 내 버스 정류장이 없습니다',
    placeholder: '아래 키패드로 노선 번호를 입력하세요',
    matchedLabel: '일치하는 노선 (탭하여 지도에서 추적)',
    tapToTrack: '실시간 추적',
    submit: (r) => (r ? `"${r}" 실시간 위치 지도 보기` : '버스 노선 번호를 입력하세요'),
    clear: '지우기',
  },
};

export default function BusKeypadScreen({ navigation }) {
  const { coords, isDemo } = useUserLocation();
  const { language, t } = useAppStore();
  const ui = BUS_UI_I18N[language] || BUS_UI_I18N['zh-TW'];

  const safeCoords = useMemo(() => {
    if (coords && Number.isFinite(coords.latitude) && Number.isFinite(coords.longitude)) {
      return { latitude: coords.latitude, longitude: coords.longitude };
    }
    return {
      latitude: DEMO_TAIPEI_STATION.latitude,
      longitude: DEMO_TAIPEI_STATION.longitude,
    };
  }, [coords?.latitude, coords?.longitude]);

  const [city, setCity] = useState('Taipei'); // 'Taipei' | 'NewTaipei'
  const [routeText, setRouteText] = useState('');
  const [allRoutes, setAllRoutes] = useState([]);
  const [nearbyStopInfo, setNearbyStopInfo] = useState(null);
  const [loadingNearby, setLoadingNearby] = useState(false);
  const lastNavRef = useRef({ key: '', at: 0 });

  const isLocalTainan = !isDemo && safeCoords.latitude < 24.5;
  const nearbyQueryCity = isLocalTainan ? 'Tainan' : city;

  useEffect(() => {
    let active = true;
    const loadRoutesWithRetry = async () => {
      try {
        const res = await BusService.getRoutes();
        if (active && Array.isArray(res?.routes) && res.routes.length > 0) {
          setAllRoutes(res.routes);
          return;
        }
      } catch (_) {}

      await new Promise((r) => setTimeout(r, 800));
      if (!active) return;
      try {
        const retryRes = await BusService.getRoutes();
        if (active && Array.isArray(retryRes?.routes)) {
          setAllRoutes(retryRes.routes);
        }
      } catch (_) {}
    };
    loadRoutesWithRetry();
    return () => {
      active = false;
    };
  }, []);

  const latKey = safeCoords.latitude.toFixed(3);
  const lngKey = safeCoords.longitude.toFixed(3);

  useEffect(() => {
    let cancelled = false;
    setLoadingNearby(true);

    const loadNearby = async () => {
      try {
        let info = await BusService.getNearbyStopArrivals(
          nearbyQueryCity,
          safeCoords.latitude,
          safeCoords.longitude
        );
        if (!info && !cancelled) {
          await new Promise((r) => setTimeout(r, 600));
          if (!cancelled) {
            info = await BusService.getNearbyStopArrivals(
              nearbyQueryCity,
              safeCoords.latitude,
              safeCoords.longitude
            );
          }
        }
        if (!cancelled) setNearbyStopInfo(info);
      } catch (_) {
        if (!cancelled) setNearbyStopInfo(null);
      } finally {
        if (!cancelled) setLoadingNearby(false);
      }
    };

    loadNearby();
    return () => {
      cancelled = true;
    };
  }, [nearbyQueryCity, latKey, lngKey]);

  const matchedRoutes = routeText.trim()
    ? allRoutes
        .filter(
          (r) =>
            r.city === city &&
            r.name &&
            r.name.toLowerCase().includes(routeText.trim().toLowerCase())
        )
        .slice(0, 6)
    : [];

  const handleKeyPress = (key) => {
    if (key === '重設') {
      setRouteText('');
      return;
    }
    if (key === '⌫') {
      setRouteText((prev) => prev.slice(0, -1));
      return;
    }
    if (routeText.length >= 10) return;
    setRouteText((prev) => prev + key);
  };

  const handleSearch = (targetRoute = routeText, targetCity = city) => {
    const clean = targetRoute.trim();
    if (!clean) return;
    const navKey = `${targetCity}:${clean}`;
    const now = Date.now();
    if (lastNavRef.current.key === navKey && now - lastNavRef.current.at < 450) {
      return;
    }
    lastNavRef.current = { key: navKey, at: now };

    navigation.navigate('MainExplore', {
      busRoute: {
        city: targetCity,
        name: clean,
      },
    });
  };

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Home');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <Ionicons name="chevron-back" size={22} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t.busScreenTitle}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.segmentWrap}>
          <TouchableOpacity
            style={[styles.segmentBtn, city === 'Taipei' && styles.segmentBtnActive]}
            onPress={() => setCity('Taipei')}
          >
            <Text style={[styles.segmentText, city === 'Taipei' && styles.segmentTextActive]}>
              {ui.taipei}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segmentBtn, city === 'NewTaipei' && styles.segmentBtnActive]}
            onPress={() => setCity('NewTaipei')}
          >
            <Text style={[styles.segmentText, city === 'NewTaipei' && styles.segmentTextActive]}>
              {ui.newTaipei}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.nearbyCard}>
          <View style={styles.nearbyHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
              <Ionicons name="navigate" size={15} color="#2563EB" />
              <Text style={styles.nearbyTitle} numberOfLines={1}>
                {loadingNearby
                  ? ui.searching
                  : nearbyStopInfo
                  ? ui.nearest(
                      nearbyStopInfo.stopName,
                      nearbyStopInfo.distanceMeters,
                      isLocalTainan
                    )
                  : ui.none}
              </Text>
            </View>
            {loadingNearby && <ActivityIndicator size="small" color="#2563EB" />}
          </View>

          {nearbyStopInfo?.routes?.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickChipsRow}
            >
              {nearbyStopInfo.routes.map((rt, idx) => (
                <TouchableOpacity
                  key={`${rt.routeName}-${idx}`}
                  style={styles.arrivalChip}
                  onPress={() => {
                    setRouteText(rt.routeName);
                    handleSearch(rt.routeName, nearbyQueryCity);
                  }}
                >
                  <Text style={styles.arrivalRoute}>{rt.routeName}</Text>
                  <Text
                    style={[
                      styles.arrivalEta,
                      rt.etaLabel === '即將進站' && { color: '#DC2626', fontWeight: '800' },
                    ]}
                  >
                    {rt.etaLabel}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.displayCard}>
          <View style={styles.displayLabelRow}>
            <View style={styles.cityTag}>
              <Ionicons name="bus" size={13} color="#2563EB" />
              <Text style={styles.cityTagText}>
                {city === 'Taipei' ? ui.taipeiShort : ui.newTaipeiShort}
              </Text>
            </View>
            {routeText.length > 0 && (
              <TouchableOpacity onPress={() => setRouteText('')}>
                <Text style={styles.clearLink}>{ui.clear}</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.routeInputBox}>
            <Text
              style={[
                styles.routeBigText,
                !routeText && { color: '#94A3B8', fontSize: 18, fontWeight: '600' },
              ]}
            >
              {routeText || ui.placeholder}
            </Text>
          </View>

          {matchedRoutes.length > 0 && (
            <>
              <Text style={styles.quickSectionLabel}>{ui.matchedLabel}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickChipsRow}
              >
                {matchedRoutes.map((item) => (
                  <TouchableOpacity
                    key={`${item.city}-${item.name}`}
                    style={styles.quickChip}
                    onPress={() => {
                      setRouteText(item.name);
                      handleSearch(item.name, item.city);
                    }}
                  >
                    <Text style={styles.quickChipName}>{item.name}</Text>
                    <Text style={styles.quickChipDesc} numberOfLines={1}>
                      {item.from && item.to ? `${item.from} ⇄ ${item.to}` : ui.tapToTrack}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}
        </View>

        <View style={styles.keypadCard}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.prefixRow}
          >
            {PREFIX_KEYS.map((p) => (
              <TouchableOpacity
                key={p.label}
                style={[styles.prefixPill, { backgroundColor: p.bg }]}
                onPress={() => handleKeyPress(p.label)}
              >
                <Text style={[styles.prefixText, { color: p.text }]}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.numGrid}>
            {NUM_ROWS.map((row, rIdx) => (
              <View key={rIdx} style={styles.numRow}>
                {row.map((key) => {
                  const isFunc = key === '重設' || key === '⌫';
                  return (
                    <TouchableOpacity
                      key={key}
                      activeOpacity={0.7}
                      style={[styles.numKey, isFunc && styles.numKeyFunc]}
                      onPress={() => handleKeyPress(key)}
                    >
                      <Text style={[styles.numKeyText, isFunc && styles.numKeyFuncText]}>
                        {key}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={!routeText.trim()}
            style={[styles.submitBtn, !routeText.trim() && styles.submitBtnDisabled]}
            onPress={() => handleSearch()}
          >
            <Ionicons name="map-outline" size={18} color="#FFFFFF" />
            <Text style={styles.submitBtnText}>{ui.submit(routeText.trim())}</Text>
          </TouchableOpacity>
        </View>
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
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  backBtn: {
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
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 18, paddingBottom: 32 },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 16,
    padding: 4,
    marginBottom: 12,
  },
  segmentBtn: { flex: 1, paddingVertical: 9, borderRadius: 12, alignItems: 'center' },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentText: { fontSize: 13.5, fontWeight: '600', color: '#64748B' },
  segmentTextActive: { color: '#0F172A', fontWeight: '800' },

  nearbyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    marginBottom: 12,
  },
  nearbyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  nearbyTitle: { fontSize: 13, fontWeight: '800', color: '#1E3A8A', flex: 1 },
  arrivalChip: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignItems: 'center',
  },
  arrivalRoute: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  arrivalEta: { fontSize: 11.5, fontWeight: '600', color: '#2563EB', marginTop: 2 },

  displayCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  displayLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cityTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  cityTagText: { fontSize: 12, fontWeight: '700', color: '#2563EB' },
  clearLink: { fontSize: 12.5, fontWeight: '600', color: '#64748B' },
  routeInputBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    height: 60,
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  routeBigText: { fontSize: 32, fontWeight: '800', color: '#0F172A', letterSpacing: 1 },
  quickSectionLabel: { fontSize: 12, fontWeight: '700', color: '#64748B', marginBottom: 8 },
  quickChipsRow: { gap: 8 },
  quickChip: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: 170,
  },
  quickChipName: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  quickChipDesc: { fontSize: 11, color: '#64748B', marginTop: 2 },

  keypadCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  prefixRow: { gap: 8, paddingBottom: 12 },
  prefixPill: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefixText: { fontSize: 14, fontWeight: '800' },
  numGrid: { gap: 8, marginBottom: 14 },
  numRow: { flexDirection: 'row', gap: 8 },
  numKey: {
    flex: 1,
    height: Platform.OS === 'android' ? 52 : 56,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  numKeyFunc: { backgroundColor: '#F1F5F9' },
  numKeyText: { fontSize: 22, fontWeight: '700', color: '#0F172A' },
  numKeyFuncText: { fontSize: 15, fontWeight: '700', color: '#475569' },
  submitBtn: {
    backgroundColor: '#0F172A',
    height: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitBtnDisabled: { backgroundColor: '#94A3B8' },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});