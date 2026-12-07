/**
 * src/screens/HomeScreen.js
 * 純白探索儀表板主畫面（含一鍵切換 DEMO MODE：台北車站 / 手機真實 GPS）
 */

import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Platform,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import {
  useAppStore,
  LANGUAGE_PACKS,
  I18N_DICT,
  speakSiriStyle,
} from '../store/appStore';
import useUserLocation from '../hooks/useUserLocation';
import { fetchCurrentWeather } from '../services/LiveWeather';
import MeetupService from '../services/MeetupService';

const VOLUMES = [
  { value: 0.0, label: '靜音' },
  { value: 0.4, label: '柔和' },
  { value: 0.75, label: '適中' },
  { value: 1.0, label: '清晰' },
];

const WEATHER_VISUAL_META = {
  pleasant: {
    iconName: 'partly-sunny-outline',
    accentColor: '#2563EB',
    badgeBg: '#EFF6FF',
  },
  hot: {
    iconName: 'sunny-outline',
    accentColor: '#EA580C',
    badgeBg: '#FFF7ED',
  },
  drizzle: {
    iconName: 'rainy-outline',
    accentColor: '#0284C7',
    badgeBg: '#F0F9FF',
  },
  heavyRain: {
    iconName: 'thunderstorm-outline',
    accentColor: '#4F46E5',
    badgeBg: '#EEF2FF',
  },
};

function resolveWeatherTemplateKey(temp, code) {
  if ([63, 65, 81, 82, 95, 96, 99].includes(code)) return 'heavyRain';
  if (code >= 51) return 'drizzle';
  if (temp >= 30) return 'hot';
  return 'pleasant';
}

