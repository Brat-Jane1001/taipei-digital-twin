/**
 * MeetupsScreen.js - 同好揪團（參考 Hinge / Bumble 現代社交探索 UI，純白卡片風格）
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  TextInput,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const INITIAL_MEETUPS = [
  {
    id: 'm-1',
    hostName: '林子晴 · 22',
    hostBadge: '臺大外文 · 咖啡控',
    avatarInitial: '晴',
    avatarBg: '#FEF3C7',
    avatarColor: '#B45309',
    title: '大稻埕老宅手沖咖啡＋碼頭看夕陽微旅行',
    category: '咖啡探店',
    dateLabel: '本週六 15:30',
    location: '大稻埕迪化街 · 永樂市場集合',
    lat: 25.0558,
    lng: 121.5096,
    spotsLeft: 2,
    totalSpots: 4,
    coverImage: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?w=800',
    promptQuestion: '這趟微旅行最期待的瞬間',
    promptAnswer: '想找喜歡拍照跟聊設計的朋友，一起在百年街屋喝完手沖後走到碼頭吹風看夕陽！',
    interests: ['手沖咖啡', '底片攝影', '老街散步'],
    joined: false,
  },
  {
    id: 'm-2',
    hostName: '陳柏宇 · 23',
    hostBadge: '政大資科 · 美食地圖',
    avatarInitial: '宇',
    avatarBg: '#DBEAFE',
    avatarColor: '#1D4ED8',
    title: '寧夏夜市米其林必比登小吃接力團',
    category: '夜市美食',
    dateLabel: '本週日 18:30',
    location: '捷運雙連站 1 號出口集合',
    lat: 25.0559,
    lng: 121.5153,
    spotsLeft: 3,
    totalSpots: 5,
    coverImage: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800',
    promptQuestion: '我的理想旅伴條件',
    promptAnswer: '戰力不用很強沒關係，大家每攤分食一點就可以一次吃到蚵仔煎、芋餅跟雞肉飯！',
    interests: ['在地小吃', '桌遊交流', '夜間散步'],
    joined: false,
  },
  {
    id: 'm-3',
    hostName: '張語柔 · 21',
    hostBadge: '師大設計 · 看展同好',
    avatarInitial: '柔',
    avatarBg: '#FCE7F3',
    avatarColor: '#BE185D',
    title: '華山 1914 週末插畫特展＋草地野餐局',
    category: '藝文看展',
    dateLabel: '下週三 14:00',
    location: '華山文創園區紅磚六合院前',
    lat: 25.0441,
    lng: 121.5294,
    spotsLeft: 1,
    totalSpots: 3,
    coverImage: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800',
    promptQuestion: '看完展之後的隱藏行程',
    promptAnswer: '逛完展覽如果天氣好，我們可以去旁邊買肉桂捲坐在大草地上聊天認識新朋友。',
    interests: ['插畫設計', '獨立音樂', '甜點探索'],
    joined: false,
  },
];

const FILTER_TABS = ['全部', '咖啡探店', '夜市美食', '藝文看展', '歷史散步'];

export default function MeetupsScreen({ navigation, route }) {
  const [meetups, setMeetups] = useState(INITIAL_MEETUPS);
  const [topTab, setTopTab] = useState('discover'); // 'discover' | 'mine'
  const [selectedFilter, setSelectedFilter] = useState('全部');

  // Hinge / Bumble 風格「破冰回應並申請 +1」彈窗
  const [replyTarget, setReplyTarget] = useState(null);
  const [icebreakerMsg, setIcebreakerMsg] = useState('');

  // 接收來自 CreateMeetupScreen 新建立的揪團
  useEffect(() => {
    if (route?.params?.newMeetup) {
      const created = route.params.newMeetup;
      setMeetups((prev) => {
        if (prev.some((m) => m.id === created.id)) return prev;
        return [created, ...prev];
      });
      setTopTab('mine');
    }
  }, [route?.params?.newMeetup]);

  const visibleList = meetups.filter((m) => {
    if (topTab === 'mine' && !m.joined) return false;
    if (selectedFilter !== '全部' && m.category !== selectedFilter) return false;
    return true;
  });

  const confirmJoinWithIcebreaker = () => {
    if (!replyTarget) return;
    setMeetups((prev) =>
      prev.map((m) =>
        m.id === replyTarget.id
          ? {
              ...m,
              joined: true,
              spotsLeft: Math.max(0, m.spotsLeft - 1),
              myNote: icebreakerMsg.trim() || '你好！我想一起參加這趟微旅行 👋',
            }
          : m
      )
    );
    setReplyTarget(null);
    setIcebreakerMsg('');
  };

  const cancelJoin = (id) => {
    setMeetups((prev) =>
      prev.map((m) =>
        m.id === id
          ? { ...m, joined: false, spotsLeft: m.spotsLeft + 1 }
          : m
      )
    );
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
      {/* 頂部導覽列（Hinge 風格大標題 + 發起按鈕） */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.circleBtn} onPress={goBack}>
          <Ionicons name="chevron-back" size={22} color="#0F172A" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>同好揪團</Text>

        <TouchableOpacity
          style={styles.createPillBtn}
          onPress={() => navigation.navigate('CreateMeetup')}
        >
          <Ionicons name="add" size={18} color="#0F172A" />
          <Text style={styles.createPillText}>發起</Text>
        </TouchableOpacity>
      </View>

      {/* Bumble 風格頂部分段切換：探索同好 / 我的報名 */}
      <View style={styles.segmentWrap}>
        <TouchableOpacity
          style={[styles.segmentBtn, topTab === 'discover' && styles.segmentBtnActive]}
          onPress={() => setTopTab('discover')}
        >
          <Text
            style={[
              styles.segmentText,
              topTab === 'discover' && styles.segmentTextActive,
            ]}
          >
            探索同好局
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segmentBtn, topTab === 'mine' && styles.segmentBtnActive]}
          onPress={() => setTopTab('mine')}
        >
          <Text
            style={[
              styles.segmentText,
              topTab === 'mine' && styles.segmentTextActive,
            ]}
          >
            已加入行程 ({meetups.filter((m) => m.joined).length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* 主題標籤過濾列 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {FILTER_TABS.map((tab) => {
          const active = selectedFilter === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setSelectedFilter(tab)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  active && styles.filterChipTextActive,
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Hinge / Bumble 垂直圖文故事卡片流 */}
      <ScrollView
        style={styles.feedScroll}
        contentContainerStyle={styles.feedContent}
        showsVerticalScrollIndicator={false}
      >
        {visibleList.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="people-outline" size={40} color="#94A3B8" />
            <Text style={styles.emptyTitle}>目前沒有符合條件的同好局</Text>
            <Text style={styles.emptySub}>點擊右上角「＋ 發起」成為第一位揪團主吧！</Text>
          </View>
        ) : (
          visibleList.map((item) => (
            <View key={item.id} style={styles.profileCard}>
              {/* 1. 發起人身份列 */}
              <View style={styles.hostRow}>
                <View style={[styles.hostAvatar, { backgroundColor: item.avatarBg }]}>
                  <Text style={[styles.hostAvatarText, { color: item.avatarColor }]}>
                    {item.avatarInitial}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.hostNameRow}>
                    <Text style={styles.hostName}>{item.hostName}</Text>
                    <Ionicons name="checkmark-circle" size={15} color="#2563EB" />
                  </View>
                  <Text style={styles.hostBadge}>{item.hostBadge}</Text>
                </View>
                <View style={styles.spotsBadge}>
                  <Text style={styles.spotsBadgeText}>
                    {item.spotsLeft > 0 ? `缺 ${item.spotsLeft} 人` : '已滿團'}
                  </Text>
                </View>
              </View>

              {/* 2. 大圖故事封面 + 活動時間地點疊加標籤 */}
              <View style={styles.coverWrap}>
                <Image source={{ uri: item.coverImage }} style={styles.coverImage} />
                <View style={styles.coverOverlay}>
                  <View style={styles.timePill}>
                    <Ionicons name="time-outline" size={13} color="#0F172A" />
                    <Text style={styles.timePillText}>{item.dateLabel}</Text>
                  </View>
                </View>
              </View>

              {/* 3. 活動主標題與集合地點 */}
              <Text style={styles.meetupTitle}>{item.title}</Text>
              <TouchableOpacity
                style={styles.locationLinkRow}
                onPress={() =>
                  navigation.navigate('MainExplore', {
                    focus: { lat: item.lat, lng: item.lng, ts: Date.now() },
                  })
                }
              >
                <Ionicons name="location-outline" size={15} color="#2563EB" />
                <Text style={styles.locationLinkText}>{item.location}</Text>
                <Text style={styles.viewMapTag}>看地圖 ↗</Text>
              </TouchableOpacity>

              {/* 4. Hinge 招牌破冰問答框 (Prompt Card) */}
              <View style={styles.promptBox}>
                <Text style={styles.promptQuestion}>{item.promptQuestion}</Text>
                <Text style={styles.promptAnswer}>「{item.promptAnswer}」</Text>
              </View>

              {/* 5. 興趣標籤列 */}
              <View style={styles.interestRow}>
                {(item.interests || []).map((tag, idx) => (
                  <View key={idx} style={styles.interestPill}>
                    <Text style={styles.interestText}>#{tag}</Text>
                  </View>
                ))}
              </View>

              {/* 6. Bumble 亮黃行動按鈕：破冰並加入同行 */}
              {item.joined ? (
                <View style={styles.joinedBar}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.joinedStatus}>✓ 已送出同行申請</Text>
                    {!!item.myNote && (
                      <Text style={styles.joinedNote} numberOfLines={1}>
                        留言：{item.myNote}
                      </Text>
                    )}
                  </View>
                  <TouchableOpacity
                    style={styles.cancelJoinBtn}
                    onPress={() => cancelJoin(item.id)}
                  >
                    <Text style={styles.cancelJoinText}>取消</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.bumbleActionBtn}
                  activeOpacity={0.85}
                  disabled={item.spotsLeft === 0}
                  onPress={() => {
                    setReplyTarget(item);
                    setIcebreakerMsg('');
                  }}
                >
                  <Ionicons name="chatbubble-ellipses" size={17} color="#0F172A" />
                  <Text style={styles.bumbleActionText}>
                    回覆破冰話題並「+1」同行
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </ScrollView>

      {/* Hinge 風格破冰回覆確認彈窗 */}
      <Modal
        visible={!!replyTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setReplyTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          {replyTarget && (
            <View style={styles.modalCard}>
              <Text style={styles.modalSub}>回覆 {replyTarget.hostName} 的揪團話題</Text>
              <Text style={styles.modalPrompt}>「{replyTarget.promptAnswer}」</Text>

              <TextInput
                style={styles.modalInput}
                placeholder="打個招呼，例如：我也超愛手沖咖啡，想一起去！"
                placeholderTextColor="#94A3B8"
                value={icebreakerMsg}
                onChangeText={setIcebreakerMsg}
                multiline
              />

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setReplyTarget(null)}
                >
                  <Text style={styles.modalCancelText}>再看看</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalConfirmBtn}
                  onPress={confirmJoinWithIcebreaker}
                >
                  <Text style={styles.modalConfirmText}>送出並 +1 加入</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>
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
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  createPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FACC15',
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 19,
  },
  createPillText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },

  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 16,
    padding: 4,
    marginHorizontal: 18,
    marginBottom: 10,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  segmentTextActive: {
    color: '#0F172A',
    fontWeight: '800',
  },

  filterScroll: {
    flexGrow: 0,
    marginBottom: 8,
  },
  filterRow: {
    paddingHorizontal: 18,
    gap: 8,
  },
  filterChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  filterChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  filterChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  feedScroll: {
    flex: 1,
  },
  feedContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 40,
    gap: 16,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },

  // Hinge / Bumble 個人揪團故事卡
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  hostAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hostAvatarText: {
    fontSize: 17,
    fontWeight: '800',
  },
  hostNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  hostName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  hostBadge: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  spotsBadge: {
    backgroundColor: '#FEF9C3',
    borderWidth: 1,
    borderColor: '#FDE047',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  spotsBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#854D0E',
  },

  coverWrap: {
    position: 'relative',
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 14,
  },
  coverImage: {
    width: '100%',
    height: 175,
    backgroundColor: '#E2E8F0',
  },
  coverOverlay: {
    position: 'absolute',
    bottom: 10,
    left: 10,
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  timePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },

  meetupTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 25,
    marginBottom: 6,
  },
  locationLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 14,
  },
  locationLinkText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
  },
  viewMapTag: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '700',
    marginLeft: 4,
  },

  // Hinge 破冰問答框
  promptBox: {
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  promptQuestion: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#78716C',
    marginBottom: 4,
  },
  promptAnswer: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#1C1917',
    lineHeight: 21,
  },

  interestRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  interestPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  interestText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },

  bumbleActionBtn: {
    backgroundColor: '#FACC15',
    height: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bumbleActionText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
  },

  joinedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  joinedStatus: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  joinedNote: {
    fontSize: 12,
    color: '#3B82F6',
    marginTop: 2,
  },
  cancelJoinBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  cancelJoinText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
  },
  modalSub: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 6,
  },
  modalPrompt: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 14,
    marginBottom: 14,
  },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    padding: 12,
    minHeight: 80,
    fontSize: 14,
    color: '#0F172A',
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  modalConfirmBtn: {
    flex: 1.4,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
});