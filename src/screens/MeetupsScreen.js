import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import MeetupService from '../services/MeetupService';
import useUserLocation from '../hooks/useUserLocation';
import { useAppStore, DEMO_TAIPEI_STATION } from '../store/appStore';

const BACKEND_BASE_URL = 'https://tpdgt.onrender.com';

const MEETUP_UI_I18N = {
  'zh-TW': {
    title: '社群揪團 Meetup',
    basePrefix: '目前基準：',
    demoPlace: 'DEMO · 台北車站',
    create: '發起揪團',
    tabApproved: '已上架活動（同步地圖）',
    tabPending: '待後台審核',
    emptyPending: '目前沒有待審核的揪團',
    emptyApproved: '目前尚無已上架的揪團活動',
    emptySub: '點擊右上角「發起揪團」並搜尋集合地點即可建立活動',
    badgePending: '⏳ 已送出 · 等待後台管理員審核',
    badgeApproved: '已核准 · 地圖公開中',
    distLabel: (d) => `距您 ${d}`,
    memberMeta: (cur, max, host) => `${cur} / ${max} 人 · 主揪 ${host}`,
    defaultDesc: '歡迎一起輕鬆交流認識新朋友！',
    hostBtn: '我是主揪',
    joinedBtn: '已報名參加',
    joinedTag: '✓ 已報名',
    leaveBtn: '取消報名',
    joinBtn: '報名參加',
    navBtn: '地圖導航前往',
    cancelPending: '撤回審核申請',
    modalTitle: '發起線下揪團 Meetup',
    submit: '送出審核（核准後顯示於地圖）',
    labelTitle: '活動主題 *',
    phTitle: '例如：台北101美食聚會 / 華山咖啡語言交換',
    labelLoc: '集合地點 *（輸入關鍵字選擇正確地址）',
    phLoc: '搜尋地標或地址，例如：台北101、華山文創...',
    lockedCoord: '✅ 已鎖定座標',
    labelDate: '活動日期 *',
    labelTime: '開始時間（24小時制）',
    phTime: '例如 19:30',
    labelMax: '人數上限',
    labelDesc: '活動簡介',
    phDesc: '簡單說明聚會內容、語言或注意事項...',
    today: '今天',
    tomorrow: '明天',
    weeks: ['日', '一', '二', '三', '四', '五', '六'],
  },
  'en-US': {
    title: 'Community Meetups',
    basePrefix: 'Anchor: ',
    demoPlace: 'DEMO · Taipei Main Station',
    create: 'Host',
    tabApproved: 'Published (On Map)',
    tabPending: 'Pending Review',
    emptyPending: 'No pending meetups',
    emptyApproved: 'No published meetups yet',
    emptySub: 'Tap "Host" above and search a meeting point to create one',
    badgePending: '⏳ Pending Admin Review',
    badgeApproved: 'Approved · Live on Map',
    distLabel: (d) => `${d} away`,
    memberMeta: (cur, max, host) => `${cur} / ${max} · Host: ${host}`,
    defaultDesc: 'Join us for a relaxed hangout and meet new friends!',
    hostBtn: 'Hosting',
    joinedBtn: 'Joined',
    joinedTag: '✓ Joined',
    leaveBtn: 'Leave',
    joinBtn: 'Join Meetup',
    navBtn: 'Navigate',
    cancelPending: 'Cancel Request',
    modalTitle: 'Host a Meetup',
    submit: 'Submit for Review',
    labelTitle: 'Event Title *',
    phTitle: 'e.g., Taipei 101 Food Walk / Coffee Exchange',
    labelLoc: 'Meeting Point * (Search & select)',
    phLoc: 'Search landmark or address, e.g., Taipei 101...',
    lockedCoord: '✅ Location Locked',
    labelDate: 'Date *',
    labelTime: 'Start Time (24h)',
    phTime: 'e.g., 19:30',
    labelMax: 'Max People',
    labelDesc: 'Description',
    phDesc: 'Briefly describe the meetup, language, or notes...',
    today: 'Today',
    tomorrow: 'Tomorrow',
    weeks: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  },
  'ja-JP': {
    title: '街歩きミートアップ',
    basePrefix: '現在基準：',
    demoPlace: 'DEMO · 台北駅',
    create: '募集する',
    tabApproved: '公開中（マップ連携）',
    tabPending: '審査待ち',
    emptyPending: '審査待ちの募集はありません',
    emptyApproved: '公開中のイベントはまだありません',
    emptySub: '右上の「募集する」から集合場所を検索して作成できます',
    badgePending: '⏳ 管理者審査待ち',
    badgeApproved: '承認済 · マップ公開中',
    distLabel: (d) => `現在地から ${d}`,
    memberMeta: (cur, max, host) => `${cur} / ${max} 名 · 主催 ${host}`,
    defaultDesc: '気軽に交流して新しい友達を作りましょう！',
    hostBtn: '主催者',
    joinedBtn: '参加済み',
    joinedTag: '✓ 参加済み',
    leaveBtn: '参加キャンセル',
    joinBtn: '参加する',
    navBtn: 'マップで案内',
    cancelPending: '申請を取り消す',
    modalTitle: '新しいミートアップを募集',
    submit: '審査に送信する',
    labelTitle: 'イベント名 *',
    phTitle: '例：台北101グルメ会 / 華山カフェ交流',
    labelLoc: '集合場所 *（キーワードで検索して選択）',
    phLoc: 'ランドマークや住所を検索（例：台北101）',
    lockedCoord: '✅ 座標を確定しました',
    labelDate: '開催日 *',
    labelTime: '開始時間（24時間制）',
    phTime: '例：19:30',
    labelMax: '定員',
    labelDesc: 'イベント概要',
    phDesc: '内容や使用言語、注意事項などを簡単に記入...',
    today: '今日',
    tomorrow: '明日',
    weeks: ['日', '月', '火', '水', '木', '金', '土'],
  },
  'ko-KR': {
    title: '커뮤니티 동행 모임',
    basePrefix: '기준 위치: ',
    demoPlace: 'DEMO · 타이베이역',
    create: '모임 만들기',
    tabApproved: '공개된 모임 (지도 연동)',
    tabPending: '승인 대기',
    emptyPending: '승인 대기 중인 모임이 없습니다',
    emptyApproved: '공개된 모임이 아직 없습니다',
    emptySub: '우측 상단 "모임 만들기"에서 장소를 검색해 개설해 보세요',
    badgePending: '⏳ 관리자 승인 대기 중',
    badgeApproved: '승인됨 · 지도 공개 중',
    distLabel: (d) => `${d} 거리`,
    memberMeta: (cur, max, host) => `${cur} / ${max}명 · 호스트 ${host}`,
    defaultDesc: '편하게 교류하고 새로운 친구를 만나보세요!',
    hostBtn: '호스트',
    joinedBtn: '참여 완료',
    joinedTag: '✓ 참여 완료',
    leaveBtn: '참여 취소',
    joinBtn: '참여하기',
    navBtn: '길안내',
    cancelPending: '신청 취소',
    modalTitle: '새 모임 만들기',
    submit: '승인 요청 제출',
    labelTitle: '모임 제목 *',
    phTitle: '예: 타이베이 101 맛집 투어 / 카페 언어 교환',
    labelLoc: '집합 장소 * (검색 후 선택)',
    phLoc: '랜드마크나 주소 검색 (예: 타이베이 101)',
    lockedCoord: '✅ 위치 확정됨',
    labelDate: '모임 날짜 *',
    labelTime: '시작 시간 (24시간제)',
    phTime: '예: 19:30',
    labelMax: '최대 인원',
    labelDesc: '모임 소개',
    phDesc: '모임 내용, 사용 언어, 안내 사항 등을 적어주세요...',
    today: '오늘',
    tomorrow: '내일',
    weeks: ['일', '월', '화', '수', '목', '금', '토'],
  },
};

