import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import * as Speech from 'expo-speech';

export default function SettingsModal({ visible, onClose, navigation }) {
  const [hasEnVoice, setHasEnVoice] = useState(null);

  useEffect(() => {
    if (visible) {
      checkEnglishVoice();
    }
  }, [visible]);

  const checkEnglishVoice = async () => {
    try {
      const voices = await Speech.getAvailableVoicesAsync();
      const found = voices.some((v) =>
        (v.language || '').toLowerCase().startsWith('en')
      );
      setHasEnVoice(found);
    } catch {
      setHasEnVoice(false);
    }
  };

  const handleTestVoice = () => {
    Speech.stop();
    Speech.speak('Welcome to Taipei Now. English voice pack is ready.', {
      language: 'en-US',
      rate: 0.95,
    });
  };

  const handleDownloadVoicePack = () => {
    const tip =
      Platform.OS === 'android'
        ? '請在系統設定中前往「文字轉語音輸出 → 語言 / 安裝語音資料」下載英文（美國）語音包。'
        : '請在 iPhone 設定中前往「輔助使用 → 語音內容 → 聲音 → 英文」下載英文語音包。';

    Alert.alert('下載英文語音包', tip, [
      { text: '取消', style: 'cancel' },
      { text: '前往系統設定', onPress: () => Linking.openSettings() },
    ]);
  };

  const handleLogout = () => {
    Alert.alert('確認登出', '確定要登出目前帳號並返回登入畫面嗎？', [
      { text: '取消', style: 'cancel' },
      {
        text: '登出',
        style: 'destructive',
        onPress: () => {
          Speech.stop();
          onClose();
          navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
          });
        },
      },
    ]);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>設定</Text>

          {/* 語言包區塊 */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>語音導覽語言包</Text>
            <Text style={styles.statusText}>
              英文語音包狀態：
              {hasEnVoice === null
                ? '檢查中...'
                : hasEnVoice
                ? '已安裝（可使用）'
                : '未偵測到英文語音'}
            </Text>
            <View style={styles.row}>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleDownloadVoicePack}>
                <Text style={styles.primaryBtnText}>下載 / 管理語音包</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtn} onPress={handleTestVoice}>
                <Text style={styles.secondaryBtnText}>試聽英文</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 帳號登出區塊 */}
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutBtnText}>登出帳號</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>關閉</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
  },
  title: { fontSize: 18, fontWeight: '700', color: '#1f2937', marginBottom: 16 },
  section: {
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#111827', marginBottom: 6 },
  statusText: { fontSize: 13, color: '#4b5563', marginBottom: 12 },
  row: { flexDirection: 'row', gap: 8 },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#2563eb',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  secondaryBtn: {
    backgroundColor: '#e5e7eb',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#1f2937', fontSize: 13, fontWeight: '600' },
  logoutBtn: {
    backgroundColor: '#fee2e2',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  logoutBtnText: { color: '#dc2626', fontSize: 15, fontWeight: '700' },
  closeBtn: { paddingVertical: 10, alignItems: 'center' },
  closeBtnText: { color: '#6b7280', fontSize: 14 },
});