export default function HomeScreen({ navigation, route }) {

  const { coords, city, district, label: placeLabel, status: locStatus, isDemo } = useUserLocation();

  const [weatherState, setWeatherState] = useState({
    temp: null,
    templateKey: 'pleasant',
  });
  const [meetupCount, setMeetupCount] = useState(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeSubPanel, setActiveSubPanel] = useState('menu');

  const [pendingLangPack, setPendingLangPack] = useState(null);
  const [installingCode, setInstallingCode] = useState(null);
  const [installProgress, setInstallProgress] = useState(0);
  const [completedLangName, setCompletedLangName] = useState(null);

  const {
  userProfile,
  logoutUser,
  demoMode,
  toggleDemoMode,
  language,
  installedLanguages,
  installLanguagePack,
  t,
  voiceVolume,
  setVoiceVolume,
  voiceEnabled,
  setVoiceEnabled,
  visitHistory,
  clearHistory,
  tripDays,
  } = useAppStore();

  const username = userProfile?.name || route?.params?.username || '訪客旅人';
  const avatarChar = username.slice(0, 1).toUpperCase();

  useEffect(() => {
    fetch('https://tpdgt.onrender.com/').catch(() => {});
  }, []);

  const totalTripStops = useMemo(
    () => (tripDays || []).reduce((sum, d) => sum + (d.stops?.length || 0), 0),
    [tripDays]
  );

  const todayLabel = useMemo(() => {
    const d = new Date();
    if (language === 'en-US') {
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short' });
    }
    if (language === 'ja-JP') {
      const weeks = ['日', '月', '火', '水', '木', '金', '土'];
      return `${d.getMonth() + 1}月${d.getDate()}日(${weeks[d.getDay()]})`;
    }
    if (language === 'ko-KR') {
      const weeks = ['일', '월', '화', '수', '목', '금', '토'];
      return `${d.getMonth() + 1}월 ${d.getDate()}일 (${weeks[d.getDay()]})`;
    }
    const weeks = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
    return `${d.getMonth() + 1}月${d.getDate()}日 ${weeks[d.getDay()]}`;
  }, [language]);

  const weatherGridKey = coords
    ? `${coords.latitude.toFixed(2)},${coords.longitude.toFixed(2)}`
    : null;

  useEffect(() => {
    if (!coords || !weatherGridKey) return;
    let cancelled = false;
    fetchCurrentWeather(coords)
      .then(({ temp, code }) => {
        if (cancelled) return;
        setWeatherState({
          temp,
          templateKey: resolveWeatherTemplateKey(temp, code),
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [weatherGridKey]);

  useEffect(() => {
    let active = true;
    const loadMeetupCount = async () => {
      try {
        if (MeetupService?.list) {
          const list = await MeetupService.list();
          if (active && Array.isArray(list)) setMeetupCount(list.length);
        }
      } catch (_) {}
    };
    loadMeetupCount();
    const unsub = navigation.addListener('focus', loadMeetupCount);
    return () => {
      active = false;
      unsub();
    };
  }, [navigation]);

  const visualMeta = WEATHER_VISUAL_META[weatherState.templateKey];
  const localizedWeather = t.weather[weatherState.templateKey];

  const DEMO_STATION_BY_LANG = {
  'zh-TW': 'DEMO · 台北市中正區（台北車站）',
  'en-US': 'DEMO · Taipei Main Station',
  'ja-JP': 'DEMO · 台北駅（中正区）',
  'ko-KR': 'DEMO · 타이베이역 (중정구)',
};
const WEATHER_CARD_TITLE_BY_LANG = {
  'zh-TW': '即時天氣',
  'en-US': 'Weather',
  'ja-JP': '現在の天気',
  'ko-KR': '실시간 날씨',
};

const cityBadgeText = useMemo(() => {
  if (isDemo) {
    return DEMO_STATION_BY_LANG[language] || DEMO_STATION_BY_LANG['zh-TW'];
  }
  const lead = String(t.cityBadge).split(' · ')[0];
  const fullPlace = [city, district].filter(Boolean).join(' ') || placeLabel;
  if (fullPlace) return `${lead} · ${fullPlace}`;
  if (locStatus === 'denied') return `${lead} · 請開啟定位權限`;
  return `${lead} · GPS...`;
}, [isDemo, language, t.cityBadge, city, district, placeLabel, locStatus]);

  // 一鍵切換 DEMO MODE（台北車站 <-> 手機真實 GPS）
  const handleToggleDemoMode = () => {
    const nextIsDemo = toggleDemoMode();
    if (nextIsDemo) {
      Alert.alert(
        '切換成DEMO MODE',
        '預設位置已切換為「台北車站」（25.0478, 121.5170）',
        [{ text: '確定' }]
      );
      if (voiceEnabled && voiceVolume > 0) {
        speakSiriStyle('已切換成 DEMO MODE，目前預設位置為台北車站。', {
          language: 'zh-TW',
          volume: voiceVolume,
        });
      }
    } else {
      Alert.alert(
        '已切回手機即時定位',
        '位置已恢復跟隨手機真實 GPS 定位',
        [{ text: '確定' }]
      );
      if (voiceEnabled && voiceVolume > 0) {
        speakSiriStyle('已恢復跟隨手機即時定位。', {
          language: 'zh-TW',
          volume: voiceVolume,
        });
      }
    }
  };

  const openProfileMenu = () => {
    setActiveSubPanel('menu');
    setPendingLangPack(null);
    setCompletedLangName(null);
    setDrawerOpen(true);
  };

  const handleLogout = async () => {
  setDrawerOpen(false);
  Speech.stop();
  await logoutUser();
  navigation.reset({
    index: 0,
    routes: [{ name: 'Login' }],
    });
  };

  const handleRequestLanguageChange = (langItem) => {
    if (installingCode) return;
    if (langItem.code === language) return;
    const isInstalled = (installedLanguages || ['zh-TW']).includes(langItem.code);
    setPendingLangPack({ ...langItem, isInstalled });
  };

  const handleConfirmLanguageSwitch = () => {
    if (!pendingLangPack) return;
    const target = pendingLangPack;
    setPendingLangPack(null);

    const finishSwitch = () => {
      installLanguagePack(target.code);
      setInstallingCode(null);
      setInstallProgress(0);
      setCompletedLangName(target.label);

      const targetDict = I18N_DICT[target.code] || I18N_DICT['zh-TW'];
      if (voiceEnabled && voiceVolume > 0) {
        speakSiriStyle(targetDict.voiceReadyTest, {
          language: target.code,
          volume: voiceVolume,
        });
      }
    };

    if (target.isInstalled) {
      finishSwitch();
      return;
    }

    setInstallingCode(target.code);
    setInstallProgress(35);
    setTimeout(() => setInstallProgress(78), 320);
    setTimeout(() => {
      setInstallProgress(100);
      finishSwitch();
    }, 750);
  };

  const handleTestVoice = (vol) => {
    setVoiceVolume(vol);
    setVoiceEnabled(vol > 0);
    if (vol > 0) {
      speakSiriStyle(t.voiceReadyTest, { language, volume: vol });
    } else {
      Speech.stop();
    }
  };

  const handleQuickVoiceGuide = () => {
    const nextState = !voiceEnabled;
    setVoiceEnabled(nextState);
    if (nextState) {
      const placeSpeak = [city, district].filter(Boolean).join('') || placeLabel || '';
      const tempSpeak = weatherState.temp !== null ? `，${weatherState.temp}${t.tempUnit}` : '';
      const sentence = `${placeSpeak || t.weatherSpeechPrefix}${localizedWeather.title}${tempSpeak}。${localizedWeather.tip}`;
      speakSiriStyle(sentence, {
        language,
        volume: voiceVolume || 0.85,
      });
    } else {
      Speech.stop();
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 頂部問候列 */}
        <View style={styles.topHeader}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <TouchableOpacity onPress={() => navigation.navigate('Weather', { coords, placeLabel })}>
              <Text style={styles.dateWeatherText}>{todayLabel}</Text>
            </TouchableOpacity>
            <Text style={styles.greetingTitle} numberOfLines={1}>
              {t.greeting}，{username}
            </Text>
          </View>

          <View style={styles.topRightIcons}>
            {/* 首頁右上角快速 DEMO 切換按鍵 */}
            <TouchableOpacity
              style={[
                styles.demoPillBtn,
                demoMode && styles.demoPillBtnActive,
              ]}
              onPress={handleToggleDemoMode}
              activeOpacity={0.8}
            >
              <Ionicons
                name={demoMode ? 'navigate-circle' : 'locate-outline'}
                size={15}
                color={demoMode ? '#FFFFFF' : '#0F172A'}
              />
              <Text
                style={[
                  styles.demoPillText,
                  demoMode && styles.demoPillTextActive,
                ]}
              >
                {demoMode ? 'DEMO' : 'GPS'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.iconCircleBtn}
              onPress={() => navigation.navigate('Events')}
            >
              <Ionicons name="notifications-outline" size={20} color="#0F172A" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.avatarCircle}
              onPress={openProfileMenu}
              accessibilityLabel="開啟個人設定選單"
            >
              <Text style={styles.avatarText}>{avatarChar}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 主 Hero 白色大框 */}
        <View style={styles.heroCard}>
          <View style={styles.weatherHeaderRow}>
            <View style={{ flex: 1 }}>
              <View
                style={[
                  styles.locationBadge,
                  isDemo && { backgroundColor: '#FEF3C7' },
                ]}
              >
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: isDemo ? '#D97706' : coords ? '#10B981' : visualMeta.accentColor },
                  ]}
                />
                <Text
                  style={[
                    styles.locationBadgeText,
                    isDemo && { color: '#92400E', fontWeight: '700' },
                  ]}
                >
                  {cityBadgeText}
                </Text>
              </View>
              <Text style={styles.weatherStatusTitle}>{localizedWeather.title}</Text>
            </View>

           
          </View>

          <View style={styles.tipContainer}>
            <Text style={styles.tipText}>{localizedWeather.tip}</Text>

            <View style={styles.activityChipsRow}>
              <Text style={styles.activityPrefix}>{t.suitablePrefix}</Text>
              {localizedWeather.acts.map((act, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.activityChip}
                  onPress={() => navigation.navigate('MainExplore')}
                >
                  <Text style={styles.activityChipText}>{act}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <TouchableOpacity
            style={styles.launchMapBtn}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('MainExplore')}
          >
            <Ionicons name="play" size={14} color="#FFFFFF" />
            <Text style={styles.launchMapText}>{t.launchMap}</Text>
          </TouchableOpacity>
        </View>

        {/* 四宮格功能卡片 */}
        <View style={styles.gridRow}>
          <TouchableOpacity
            style={styles.gridCard}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('BusKeypad')}
          >
            <View style={styles.cardHeaderRow}>
              <Ionicons name="bus-outline" size={20} color="#0F172A" />
              <Text style={styles.cardHeaderLabel}>{t.busTitle}</Text>
            </View>
            <Text style={styles.cardBigStat}>Bus</Text>
            <Text style={styles.cardFooterSub} numberOfLines={1}>
              {t.busSub}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.gridCard,
              { borderColor: '#BFDBFE', backgroundColor: '#F8FAFF' },
            ]}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Weather', { coords, placeLabel })}
          >
            <View style={styles.cardHeaderRow}>
              <Ionicons
                name={visualMeta.iconName}
                size={20}
                color={visualMeta.accentColor}
              />
              <Text style={styles.cardHeaderLabel}>
                {WEATHER_CARD_TITLE_BY_LANG[language] || '即時天氣'}
              </Text>
            </View>
            <Text style={[styles.cardBigStat, { color: visualMeta.accentColor }]}>
              {weatherState.temp !== null ? `${weatherState.temp}°C` : '--°C'}
            </Text>
            <Text style={styles.cardFooterSub} numberOfLines={1}>
              {localizedWeather.title}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.gridRow}>
          <TouchableOpacity
            style={styles.gridCard}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Meetups')}
          >
            <View style={styles.cardHeaderRow}>
              <Ionicons name="people-outline" size={20} color="#0F172A" />
              <Text style={styles.cardHeaderLabel}>{t.meetupTitle}</Text>
            </View>
            <Text style={styles.cardBigStat}>
              {String(meetupCount).padStart(2, '0')}
            </Text>
            <Text style={styles.cardFooterSub} numberOfLines={1}>
              {t.meetupSub}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.gridCard}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Trips')}
          >
            <View style={styles.cardHeaderRow}>
              <Ionicons name="calendar-outline" size={20} color="#0F172A" />
              <Text style={styles.cardHeaderLabel}>{t.tripsTitle}</Text>
            </View>
            <Text style={styles.cardBigStat}>
              {String(totalTripStops).padStart(2, '0')}
            </Text>
            <Text style={styles.cardFooterSub} numberOfLines={1}>
              {t.tripsSub}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* 側邊抽屜設定選單 */}
      <Modal
        visible={drawerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={styles.drawerBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setDrawerOpen(false)}
          />

          <SafeAreaView style={styles.twitterDrawer}>
            <View style={styles.drawerProfileHeader}>
              <View style={styles.drawerAvatar}>
                <Text style={styles.drawerAvatarText}>{avatarChar}</Text>
              </View>
              <Text style={styles.drawerUserName}>{username}</Text>
              <Text style={styles.drawerUserHandle}>
                {coords
                  ? `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}${isDemo ? ' (DEMO)' : ''}`
                  : t.explorerRole}
              </Text>
            </View>

            {activeSubPanel === 'menu' && (
              <View style={styles.drawerMenuList}>
                {/* 抽屜內的 DEMO MODE 切換開關 */}
                <TouchableOpacity
                  style={[
                    styles.twitterMenuItem,
                    demoMode && { backgroundColor: '#FEF3C7' },
                  ]}
                  onPress={handleToggleDemoMode}
                >
                  <Ionicons
                    name={demoMode ? 'navigate-circle' : 'navigate-circle-outline'}
                    size={24}
                    color={demoMode ? '#D97706' : '#0F172A'}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.twitterMenuText}>
                      {demoMode ? 'DEMO MODE（開啟中）' : '切換為 DEMO MODE'}
                    </Text>
                    <Text style={styles.twitterMenuSub}>
                      {demoMode ? '目前鎖定台北車站 · 點擊切回手機 GPS' : '點擊將預設位置設為台北車站'}
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.twitterMenuItem}
                  onPress={() => setActiveSubPanel('language')}
                >
                  <Ionicons name="globe-outline" size={24} color="#0F172A" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.twitterMenuText}>{t.menuLang}</Text>
                    <Text style={styles.twitterMenuSub}>
                      {LANGUAGE_PACKS.find((l) => l.code === language)?.label}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.twitterMenuItem}
                  onPress={() => setActiveSubPanel('history')}
                >
                  <Ionicons name="bookmark-outline" size={24} color="#0F172A" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.twitterMenuText}>{t.menuHistory}</Text>
                    <Text style={styles.twitterMenuSub}>
                      {visitHistory.length} 筆足跡
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
                </TouchableOpacity>
                <TouchableOpacity
                    style={[
                      styles.twitterMenuItem,
                      voiceEnabled && { backgroundColor: '#EFF6FF' },
                    ]}
                    onPress={handleQuickVoiceGuide}
                  >
                    <Ionicons
                      name={voiceEnabled ? 'volume-high' : 'volume-mute-outline'}
                      size={24}
                      color={voiceEnabled ? '#2563EB' : '#64748B'}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.twitterMenuText}>
                        {t.voiceTitle}（{voiceEnabled ? 'ON' : 'OFF'}）
                      </Text>
                      <Text style={styles.twitterMenuSub}>
                        {voiceEnabled ? t.voiceOnSub : t.voiceOffSub}
                      </Text>
                    </View>
                  </TouchableOpacity>
                <TouchableOpacity
                  style={styles.twitterMenuItem}
                  onPress={() => setActiveSubPanel('volume')}
                >
                  <Ionicons name="volume-high-outline" size={24} color="#0F172A" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.twitterMenuText}>{t.menuVolume}</Text>
                    <Text style={styles.twitterMenuSub}>
                      Siri 柔和語調 · {Math.round(voiceVolume * 100)}%
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
                </TouchableOpacity>
              </View>
            )}

            {activeSubPanel === 'language' && (
              <View style={styles.subPanelBox}>
                <TouchableOpacity
                  style={styles.subPanelBack}
                  onPress={() => setActiveSubPanel('menu')}
                >
                  <Ionicons name="arrow-back" size={20} color="#0F172A" />
                  <Text style={styles.subPanelTitle}>{t.menuLang}</Text>
                </TouchableOpacity>

                <Text style={styles.volumeHint}>
                  點選語言安裝包，確認後將同步切換全畫面文字與語音導覽語系
                </Text>

                {LANGUAGE_PACKS.map((lang) => {
                  const isInstalled = (installedLanguages || ['zh-TW']).includes(lang.code);
                  const isSelected = language === lang.code;
                  const isDownloading = installingCode === lang.code;

                  return (
                    <TouchableOpacity
                      key={lang.code}
                      activeOpacity={0.8}
                      style={[
                        styles.langPackCard,
                        isSelected && styles.optionRowSelected,
                      ]}
                      onPress={() => handleRequestLanguageChange(lang)}
                    >
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text
                          style={[
                            styles.optionText,
                            isSelected && { fontWeight: '800', color: '#0F172A' },
                          ]}
                        >
                          {lang.label}
                        </Text>
                        <Text style={styles.packSizeMeta}>
                          語音＋介面語言包 · {lang.size}
                        </Text>
                        {isDownloading && (
                          <View style={styles.progressTrack}>
                            <View
                              style={[
                                styles.progressFill,
                                { width: `${installProgress}%` },
                              ]}
                            />
                          </View>
                        )}
                      </View>

                      {isDownloading ? (
                        <View style={styles.downloadingBadge}>
                          <ActivityIndicator size="small" color="#2563EB" />
                          <Text style={styles.downloadingText}>{installProgress}%</Text>
                        </View>
                      ) : isSelected ? (
                        <View style={styles.activeLangBadge}>
                          <Ionicons name="checkmark-circle" size={16} color="#2563EB" />
                          <Text style={styles.activeLangText}>{t.inUseTag}</Text>
                        </View>
                      ) : isInstalled ? (
                        <View style={styles.installedBadge}>
                          <Text style={styles.installedBadgeText}>{t.installedTag}</Text>
                        </View>
                      ) : (
                        <View style={styles.downloadPackBtn}>
                          <Ionicons name="cloud-download-outline" size={14} color="#FFFFFF" />
                          <Text style={styles.downloadPackBtnText}>{t.installBtn}</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {activeSubPanel === 'history' && (
              <View style={styles.subPanelBox}>
                <View style={styles.subPanelHeaderRow}>
                  <TouchableOpacity
                    style={styles.subPanelBack}
                    onPress={() => setActiveSubPanel('menu')}
                  >
                    <Ionicons name="arrow-back" size={20} color="#0F172A" />
                    <Text style={styles.subPanelTitle}>{t.menuHistory}</Text>
                  </TouchableOpacity>
                  {visitHistory.length > 0 && (
                    <TouchableOpacity onPress={clearHistory}>
                      <Text style={styles.clearHistoryText}>清空</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <ScrollView style={{ maxHeight: 280 }}>
                  {visitHistory.length === 0 ? (
                    <Text style={styles.emptyHistoryText}>目前尚無探索歷史紀錄</Text>
                  ) : (
                    visitHistory.map((item) => (
                      <View key={item.id} style={styles.historyItem}>
                        <Ionicons name="location-outline" size={18} color="#3B82F6" />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.historyTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          <Text style={styles.historyMeta}>
                            {item.category} · {item.time}
                          </Text>
                        </View>
                      </View>
                    ))
                  )}
                </ScrollView>
              </View>
            )}

            {activeSubPanel === 'volume' && (
              <View style={styles.subPanelBox}>
                <TouchableOpacity
                  style={styles.subPanelBack}
                  onPress={() => setActiveSubPanel('menu')}
                >
                  <Ionicons name="arrow-back" size={20} color="#0F172A" />
                  <Text style={styles.subPanelTitle}>{t.menuVolume}</Text>
                </TouchableOpacity>

                <Text style={styles.volumeHint}>
                  已採用自然慢速與柔和音調，點擊即可試聽目前語系語音
                </Text>
                {VOLUMES.map((v) => {
                  const selected = Math.abs(voiceVolume - v.value) < 0.05;
                  return (
                    <TouchableOpacity
                      key={v.label}
                      style={[
                        styles.optionRow,
                        selected && styles.optionRowSelected,
                      ]}
                      onPress={() => handleTestVoice(v.value)}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selected && { fontWeight: '700', color: '#0F172A' },
                        ]}
                      >
                        {v.label}（{Math.round(v.value * 100)}%）
                      </Text>
                      {selected && (
                        <Ionicons name="volume-high" size={20} color="#2563EB" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <View style={styles.drawerFooter}>
              <TouchableOpacity
                style={styles.logoutRedBtn}
                activeOpacity={0.85}
                onPress={handleLogout}
              >
                <Ionicons name="log-out-outline" size={20} color="#FFFFFF" />
                <Text style={styles.logoutRedBtnText}>{t.logout}</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>

          {pendingLangPack && (
            <View style={styles.centerDialogOverlay}>
              <View style={styles.centerDialogCard}>
                <View style={styles.dialogIconCircleBlue}>
                  <Ionicons name="language" size={26} color="#2563EB" />
                </View>
                <Text style={styles.dialogTitle}>
                  {pendingLangPack.isInstalled
                    ? t.confirmSwitchTitle
                    : t.confirmInstallTitle}
                </Text>
                <Text style={styles.dialogBody}>
                  {pendingLangPack.isInstalled
                    ? t.confirmSwitchMsg(pendingLangPack.label)
                    : t.confirmInstallMsg(pendingLangPack.label, pendingLangPack.size)}
                </Text>

                <View style={styles.dialogBtnRow}>
                  <TouchableOpacity
                    style={styles.dialogCancelBtn}
                    onPress={() => setPendingLangPack(null)}
                  >
                    <Text style={styles.dialogCancelText}>{t.cancelBtn}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.dialogConfirmBtn}
                    onPress={handleConfirmLanguageSwitch}
                  >
                    <Text style={styles.dialogConfirmText}>
                      {pendingLangPack.isInstalled
                        ? t.confirmBtn
                        : t.confirmInstallBtn}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {completedLangName && (
            <View style={styles.centerDialogOverlay}>
              <View style={styles.centerDialogCard}>
                <View style={styles.dialogIconCircleGreen}>
                  <Ionicons name="checkmark-circle" size={30} color="#059669" />
                </View>
                <Text style={styles.dialogTitle}>{t.updateDoneTitle}</Text>
                <Text style={styles.dialogBody}>
                  {t.updateDoneMsg(completedLangName)}
                </Text>

                <TouchableOpacity
                  style={styles.dialogDoneFullBtn}
                  onPress={() => setCompletedLangName(null)}
                >
                  <Text style={styles.dialogConfirmText}>{t.okBtn}</Text>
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
  safeArea: { flex: 1, backgroundColor: '#F5F7FA' },
  container: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 16 : 8,
    paddingBottom: 36,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  dateWeatherText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    marginBottom: 4,
  },
  greetingTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  topRightIcons: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  demoPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  demoPillBtnActive: {
    backgroundColor: '#D97706',
    borderColor: '#D97706',
  },
  demoPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  demoPillTextActive: {
    color: '#FFFFFF',
  },
  iconCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  weatherHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  locationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
    marginBottom: 8,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  locationBadgeText: { fontSize: 11.5, color: '#475569', fontWeight: '600' },
  weatherStatusTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  tempBadgeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
  },
  tempBadgeText: { fontSize: 18, fontWeight: '800' },
  tipContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 14,
  },
  tipText: { fontSize: 13.5, color: '#334155', lineHeight: 20, marginBottom: 10 },
  activityChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  activityPrefix: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  activityChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  activityChipText: { fontSize: 11.5, fontWeight: '600', color: '#0F172A' },
  launchMapBtn: {
    backgroundColor: '#0F172A',
    height: 50,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  launchMapText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  gridRow: { flexDirection: 'row', gap: 14, marginBottom: 14 },
  gridCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  cardHeaderLabel: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  cardBigStat: {
    fontSize: 32,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  cardFooterSub: { fontSize: 12, color: '#64748B' },
  drawerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  twitterDrawer: {
    width: '84%',
    maxWidth: 350,
    height: '100%',
    backgroundColor: '#FFFFFF',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 24 : 12,
    paddingBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: -4, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 16,
  },
  drawerProfileHeader: {
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  drawerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  drawerAvatarText: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  drawerUserName: { fontSize: 19, fontWeight: '800', color: '#0F172A' },
  drawerUserHandle: { fontSize: 13, color: '#64748B', marginTop: 2 },
  drawerMenuList: { flex: 1, paddingTop: 12, gap: 6 },
  twitterMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 28,
  },
  twitterMenuText: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  twitterMenuSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  subPanelBox: { flex: 1, paddingTop: 14 },
  subPanelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  subPanelBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  subPanelTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  clearHistoryText: { fontSize: 13, color: '#EF4444', fontWeight: '600' },
  langPackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
  },
  packSizeMeta: { fontSize: 11, color: '#64748B', marginTop: 2 },
  progressTrack: {
    height: 4,
    backgroundColor: '#DBEAFE',
    borderRadius: 2,
    marginTop: 6,
    overflow: 'hidden',
  },
  progressFill: { height: 4, backgroundColor: '#2563EB' },
  downloadPackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  downloadPackBtnText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  installedBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  installedBadgeText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  activeLangBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  activeLangText: { fontSize: 11.5, fontWeight: '800', color: '#2563EB' },
  downloadingBadge: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  downloadingText: { fontSize: 11.5, color: '#2563EB', fontWeight: '800' },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    marginBottom: 8,
  },
  optionRowSelected: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  optionText: { fontSize: 14.5, color: '#334155' },
  volumeHint: { fontSize: 12, color: '#64748B', lineHeight: 17, marginBottom: 12 },
  emptyHistoryText: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 30,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  historyTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  historyMeta: { fontSize: 12, color: '#64748B', marginTop: 2 },
  drawerFooter: { paddingTop: 14, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  logoutRedBtn: {
    backgroundColor: '#EF4444',
    height: 50,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutRedBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },

  centerDialogOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    zIndex: 99,
  },
  centerDialogCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 24,
  },
  dialogIconCircleBlue: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  dialogIconCircleGreen: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  dialogTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
    textAlign: 'center',
  },
  dialogBody: {
    fontSize: 13.5,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
  },
  dialogBtnRow: { flexDirection: 'row', gap: 10, width: '100%' },
  dialogCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogCancelText: { fontSize: 14, fontWeight: '700', color: '#475569' },
  dialogConfirmBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogDoneFullBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogConfirmText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
});