const PRESET_I18N_NAMES = {
  'preset-101': { 'zh-TW': '台北101', 'en-US': 'Taipei 101', 'ja-JP': '台北101', 'ko-KR': '타이베이 101' },
  'preset-tps': { 'zh-TW': '台北車站', 'en-US': 'Taipei Main Station', 'ja-JP': '台北駅', 'ko-KR': '타이베이역' },
  'preset-huashan': { 'zh-TW': '華山1914文化創意產業園區', 'en-US': 'Huashan 1914 Creative Park', 'ja-JP': '華山1914文化創意園区', 'ko-KR': '화산 1914 창의문화원구' },
  'preset-songshan': { 'zh-TW': '松山文創園區', 'en-US': 'Songshan Cultural Park', 'ja-JP': '松山文創園区', 'ko-KR': '송산 문창원구' },
  'preset-ximen': { 'zh-TW': '西門町 / 捷運西門站', 'en-US': 'Ximending / MRT Ximen', 'ja-JP': '西門町 / 地下鉄西門駅', 'ko-KR': '시먼딩 / 시먼역' },
  'preset-gongguan': { 'zh-TW': '公館商圈 / 捷運公館站', 'en-US': 'Gongguan / MRT Gongguan', 'ja-JP': '公館商圏 / 地下鉄公館駅', 'ko-KR': '공관 상권 / 공관역' },
  'preset-zhongshan': { 'zh-TW': '捷運中山站 / 心中山線形公園', 'en-US': 'MRT Zhongshan / Linear Park', 'ja-JP': '地下鉄中山駅 / 心中山線形公園', 'ko-KR': '중산역 / 신중산 선형공원' },
  'preset-xinyi': { 'zh-TW': '信義威秀影城', 'en-US': 'Vieshow Cinemas Xinyi', 'ja-JP': '信義威秀影城', 'ko-KR': '신이 비쇼 시네마' },
  'preset-daan': { 'zh-TW': '大安森林公園', 'en-US': 'Daan Forest Park', 'ja-JP': '大安森林公園', 'ko-KR': '다안 삼림공원' },
  'preset-shilin': { 'zh-TW': '士林夜市 / 捷運劍潭站', 'en-US': 'Shilin Night Market', 'ja-JP': '士林夜市 / 地下鉄剣潭駅', 'ko-KR': '스린 야시장 / 젠탄역' },
  'preset-raohe': { 'zh-TW': '饒河街觀光夜市', 'en-US': 'Raohe Night Market', 'ja-JP': '饒河街観光夜市', 'ko-KR': '라오허제 야시장' },
  'preset-tamsui': { 'zh-TW': '淡水老街 / 捷運淡水站', 'en-US': 'Tamsui Old Street', 'ja-JP': '淡水老街 / 地下鉄淡水駅', 'ko-KR': '단수이 라오제 / 단수이역' },
  'preset-banqiao': { 'zh-TW': '板橋車站 / 新板特區', 'en-US': 'Banqiao Station', 'ja-JP': '板橋駅', 'ko-KR': '반차오역' },
  'preset-xindian': { 'zh-TW': '碧潭風景區 / 捷運新店站', 'en-US': 'Bitan Scenic Area', 'ja-JP': '碧潭風景区 / 地下鉄新店駅', 'ko-KR': '비탄 풍경구 / 신뎬역' },
  'preset-xiangshan': { 'zh-TW': '象山親山步道', 'en-US': 'Elephant Mountain Trail', 'ja-JP': '象山ハイキングコース', 'ko-KR': '샹산 등산로' },
  'preset-miramar': { 'zh-TW': '美麗華百樂園', 'en-US': 'Miramar Entertainment Park', 'ja-JP': '美麗華百楽園', 'ko-KR': '미라마 엔터테인먼트 파크' },
};

