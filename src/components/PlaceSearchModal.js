/**
 * PlaceSearchModal.js - Google Search Bar 風格即時地理搜尋與自動補全（無寫死資料，即時連線地理 API）
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const RECENT_STORAGE_KEY = '@taipei_twin_recent_places_v1';

// 將輸入的關鍵字在標題中粗體高亮（類似 Google Search Bar Autocomplete）
function HighlightedTitle({ text, keyword }) {
  const cleanKw = keyword.trim();
  if (!cleanKw) {
    return <Text style={styles.placeName}>{text}</Text>;
  }
  const idx = text.toLowerCase().indexOf(cleanKw.toLowerCase());
  if (idx === -1) {
    return <Text style={styles.placeName}>{text}</Text>;
  }
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + cleanKw.length);
  const after = text.slice(idx + cleanKw.length);

  return (
    <Text style={styles.placeName} numberOfLines={1}>
      {before}
      <Text style={styles.placeNameBold}>{match}</Text>
      {after}
    </Text>
  );
}

export default function PlaceSearchModal({ visible, onClose, onPick }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [recentPlaces, setRecentPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const abortControllerRef = useRef(null);

  // 載入歷史搜尋紀錄
  useEffect(() => {
    if (!visible) return;
    AsyncStorage.getItem(RECENT_STORAGE_KEY)
      .then((raw) => {
        if (raw) setRecentPlaces(JSON.parse(raw));
      })
      .catch(() => {});
  }, [visible]);

  // Debounce 300ms 即時向 Nominatim Geocoding API 查詢雙北與台灣真實地點
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      setErrorMsg('');
      return;
    }

    const timer = setTimeout(async () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoading(true);
      setErrorMsg('');

      try {
        // 優先限定大台北生活圈 viewbox (121.35,24.85 ~ 121.85,25.25)，並回傳繁體中文地址細節
        const url =
          `https://nominatim.openstreetmap.org/search?` +
          `q=${encodeURIComponent(trimmed)}` +
          `&format=jsonv2&addressdetails=1&limit=10&countrycodes=tw` +
          `&viewbox=121.35,25.25,121.85,24.85&bounded=0`;

        const res = await fetch(url, {
          signal: controller.signal,
          headers: {
            'Accept-Language': 'zh-TW,zh;q=0.9,en;q=0.8',
            'User-Agent': 'TaipeiDigitalTwinApp/1.0',
          },
        });

        if (!res.ok) throw new Error('Network error');
        const data = await res.json();

        const mapped = (Array.isArray(data) ? data : []).map((item) => {
          const addr = item.address || {};
          const primaryName =
            item.name ||
            addr.amenity ||
            addr.tourism ||
            addr.leisure ||
            addr.road ||
            item.display_name.split(',')[0];

          const city = addr.city || addr.county || '';
          const district = addr.suburb || addr.district || addr.town || '';
          const road = addr.road || '';
          const subAddress = [city, district, road].filter(Boolean).join(' · ');

          return {
            id: String(item.place_id),
            name: primaryName.trim(),
            address: subAddress || item.display_name,
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon),
          };
        });

        setResults(mapped);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setErrorMsg('暫時無法連線搜尋服務，請檢查網路連線');
        }
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelectPlace = async (place) => {
    // 存入最近搜尋紀錄（最多保留 6 筆）
    try {
      const nextRecent = [
        place,
        ...recentPlaces.filter((p) => p.name !== place.name),
      ].slice(0, 6);
      setRecentPlaces(nextRecent);
      await AsyncStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(nextRecent));
    } catch (_) {}

    onPick({
      name: place.name,
      lat: place.lat,
      lng: place.lng,
    });
    setQuery('');
    setResults([]);
  };

  const clearRecent = async () => {
    setRecentPlaces([]);
    await AsyncStorage.removeItem(RECENT_STORAGE_KEY).catch(() => {});
  };

  const isTyping = query.trim().length > 0;
  const displayList = isTyping ? results : recentPlaces;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          {/* Google Search Bar 風格懸浮圓角搜尋框 */}
          <View style={styles.googleSearchBar}>
            <TouchableOpacity style={styles.barIconBtn} onPress={onClose}>
              <Ionicons name="arrow-back" size={20} color="#334155" />
            </TouchableOpacity>

            <TextInput
              style={styles.input}
              placeholder="搜尋任何地點、車站、咖啡廳或景點..."
              placeholderTextColor="#94A3B8"
              value={query}
              onChangeText={setQuery}
              autoFocus
              returnKeyType="search"
            />

            {loading ? (
              <ActivityIndicator size="small" color="#2563EB" style={{ marginRight: 8 }} />
            ) : query.length > 0 ? (
              <TouchableOpacity
                style={styles.barIconBtn}
                onPress={() => {
                  setQuery('');
                  setResults([]);
                }}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            ) : (
              <View style={styles.barIconBtn}>
                <Ionicons name="search" size={19} color="#2563EB" />
              </View>
            )}
          </View>

          {/* 狀態標頭列 */}
          {!isTyping && recentPlaces.length > 0 && (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>最近搜尋</Text>
              <TouchableOpacity onPress={clearRecent}>
                <Text style={styles.clearText}>清除紀錄</Text>
              </TouchableOpacity>
            </View>
          )}

          {errorMsg ? (
            <View style={styles.emptyState}>
              <Ionicons name="cloud-offline-outline" size={28} color="#94A3B8" />
              <Text style={styles.emptyText}>{errorMsg}</Text>
            </View>
          ) : (
            <FlatList
              data={displayList}
              keyExtractor={(item, index) => `${item.id || item.name}-${index}`}
              keyboardShouldPersistTaps="handled"
              style={styles.list}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.suggestionRow}
                  activeOpacity={0.7}
                  onPress={() => handleSelectPlace(item)}
                >
                  <View style={styles.leadingIconWrap}>
                    <Ionicons
                      name={isTyping ? 'location-outline' : 'time-outline'}
                      size={18}
                      color="#64748B"
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <HighlightedTitle text={item.name} keyword={query} />
                    {!!item.address && (
                      <Text style={styles.placeAddress} numberOfLines={1}>
                        {item.address}
                      </Text>
                    )}
                  </View>

                  <Ionicons name="arrow-up-outline" size={17} color="#94A3B8" style={{ transform: [{ rotate: '-45deg' }] }} />
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                isTyping && !loading ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="search-outline" size={28} color="#94A3B8" />
                    <Text style={styles.emptyText}>
                      找不到與「{query.trim()}」相符的地點，請嘗試更完整名稱
                    </Text>
                  </View>
                ) : !isTyping ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="compass-outline" size={28} color="#94A3B8" />
                    <Text style={styles.emptyText}>
                      輸入關鍵字即時搜尋全台地圖資料庫
                    </Text>
                  </View>
                ) : null
              }
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    justifyContent: 'flex-start',
    paddingTop: Platform.OS === 'android' ? 36 : 54,
    paddingHorizontal: 14,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingTop: 10,
    paddingBottom: 14,
    maxHeight: '78%',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 10,
  },

  // Google Search Bar 膠囊樣式
  googleSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 26,
    marginHorizontal: 12,
    height: 50,
    paddingHorizontal: 6,
  },
  barIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontSize: 15.5,
    color: '#0F172A',
    paddingHorizontal: 6,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 6,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  clearText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
  },

  list: {
    marginTop: 4,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  leadingIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeName: {
    fontSize: 15,
    color: '#334155',
  },
  placeNameBold: {
    fontWeight: '800',
    color: '#0F172A',
  },
  placeAddress: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
    gap: 8,
  },
  emptyText: {
    fontSize: 13.5,
    color: '#64748B',
    textAlign: 'center',
  },
});