/**
 * src/screens/TripsScreen.js
<<<<<<< Updated upstream
 * 我的旅遊行程規劃（支援全介面多語系、整日地圖路線預覽、單點導航）
=======
 * 我的旅遊行程規劃（支援真實 Geocoding 地點搜尋取得精準座標、整日地圖路線預覽、單點導航、跳轉地圖挑選景點）
>>>>>>> Stashed changes
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Modal,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/appStore';

export default function TripsScreen({ navigation }) {
  const { t, tripTitle, tripDays, setTripDays } = useAppStore();
  const [activeDay, setActiveDay] = useState(1);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [stopName, setStopName] = useState('');
  const [stopTime, setStopTime] = useState('15:00');
  const [stopNote, setStopNote] = useState('');

  const currentDayObj =
    tripDays.find((d) => d.day === activeDay) || tripDays[0];

  const handleAddDay = () => {
    const nextDayNum = tripDays.length + 1;
    setTripDays((prev) => [
      ...prev,
      { day: nextDayNum, subtitle: `Day ${nextDayNum}`, stops: [] },
    ]);
    setActiveDay(nextDayNum);
  };

<<<<<<< Updated upstream
  const handleAddStop = () => {
    if (!stopName.trim()) return;
=======
  const handleAddStop = async () => {
    const cleanName = stopName.trim();
    if (!cleanName) return;

    let target = selectedGeo;
    if (!target) {
      setIsSearchingGeo(true);
      const results = await geocodePlace(cleanName, coords);
      setIsSearchingGeo(false);
      if (results.length > 0) {
        target = results[0];
      }
    }

    if (!target || !Number.isFinite(target.lat) || !Number.isFinite(target.lng)) {
      Alert.alert(
        '找不到該地點座標',
        '請輸入更完整的台灣地標或地址名稱（例如「台北101」、「西門町」），並點選下方搜尋結果。'
      );
      return;
    }

>>>>>>> Stashed changes
    const newStop = {
      id: `st-${Date.now()}`,
      name: stopName.trim(),
      lat: 25.0418 + (Math.random() - 0.5) * 0.02,
      lng: 121.535 + (Math.random() - 0.5) * 0.02,
      timeSlot: stopTime.trim() || '15:00',
      score: '9.2',
      tag: 'Custom Stop',
      note: stopNote.trim() || 'Taipei Explorer',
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
      .map((d) => `Day ${d.day}: ${d.stops.map((s) => s.name).join(' -> ')}`)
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
                  <Text style={styles.stopTime}>{st.timeSlot}</Text>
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
          onPress={() => setAddModalOpen(true)}
        >
          <Ionicons name="add-circle" size={18} color="#2563EB" />
          <Text style={styles.addStopText}>{t.addStopBtn}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.explorePickBtn}
          onPress={() => navigation.navigate('MainExplore', { pickForDay: currentDayObj?.day || 1 })}
        >
          <Ionicons name="compass-outline" size={18} color="#0F172A" />
          <Text style={styles.explorePickText}>前往 3D 地圖探索並挑選景點加入 Day {currentDayObj?.day || 1}</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={addModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t.tripStopModalTitle}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder={t.tripStopNamePlaceholder}
              value={stopName}
              onChangeText={setStopName}
            />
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
  explorePickBtn: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  explorePickText: { fontSize: 13.5, fontWeight: '700', color: '#0F172A' },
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
    gap: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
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