const TAIPEI_PRESET_PLACES = [
  { id: 'preset-101', name: '台北101', fullAddress: '台北101 · 臺北市信義區信義路五段7號', lat: 25.033964, lng: 121.564468 },
  { id: 'preset-tps', name: '台北車站', fullAddress: '台北車站 · 臺北市中正區北平西路3號', lat: 25.04776, lng: 121.517055 },
  { id: 'preset-huashan', name: '華山1914文化創意產業園區', fullAddress: '華山1914文創園區 · 臺北市中正區八德路一段1號', lat: 25.04413, lng: 121.529384 },
  { id: 'preset-songshan', name: '松山文創園區', fullAddress: '松山文創園區 · 臺北市信義區光復南路133號', lat: 25.043934, lng: 121.560586 },
  { id: 'preset-ximen', name: '西門町 / 捷運西門站', fullAddress: '捷運西門站 · 臺北市萬華區寶慶路32-1號', lat: 25.04209, lng: 121.508103 },
  { id: 'preset-gongguan', name: '公館商圈 / 捷運公館站', fullAddress: '捷運公館站 · 臺北市中正區羅斯福路四段64-1號', lat: 25.014908, lng: 121.534216 },
  { id: 'preset-zhongshan', name: '捷運中山站 / 心中山線形公園', fullAddress: '捷運中山站 · 臺北市大同區南京西路16號', lat: 25.052685, lng: 121.520392 },
  { id: 'preset-xinyi', name: '信義威秀影城', fullAddress: '信義威秀影城 · 臺北市信義區松壽路20號', lat: 25.035568, lng: 121.566927 },
  { id: 'preset-daan', name: '大安森林公園', fullAddress: '大安森林公園 · 臺北市大安區新生南路二段1號', lat: 25.029659, lng: 121.536287 },
  { id: 'preset-shilin', name: '士林夜市 / 捷運劍潭站', fullAddress: '士林夜市 · 臺北市士林區基河路101號', lat: 25.087925, lng: 121.524148 },
  { id: 'preset-raohe', name: '饒河街觀光夜市', fullAddress: '饒河街觀光夜市 · 臺北市松山區饒河街', lat: 25.050926, lng: 121.577531 },
  { id: 'preset-tamsui', name: '淡水老街 / 捷運淡水站', fullAddress: '淡水老街 · 新北市淡水區中正路', lat: 25.167818, lng: 121.445561 },
  { id: 'preset-banqiao', name: '板橋車站 / 新板特區', fullAddress: '板橋車站 · 新北市板橋區縣民大道二段7號', lat: 25.01425, lng: 121.46373 },
  { id: 'preset-xindian', name: '碧潭風景區 / 捷運新店站', fullAddress: '碧潭風景區 · 新北市新店區北宜路一段', lat: 24.957853, lng: 121.537625 },
  { id: 'preset-xiangshan', name: '象山親山步道', fullAddress: '象山步道口 · 臺北市信義區信義路五段150巷', lat: 25.02736, lng: 121.57078 },
  { id: 'preset-miramar', name: '美麗華百樂園', fullAddress: '美麗華百樂園 · 臺北市中山區敬業三路20號', lat: 25.083596, lng: 121.557536 },
];

