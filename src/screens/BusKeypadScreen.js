/**
 * BusKeypadScreen.js - 純白現代公車路線查詢
 * 1. 自動依據使用者當前 GPS 抓取距離最近的上車站牌與經過路線即時到站時間（TDX）
 * 2. 支援雙北公車路線輸入與即時搜尋建議，選定後切回 3D 地圖每 15 秒追蹤該路線全部車輛
 */

import React, { useEffect, useState, useMemo } from 'react';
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
import { DEMO_TAIPEI_STATION } from '../store/appStore';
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

export default function BusKeypadScreen({ navigation }) {
  const { coords } = useUserLocation();

  const safeCoords = useMemo(() => {
    if (coords && Number.isFinite(coords.latitude) && Number.isFinite(coords.longitude)) {
      return { latitude: coords.latitude, longitude: coords.longitude };
    }
    return {
      latitude: DEMO_TAIPEI_STATION.latitude,
      longitude: DEMO_TAIPEI_STATION.longitude,
    };
  }, [coords]);

  const [city, setCity] = useState('Taipei'); // 'Taipei' | 'NewTaipei'
  const [routeText, setRouteText] = useState('');

  // TDX 雙北路線快取（用於輸入即時過濾起訖站）
  const [allRoutes, setAllRoutes] = useState([]);

  // 距離使用者最近的上車站牌與經過路線
  const [nearbyStopInfo, setNearbyStopInfo] = useState(null);
  const [loadingNearby, setLoadingNearby] = useState(false);

  useEffect(() => {
    BusService.getRoutes()
      .then((res) => setAllRoutes(res.routes || []))
      .catch(() => {});
  }, []);

  const latKey = safeCoords.latitude.toFixed(3);
  const lngKey = safeCoords.longitude.toFixed(3);

  useEffect(() => {
    let cancelled = false;
    setLoadingNearby(true);
    BusService.getNearbyStopArrivals(city, safeCoords.latitude, safeCoords.longitude)
      .then((info) => {
        if (!cancelled) setNearbyStopInfo(info);
      })
      .catch(() => {
        if (!cancelled) setNearbyStopInfo(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingNearby(false);
      });

    return () => {
      cancelled = true;
    };
  }, [city, latKey, lngKey]);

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
        <Text style={styles.headerTitle}>公車動態查詢</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 雙北切換 */}
        <View style={styles.segmentWrap}>
          <TouchableOpacity
            style={[styles.segmentBtn, city === 'Taipei' && styles.segmentBtnActive]}
            onPress={() => setCity('Taipei')}
          >
            <Text style={[styles.segmentText, city === 'Taipei' && styles.segmentTextActive]}>
              台北市公車
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segmentBtn, city === 'NewTaipei' && styles.segmentBtnActive]}
            onPress={() => setCity('NewTaipei')}
          >
            <Text style={[styles.segmentText, city === 'NewTaipei' && styles.segmentTextActive]}>
              新北市公車
            </Text>
          </TouchableOpacity>
        </View>

        {/* TDX 即時定位：距離你最近的上車站牌與經過路線 */}
        <View style={styles.nearbyCard}>
          <View style={styles.nearbyHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
              <Ionicons name="navigate" size={15} color="#2563EB" />
              <Text style={styles.nearbyTitle} numberOfLines={1}>
                {loadingNearby
                  ? '正在搜尋最近公車站牌…'
                  : nearbyStopInfo
                  ? `最近站牌：${nearbyStopInfo.stopName}（步行約 ${nearbyStopInfo.distanceMeters}m）`
                  : '附近 500m 內無該市公車站牌'}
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
                    handleSearch(rt.routeName, city);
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

        {/* 路線輸入與匹配清單 */}
        <View style={styles.displayCard}>
          <View style={styles.displayLabelRow}>
            <View style={styles.cityTag}>
              <Ionicons name="bus" size={13} color="#2563EB" />
              <Text style={styles.cityTagText}>
                {city === 'Taipei' ? '台北市' : '新北市'}
              </Text>
            </View>
            {routeText.length > 0 && (
              <TouchableOpacity onPress={() => setRouteText('')}>
                <Text style={styles.clearLink}>清除重填</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.routeInputBox}>
            <Text
              style={[
                styles.routeBigText,
                !routeText && { color: '#94A3B8', fontSize: 20, fontWeight: '600' },
              ]}
            >
              {routeText || '請使用下方鍵盤輸入路線'}
            </Text>
          </View>

          {matchedRoutes.length > 0 && (
            <>
              <Text style={styles.quickSectionLabel}>符合路線（點擊直接在地圖追蹤）</Text>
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
                      {item.from && item.to ? `${item.from} ⇄ ${item.to}` : '點擊即時追蹤'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}
        </View>

        {/* 公車專用軟鍵盤 */}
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
            <Text style={styles.submitBtnText}>
              {routeText.trim()
                ? `在地圖上追蹤「${routeText.trim()}」公車動態`
                : '請先輸入公車路線號碼'}
            </Text>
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
  prefixPill: { paddingHorizontal: 15, paddingVertical: 9, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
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