function calcDistanceKm(lat1, lon1, lat2, lon2) {
  if (!Number.isFinite(lat1) || !Number.isFinite(lon1) || !Number.isFinite(lat2) || !Number.isFinite(lon2)) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getNext7Days(ui) {
  const days = [];
  const weekNames = ui?.weeks || ['日', '一', '二', '三', '四', '五', '六'];
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const label =
      i === 0
        ? (ui?.today || '今天')
        : i === 1
        ? (ui?.tomorrow || '明天')
        : `${d.getMonth() + 1}/${d.getDate()}(${weekNames[d.getDay()]})`;
    days.push({
      offset: i,
      label,
      year: d.getFullYear(),
      month: d.getMonth(),
      date: d.getDate(),
    });
  }
  return days;
}

function formatDisplayTime(item) {
  if (item.starts_at) {
    const d = new Date(item.starts_at);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleString('zh-TW', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
    }
  }
  return item.time || '近期舉辦';
}

function matchLocalPresets(query, lang = 'zh-TW') {
  const q = String(query || '').trim().toLowerCase().replace(/\s+/g, '');
  if (!q) return [];
  return TAIPEI_PRESET_PLACES.filter((p) => {
    const localized = PRESET_I18N_NAMES[p.id]?.[lang] || p.name;
    const pool = [p.name, p.fullAddress, localized].join(' ').toLowerCase().replace(/\s+/g, '');
    return pool.includes(q);
  }).map((p) => {
    const localized = PRESET_I18N_NAMES[p.id]?.[lang] || p.name;
    return {
      ...p,
      name: localized,
      fullAddress: localized !== p.name ? `${localized} (${p.name})` : p.fullAddress,
    };
  });
}

async function geocodeTaiwanPlace(query, proximityCoords, lang = 'zh-TW') {
  const q = String(query || '').trim();
  if (!q) return [];

  const presetHits = matchLocalPresets(q, lang);

  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 3500);
    const url =
      `${BACKEND_BASE_URL}/api/geocode?q=${encodeURIComponent(q)}` +
      `&lat=${proximityCoords.latitude}&lng=${proximityCoords.longitude}`;
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(tid);
    if (res.ok) {
      const json = await res.json();
      const list = Array.isArray(json?.data) ? json.data : [];
      if (list.length > 0) {
        const remote = list
          .map((item, idx) => ({
            id: `be-${item.id || idx}`,
            name: item.name || q,
            fullAddress: item.fullAddress || item.name || q,
            lat: Number(item.lat),
            lng: Number(item.lng),
          }))
          .filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng));
        const seen = new Set(presetHits.map((x) => x.name));
        return [...presetHits, ...remote.filter((x) => !seen.has(x.name))].slice(0, 6);
      }
    }
  } catch (_) {}

  try {
    const nomUrl =
      `https://nominatim.openstreetmap.org/search?format=json&countrycodes=tw&accept-language=${encodeURIComponent(lang)}&limit=6&q=${encodeURIComponent(q)}`;
    const nr = await fetch(nomUrl, {
      headers: { 'User-Agent': 'TaipeiDigitalTwinApp/1.0' },
    });
    if (nr.ok) {
      const nj = await nr.json();
      const nomList = (Array.isArray(nj) ? nj : [])
        .map((item, idx) => {
          const parts = String(item.display_name || q).split(',').map((s) => s.trim());
          return {
            id: `nom-${item.place_id || idx}`,
            name: parts[0] || q,
            fullAddress: parts.slice(0, 3).join(' · '),
            lat: Number(item.lat),
            lng: Number(item.lon),
          };
        })
        .filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng));
      const seen = new Set(presetHits.map((x) => x.name));
      return [...presetHits, ...nomList.filter((x) => !seen.has(x.name))].slice(0, 6);
    }
  } catch (_) {}

  return presetHits;
}

export default function MeetupsScreen({ navigation }) {
  const { coords, label: placeLabel, isDemo } = useUserLocation();
  const { userProfile, language } = useAppStore();
  const ui = MEETUP_UI_I18N[language] || MEETUP_UI_I18N['zh-TW'];

  const safeCoords = useMemo(() => {
    if (coords && Number.isFinite(coords.latitude) && Number.isFinite(coords.longitude)) {
      return { latitude: coords.latitude, longitude: coords.longitude };
    }
    return {
      latitude: DEMO_TAIPEI_STATION.latitude,
      longitude: DEMO_TAIPEI_STATION.longitude,
    };
  }, [coords?.latitude, coords?.longitude]);

  const [approvedMeetups, setApprovedMeetups] = useState([]);
  const [myMeetups, setMyMeetups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('approved');
  const [modalVisible, setModalVisible] = useState(false);

  const [title, setTitle] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [placeSuggestions, setPlaceSuggestions] = useState([]);
  const [searchingPlace, setSearchingPlace] = useState(false);

  const dateOptions = useMemo(() => getNext7Days(ui), [modalVisible, ui]);
  const [selectedDayOffset, setSelectedDayOffset] = useState(0);
  const [timeText, setTimeText] = useState('19:30');
  const [maxPeople, setMaxPeople] = useState('4');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadMeetups = useCallback(async () => {
    setLoading(true);
    try {
      const [publicList, mineList] = await Promise.all([
        MeetupService.list().catch(() => []),
        MeetupService.mine().catch(() => []),
      ]);
      setApprovedMeetups(Array.isArray(publicList) ? publicList : []);
      setMyMeetups(Array.isArray(mineList) ? mineList : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMeetups();
    }, [loadMeetups])
  );

  useEffect(() => {
    const q = locationQuery.trim();
    if (!modalVisible || !q) {
      setPlaceSuggestions((prev) => (prev.length ? [] : prev));
      return;
    }
    if (selectedPlace && (q === selectedPlace.name || q === selectedPlace.fullAddress)) {
      setPlaceSuggestions((prev) => (prev.length ? [] : prev));
      return;
    }

    const instantHits = matchLocalPresets(q, language);
    if (instantHits.length > 0) {
      setPlaceSuggestions(instantHits);
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearchingPlace(true);
      try {
        const list = await geocodeTaiwanPlace(q, safeCoords, language);
        if (!cancelled) {
          setPlaceSuggestions(list);
        }
      } catch (_) {
      } finally {
        if (!cancelled) setSearchingPlace(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [locationQuery, selectedPlace, modalVisible, safeCoords.latitude, safeCoords.longitude, language]);

  const enrichItem = useCallback(
    (item) => {
      const mLat = Number(item.lat ?? safeCoords.latitude);
      const mLng = Number(item.lng ?? safeCoords.longitude);
      const dist = calcDistanceKm(safeCoords.latitude, safeCoords.longitude, mLat, mLng);
      return {
        ...item,
        lat: mLat,
        lng: mLng,
        location_name: item.location || item.location_name || '台北集合點',
        time: formatDisplayTime(item),
        status: item.status || 'approved',
        distanceLabel: dist != null ? `${dist.toFixed(1)} km` : '附近',
      };
    },
    [safeCoords.latitude, safeCoords.longitude]
  );

  const enrichedApproved = useMemo(
    () => approvedMeetups.map(enrichItem),
    [approvedMeetups, enrichItem]
  );

  const pendingList = useMemo(
    () => myMeetups.filter((m) => m.status === 'pending').map(enrichItem),
    [myMeetups, enrichItem]
  );

  const displayedList = activeTab === 'pending' ? pendingList : enrichedApproved;

  const handleCreateMeetup = async () => {
    if (title.trim().length < 3) {
      Alert.alert(
        language === 'zh-TW' ? '活動名稱太短' : 'Title Too Short',
        language === 'zh-TW' ? '請輸入至少 3 個字，例如：台北101美食聚會' : 'Please enter at least 3 characters.'
      );
      return;
    }

    const rawLoc = locationQuery.trim();
    if (!rawLoc) {
      Alert.alert(
        language === 'zh-TW' ? '請輸入集合地點' : 'Location Required',
        language === 'zh-TW' ? '請在集合地點搜尋列輸入地標或地址並點選正確位置' : 'Please search and select a meeting point.'
      );
      return;
    }

    setSubmitting(true);
    try {
      let targetPlace = selectedPlace;

      if (!targetPlace) {
        const matches = await geocodeTaiwanPlace(rawLoc, safeCoords, language);
        if (matches.length > 0) {
          targetPlace = matches[0];
        } else {
          setSubmitting(false);
          Alert.alert(
            language === 'zh-TW' ? '找不到此地址' : 'Address Not Found',
            language === 'zh-TW' ? '請在集合地點下拉選單中點選一個有效的台灣地標或地址' : 'Please select a valid location from suggestions.'
          );
          return;
        }
      }

      const parsedMax = Math.min(50, Math.max(2, parseInt(maxPeople, 10) || 4));

      const timeMatch = String(timeText || '').trim().match(/(\d{1,2})\s*[:：]\s*(\d{2})/);
      if (!timeMatch) {
        setSubmitting(false);
        Alert.alert(
          language === 'zh-TW' ? '時間格式錯誤' : 'Time Format Error',
          language === 'zh-TW' ? '請輸入 24 小時制時間，例如 19:30 或 14:00' : 'Please enter 24-hour format time, e.g., 19:30 or 14:00'
        );
        return;
      }
      const hh = Math.min(23, Math.max(0, parseInt(timeMatch[1], 10)));
      const mm = Math.min(59, Math.max(0, parseInt(timeMatch[2], 10)));
      const pickedDay = dateOptions[selectedDayOffset] || dateOptions[0];
      const targetDate = new Date(pickedDay.year, pickedDay.month, pickedDay.date, hh, mm, 0, 0);

      if (targetDate.getTime() < Date.now() + 30 * 60 * 1000) {
        setSubmitting(false);
        Alert.alert(
          language === 'zh-TW' ? '時間太近了' : 'Time Too Close',
          language === 'zh-TW' ? '活動開始時間需距離現在至少 30 分鐘後，請改選較晚的時間或明天之後' : 'Start time must be at least 30 minutes in the future.'
        );
        return;
      }
      const startsAtISO = targetDate.toISOString();

      await MeetupService.create({
        title: title.trim(),
        description: description.trim() || '歡迎一起輕鬆交流認識新朋友！',
        location: targetPlace.fullAddress || targetPlace.name,
        host_name: (userProfile?.name || '探索玩家').trim().slice(0, 30),
        lat: targetPlace.lat,
        lng: targetPlace.lng,
        starts_at: startsAtISO,
        max_people: parsedMax,
        tags: ['meetup'],
      });

      setTitle('');
      setLocationQuery('');
      setSelectedPlace(null);
      setPlaceSuggestions([]);
      setDescription('');
      setModalVisible(false);
      setActiveTab('pending');
      await loadMeetups();

      Alert.alert(
        language === 'zh-TW' ? '活動已送出至後台審核' : 'Submitted for Review',
        language === 'zh-TW'
          ? `集合地點已綁定「${targetPlace.name}」（${targetPlace.lat.toFixed(4)}, ${targetPlace.lng.toFixed(4)}），管理員核准後將自動顯示於目標地標上！`
          : `Location bound to "${targetPlace.name}". It will appear on the map once approved!`
      );
    } catch (err) {
      Alert.alert(
        language === 'zh-TW' ? '送出失敗' : 'Submission Failed',
        err?.message || (language === 'zh-TW' ? '請確認網路連線或欄位格式後再試一次' : 'Please check connection or inputs and retry.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelPending = async (item) => {
    try {
      await MeetupService.cancel(item.id);
      await loadMeetups();
      Alert.alert(
        language === 'zh-TW' ? '已取消' : 'Cancelled',
        language === 'zh-TW' ? `已撤回「${item.title}」的審核申請` : `Withdrew review request for "${item.title}".`
      );
    } catch (err) {
      Alert.alert(
        language === 'zh-TW' ? '操作失敗' : 'Failed',
        err?.message || (language === 'zh-TW' ? '無法取消此活動' : 'Cannot cancel this meetup.')
      );
    }
  };

  const handleJoinMeetup = async (item) => {
    try {
      await MeetupService.join(item.id, (userProfile?.name || '探索玩家').trim().slice(0, 30));
      await loadMeetups();
      Alert.alert(
        language === 'zh-TW' ? '報名成功' : 'Joined Successfully',
        language === 'zh-TW' ? `已加入「${item.title}」，可點擊導航前往集合地點！` : `Joined "${item.title}"! Tap Navigate to view route.`
      );
    } catch (err) {
      Alert.alert(
        language === 'zh-TW' ? '無法報名' : 'Cannot Join',
        err?.message || (language === 'zh-TW' ? '此活動可能已額滿或已開始' : 'Meetup might be full or already started.')
      );
    }
  };

  const handleLeaveMeetup = (item) => {
    Alert.alert(
      language === 'zh-TW' ? '取消報名' : 'Cancel RSVP',
      language === 'zh-TW' ? `確定要取消參加「${item.title}」嗎？` : `Are you sure you want to leave "${item.title}"?`,
      [
        { text: language === 'zh-TW' ? '先不要' : 'Cancel', style: 'cancel' },
        {
          text: language === 'zh-TW' ? '確定取消' : 'Leave Meetup',
          style: 'destructive',
          onPress: async () => {
            try {
              await MeetupService.leave(item.id);
              await loadMeetups();
              Alert.alert(
                language === 'zh-TW' ? '已取消報名' : 'Left Meetup',
                language === 'zh-TW' ? `已退出「${item.title}」` : `You have left "${item.title}".`
              );
            } catch (err) {
              Alert.alert(
                language === 'zh-TW' ? '取消失敗' : 'Error',
                err?.message || (language === 'zh-TW' ? '請稍後再試一次' : 'Please try again later.')
              );
            }
          },
        },
      ]
    );
  };

  const handleNavigateToMeetup = (item) => {
    navigation.navigate('MainExplore', {
      navigateSpot: {
        title: `👥 ${item.title}`,
        lat: Number(item.lat || safeCoords.latitude),
        lng: Number(item.lng || safeCoords.longitude),
        category: 'event',
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'))}
        >
          <Ionicons name="chevron-back" size={20} color="#0F172A" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{ui.title}</Text>
          <Text style={styles.headerSub}>
            {ui.basePrefix}{isDemo ? ui.demoPlace : placeLabel || 'GPS'}
          </Text>
        </View>
        <TouchableOpacity style={styles.createBtn} onPress={() => setModalVisible(true)}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.createBtnText}>{ui.create}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabChip, activeTab === 'approved' && styles.tabChipActive]}
          onPress={() => setActiveTab('approved')}
        >
          <Text style={[styles.tabText, activeTab === 'approved' && styles.tabTextActive]}>
            {ui.tabApproved}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabChip, activeTab === 'pending' && styles.tabChipActive]}
          onPress={() => setActiveTab('pending')}
        >
          <Text style={[styles.tabText, activeTab === 'pending' && styles.tabTextActive]}>
            {ui.tabPending} ({pendingList.length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : displayedList.length === 0 ? (
        <View style={styles.centerBox}>
          <Ionicons name="people-outline" size={44} color="#94A3B8" />
          <Text style={styles.emptyTitle}>
            {activeTab === 'pending' ? ui.emptyPending : ui.emptyApproved}
          </Text>
          <Text style={styles.emptySub}>{ui.emptySub}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.listContent}>
          {displayedList.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.cardTopRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusBadgeText}>
                      {item.status === 'pending' ? ui.badgePending : ui.badgeApproved}
                    </Text>
                  </View>
                  {item.status !== 'pending' && item.joined && !item.is_host && (
                    <View style={styles.joinedStatusBadge}>
                      <Text style={styles.joinedStatusText}>{ui.joinedTag}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.distanceText}>{ui.distLabel(item.distanceLabel)}</Text>
              </View>

              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDesc}>
                {item.description === '歡迎一起輕鬆交流認識新朋友！'
                  ? ui.defaultDesc
                  : item.description}
              </Text>
              <View style={styles.metaList}>
                <View style={styles.metaItem}>
                  <Ionicons name="location-outline" size={14} color="#2563EB" />
                  <Text style={styles.metaText}>{item.location_name}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons name="time-outline" size={14} color="#2563EB" />
                  <Text style={styles.metaText}>{item.time}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons name="people-outline" size={14} color="#2563EB" />
                  <Text style={styles.metaText}>
                    {ui.memberMeta(
                      item.member_count || 1,
                      item.max_people || 6,
                      item.host_name || 'Host'
                    )}
                  </Text>
                </View>
              </View>

              <View style={styles.actionRow}>
                {item.status === 'pending' ? (
                  <TouchableOpacity
                    style={styles.joinBtn}
                    onPress={() => handleCancelPending(item)}
                  >
                    <Ionicons name="close-circle-outline" size={16} color="#DC2626" />
                    <Text style={[styles.joinBtnText, { color: '#DC2626' }]}>{ui.cancelPending}</Text>
                  </TouchableOpacity>
                ) : (
                  <>
                    {item.is_host ? (
                      <View style={[styles.joinBtn, styles.hostDisabledBtn]}>
                        <Ionicons name="star-outline" size={15} color="#64748B" />
                        <Text style={[styles.joinBtnText, { color: '#64748B' }]}>
                          {ui.hostBtn}
                        </Text>
                      </View>
                    ) : item.joined ? (
                      <TouchableOpacity
                        style={styles.leaveBtn}
                        onPress={() => handleLeaveMeetup(item)}
                      >
                        <Ionicons name="exit-outline" size={15} color="#DC2626" />
                        <Text style={styles.leaveBtnText}>{ui.leaveBtn}</Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        style={styles.joinBtn}
                        onPress={() => handleJoinMeetup(item)}
                      >
                        <Ionicons name="hand-right-outline" size={15} color="#2563EB" />
                        <Text style={styles.joinBtnText}>{ui.joinBtn}</Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={styles.navBtn}
                      onPress={() => handleNavigateToMeetup(item)}
                    >
                      <Ionicons name="navigate" size={14} color="#FFFFFF" />
                      <Text style={styles.navBtnText}>{ui.navBtn}</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{ui.modalTitle}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.inputLabel}>{ui.labelTitle}</Text>
              <TextInput
                style={styles.input}
                placeholder={ui.phTitle}
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.inputLabel}>{ui.labelLoc}</Text>
              <View style={styles.searchBoxWrap}>
                <Ionicons name="search" size={16} color="#64748B" />
                <TextInput
                  style={styles.searchBoxInput}
                  placeholder={ui.phLoc}
                  value={locationQuery}
                  onChangeText={(txt) => {
                    setLocationQuery(txt);
                    setSelectedPlace(null);
                  }}
                />
                {searchingPlace && <ActivityIndicator size="small" color="#2563EB" />}
                {locationQuery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => {
                      setLocationQuery('');
                      setSelectedPlace(null);
                      setPlaceSuggestions([]);
                    }}
                  >
                    <Ionicons name="close-circle" size={16} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>

              {selectedPlace && (
                <Text style={styles.lockedCoordText}>
                  {ui.lockedCoord}（{selectedPlace.lat.toFixed(4)}, {selectedPlace.lng.toFixed(4)}）：{selectedPlace.fullAddress}
                </Text>
              )}

              {placeSuggestions.length > 0 && (
                <View style={styles.suggestionBox}>
                  {placeSuggestions.map((sug) => (
                    <TouchableOpacity
                      key={sug.id}
                      style={styles.suggestionRow}
                      onPress={() => {
                        setSelectedPlace(sug);
                        setLocationQuery(sug.fullAddress || sug.name);
                        setPlaceSuggestions([]);
                      }}
                    >
                      <Ionicons name="location" size={16} color="#2563EB" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.suggestionName} numberOfLines={1}>
                          {sug.name}
                        </Text>
                        <Text style={styles.suggestionAddr} numberOfLines={1}>
                          {sug.fullAddress}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={styles.inputLabel}>{ui.labelDate}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
              >
                {dateOptions.map((d) => {
                  const active = selectedDayOffset === d.offset;
                  return (
                    <TouchableOpacity
                      key={d.offset}
                      style={[styles.dateChip, active && styles.dateChipActive]}
                      onPress={() => setSelectedDayOffset(d.offset)}
                    >
                      <Text style={[styles.dateChipText, active && styles.dateChipTextActive]}>
                        {d.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>{ui.labelTime}</Text>
                  <TextInput
                    style={styles.input}
                    placeholder={ui.phTime}
                    value={timeText}
                    onChangeText={setTimeText}
                  />
                </View>
                <View style={{ width: 96 }}>
                  <Text style={styles.inputLabel}>{ui.labelMax}</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    value={maxPeople}
                    onChangeText={setMaxPeople}
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>{ui.labelDesc}</Text>
              <TextInput
                style={[styles.input, { height: 74, textAlignVertical: 'top' }]}
                multiline
                placeholder={ui.phDesc}
                value={description}
                onChangeText={setDescription}
              />

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleCreateMeetup}
                disabled={submitting}
              >
                <Text style={styles.submitBtnText}>
                  {submitting ? '...' : ui.submit}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  headerSub: { fontSize: 11.5, color: '#64748B', marginTop: 1 },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0F172A',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 16,
  },
  createBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  tabChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tabChipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  tabText: { fontSize: 12.5, fontWeight: '700', color: '#475569' },
  tabTextActive: { color: '#FFFFFF' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#334155', marginTop: 6 },
  emptySub: { fontSize: 12.5, color: '#64748B', textAlign: 'center' },
  listContent: { padding: 16, gap: 12, paddingBottom: 36 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusBadgeText: { fontSize: 11, fontWeight: '700', color: '#059669' },
  distanceText: { fontSize: 11.5, fontWeight: '600', color: '#64748B' },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 4 },
  cardDesc: { fontSize: 13, color: '#475569', lineHeight: 18, marginBottom: 10 },
  metaList: { gap: 5, marginBottom: 12 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12, color: '#334155', fontWeight: '600', flex: 1 },
  actionRow: { flexDirection: 'row', gap: 10 },
  joinBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  joinBtnText: { fontSize: 13, fontWeight: '700', color: '#2563EB' },
  navBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#0F172A',
  },
  joinedStatusBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  joinedStatusText: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  hostDisabledBtn: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  leaveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  leaveBtnText: { fontSize: 13, fontWeight: '700', color: '#DC2626' },
  navBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 20,
    paddingBottom: 28,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  inputLabel: { fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 5, marginTop: 8 },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: '#0F172A',
  },
  searchBoxWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 10,
    gap: 6,
  },
  searchBoxInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13.5,
    color: '#0F172A',
  },
  lockedCoordText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#059669',
    marginTop: 4,
  },
  suggestionBox: {
    marginTop: 4,
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
    borderColor: '#93C5FD',
    borderRadius: 12,
    overflow: 'hidden',
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#DBEAFE',
  },
  suggestionName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  suggestionAddr: {
    fontSize: 11.5,
    color: '#475569',
    marginTop: 1,
  },
  submitBtn: {
    marginTop: 18,
    backgroundColor: '#2563EB',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  dateChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  dateChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  dateChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#475569',
  },
  dateChipTextActive: {
    color: '#FFFFFF',
  },
});