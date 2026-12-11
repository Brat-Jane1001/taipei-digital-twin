/**
 * src/store/appStore.js
 * 全域狀態管理（含 Demo Mode 切換、Google 帳號持久化與雲端 KNN 偏好向量同步）
 */

import React, { useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';

const STORAGE_KEY = '@taipei_digital_twin_state_v7';
const BACKEND_BASE_URL = 'https://tpdgt.onrender.com';

export const DEMO_TAIPEI_STATION = {
  latitude: 25.0478,
  longitude: 121.517,
  city: '台北市',
  district: '中正區（台北車站）',
  label: '台北市中正區 · 台北車站',
};

export const LANGUAGE_PACKS = [
  { code: 'zh-TW', label: '繁體中文（台灣）', nativeName: '繁體中文', size: '內建核心包' },
  { code: 'en-US', label: 'English (US)', nativeName: 'English', size: '18.4 MB' },
  { code: 'ja-JP', label: '日本語（日本）', nativeName: '日本語', size: '21.2 MB' },
  { code: 'ko-KR', label: '한국어（대한민국）', nativeName: '한국어', size: '19.6 MB' },
];

export const I18N_DICT = {
  'zh-TW': {
    backBtn: '返回',
    cancelBtn: '取消',
    saveBtn: '儲存',
    okBtn: '太好了',
    navBtn: '導航',

    greeting: '早安',
    explorerRole: '探索者',
    cityBadge: '今日即時天氣與街區提案',
    suitablePrefix: '適合活動：',
    launchMap: '開啟 3D 城市地圖導覽',
    busTitle: '公車路線',
    busSub: '即時動態查詢與路線追蹤',
    voiceTitle: '語音導覽',
    voiceOnSub: '點擊播報今日天氣與街區導覽',
    voiceOffSub: '點擊開啟自動語音導覽',
    meetupTitle: '同好揪團',
    meetupSub: '場微旅行開放「+1」加入',
    tripsTitle: '我的行程',
    tripsSub: '個已排定站點 · 支援地圖預覽',

    menuLang: '語言設置',
    menuHistory: '歷史紀錄',
    menuVolume: '音量設置',
    logout: '登出帳戶',
    installBtn: '下載安裝包',
    installedTag: '已安裝',
    inUseTag: '使用中',
    downloading: '下載安裝中...',
    confirmSwitchTitle: '切換語言確認',
    confirmInstallTitle: '安裝並切換語言',
    confirmSwitchMsg: (name) => `確定要將整個 App 介面與語音導覽切換成「${name}」嗎？`,
    confirmInstallMsg: (name, size) =>
      `即將下載「${name}」語言安裝包（${size}），並將全介面與語音導覽切換成該國語言，確定繼續嗎？`,
    confirmBtn: '確認切換',
    confirmInstallBtn: '下載並切換',
    updateDoneTitle: '語言更新完畢',
    updateDoneMsg: (name) => `已成功更新為「${name}」，全畫面文字與語音導覽皆已同步完成！`,
    voiceReadyTest: '您好，語言更新完畢，語音導覽已切換為繁體中文。',
    weatherSpeechPrefix: '您目前所在位置',
    tempUnit: '度',

    searchPlaceholder: '搜尋景點、美食或地址...',
    catSpot: '景點',
    catFood: '美食',
    catEvent: '活動',
    skipBtn: '略過此處',
    likeBtn: '加入偏好',
    reshuffleBtn: '換一批',
    travelerNote: '旅人筆記',
    stopsCountUnit: '站',
    endRouteBtn: '結束路線',
    reviewsUnit: '則評論',
    indoorTag: '室內',
    outdoorTag: '戶外',

    busScreenTitle: '公車即時動態',
    busInputPlaceholder: '輸入公車路線（例如：307、藍1、紅30）',
    busQueryBtn: '查詢到站動態',
    busClearBtn: '清除',
    busHotRoutes: '常用公車路線快選',
    busDirectionTo: '往',
    busStopListTitle: '沿線站牌預估到站',
    busArrivingSoon: '即將進站',
    busMinsAway: (m) => `約 ${m} 分鐘`,

    tripsScreenTitle: '我的旅遊行程規劃',
    shareTripBtn: '分享行程',
    addDayBtn: '新增天數',
    addStopBtn: '新增行程站點',
    viewDayRouteBtn: (d) => `在地圖上查看 Day ${d} 路線`,
    tripEmptyStops: '這一天尚未安排景點，點擊下方搜尋真實地點新增站點！',
    tripStopModalTitle: '新增行程站點',
    tripStopNamePlaceholder: '輸入地點或地標名稱（自動定位經緯度）',
    tripStopTimePlaceholder: '預計時間（例如 14:30）',
    tripStopNotePlaceholder: '備註（選填）',

    meetupsScreenTitle: '同好微旅行揪團',
    meetupsSubtitle: '與在地旅人一起探索附近巷弄與美食',
    createMeetupBtn: '發起揪團',
    meetupHostPrefix: '主揪：',
    meetupSpotsLeft: (n) => `尚餘 ${n} 名額`,
    meetupFull: '已額滿',
    meetupJoinBtn: '+1 報名加入',
    meetupJoinedBtn: '已加入行程 ✓',
    meetupTimeLabel: '集合時間',
    meetupPlaceLabel: '集合地點',
    meetupModalTitle: '發起新的同好揪團',
    meetupTitlePlaceholder: '活動主題',
    meetupPlacePlaceholder: '集合地點（自動定位經緯度）',
    meetupTimePlaceholder: '集合時間（例如：16:30）',

    weather: {
      pleasant: {
        title: '天氣溫和舒適',
        tip: '微風徐徐、陽光剛好不刺眼，最適合放慢腳步感受街區與河岸光影，早晚微涼記得帶件薄外套。',
        acts: ['河岸散步', '老街區巡禮', '戶外創意市集'],
      },
      hot: {
        title: '炎熱高溫',
        tip: '戶外紫外線偏強、體感悶熱，記得隨時補充水分並做好防曬，正午時段建議優先安排冷氣室內行程。',
        acts: ['美術館／博物館看展', '室內觀景台', '冰品甜點消暑'],
      },
      drizzle: {
        title: '細雨綿綿',
        tip: '飄著細雨空氣微涼，帶把折疊傘就能享受悠閒步調，適合沿著騎樓漫步或找間老宅咖啡廳看雨。',
        acts: ['騎樓漫步', '文創園區逛展', '老宅手沖咖啡'],
      },
      heavyRain: {
        title: '滂沱大雨',
        tip: '雨勢較大且路面濕滑，出門請留意行車與步行安全，建議搭乘大眾運輸直達室內場館。',
        acts: ['室內特展', '百貨美食街巡禮', '熱騰騰湯麵暖胃'],
      },
    },
  },

  'en-US': {
    backBtn: 'Back',
    cancelBtn: 'Cancel',
    saveBtn: 'Save',
    okBtn: 'Got it',
    navBtn: 'Navigate',

    greeting: 'Good morning',
    explorerRole: 'Explorer',
    cityBadge: 'Live Weather & Local Guide',
    suitablePrefix: 'Recommended: ',
    launchMap: 'Launch 3D City Map',
    busTitle: 'Bus Routes',
    busSub: 'Live arrivals & route tracking',
    voiceTitle: 'Audio Guide',
    voiceOnSub: 'Tap to play today’s local briefing',
    voiceOffSub: 'Tap to enable audio guide',
    meetupTitle: 'Meetups',
    meetupSub: 'local walks open to join',
    tripsTitle: 'My Trips',
    tripsSub: 'planned stops · map preview',

    menuLang: 'Language Packs',
    menuHistory: 'Visit History',
    menuVolume: 'Voice Volume',
    logout: 'Log Out',
    installBtn: 'Install Pack',
    installedTag: 'Installed',
    inUseTag: 'Active',
    downloading: 'Installing...',
    confirmSwitchTitle: 'Switch Language',
    confirmInstallTitle: 'Install & Switch Language',
    confirmSwitchMsg: (name) =>
      `Switch the entire App interface and audio guide to "${name}"?`,
    confirmInstallMsg: (name, size) =>
      `Download the "${name}" language pack (${size}) and switch all screens and audio guides to English?`,
    confirmBtn: 'Confirm',
    confirmInstallBtn: 'Install & Switch',
    updateDoneTitle: 'Language Updated',
    updateDoneMsg: (name) =>
      `Successfully switched to "${name}". All screens and audio guides are now updated!`,
    voiceReadyTest: 'Language update complete. Audio guide is now set to English.',
    weatherSpeechPrefix: 'At your current location, ',
    tempUnit: ' degrees.',

    searchPlaceholder: 'Search spots, food or address...',
    catSpot: 'Spots',
    catFood: 'Food',
    catEvent: 'Events',
    skipBtn: 'Skip',
    likeBtn: 'Prefer',
    reshuffleBtn: 'Shuffle',
    travelerNote: 'Traveler Note',
    stopsCountUnit: 'stops',
    endRouteBtn: 'End Route',
    reviewsUnit: 'reviews',
    indoorTag: 'Indoor',
    outdoorTag: 'Outdoor',

    busScreenTitle: 'Live Bus Tracker',
    busInputPlaceholder: 'Enter route (e.g. 307, Blue 1, Red 30)',
    busQueryBtn: 'Check Arrivals',
    busClearBtn: 'Clear',
    busHotRoutes: 'Popular Routes',
    busDirectionTo: 'To',
    busStopListTitle: 'Upcoming Stops & ETA',
    busArrivingSoon: 'Arriving',
    busMinsAway: (m) => `In ${m} min`,

    tripsScreenTitle: 'My Trip Planner',
    shareTripBtn: 'Share Trip',
    addDayBtn: 'Add Day',
    addStopBtn: 'Add Stop',
    viewDayRouteBtn: (d) => `View Day ${d} Route on Map`,
    tripEmptyStops: 'No stops planned yet. Tap below to search and add a real place!',
    tripStopModalTitle: 'Add Trip Stop',
    tripStopNamePlaceholder: 'Place or landmark name',
    tripStopTimePlaceholder: 'Time slot (e.g. 14:30)',
    tripStopNotePlaceholder: 'Notes (optional)',

    meetupsScreenTitle: 'Local Travel Meetups',
    meetupsSubtitle: 'Explore local alleys and street food with fellow travelers',
    createMeetupBtn: 'Host Walk',
    meetupHostPrefix: 'Host: ',
    meetupSpotsLeft: (n) => `${n} spots left`,
    meetupFull: 'Full',
    meetupJoinBtn: '+1 Join Walk',
    meetupJoinedBtn: 'Joined ✓',
    meetupTimeLabel: 'Meet Time',
    meetupPlaceLabel: 'Meet Point',
    meetupModalTitle: 'Host a New Meetup',
    meetupTitlePlaceholder: 'Topic',
    meetupPlacePlaceholder: 'Meeting point',
    meetupTimePlaceholder: 'Time (e.g. 16:30)',

    weather: {
      pleasant: {
        title: 'Mild & Pleasant',
        tip: 'Gentle breeze and soft sunlight make it ideal for strolling along riverside paths and historic streets.',
        acts: ['Riverside Walk', 'Historic Street Walk', 'Outdoor Market'],
      },
      hot: {
        title: 'Hot & Sunny',
        tip: 'Strong UV rays and warm humidity today. Stay hydrated and prioritize air-conditioned indoor galleries at noon.',
        acts: ['Art Museum', 'Indoor Observatory', 'Shaved Ice Dessert'],
      },
      drizzle: {
        title: 'Light Drizzle',
        tip: 'Cool air with light rain. Bring a compact umbrella and enjoy quiet arcades or cozy cafes.',
        acts: ['Arcade Stroll', 'Cultural Park', 'Heritage Cafe'],
      },
      heavyRain: {
        title: 'Heavy Rain',
        tip: 'Wet roads and strong showers. Take public transit directly to indoor exhibitions and comfort food spots.',
        acts: ['Indoor Exhibits', 'Mall Dining', 'Hot Noodle Soup'],
      },
    },
  },

  'ja-JP': {
    backBtn: '戻る',
    cancelBtn: 'キャンセル',
    saveBtn: '保存',
    okBtn: '完了',
    navBtn: 'ナビ',

    greeting: 'おはようございます',
    explorerRole: 'エクスプローラー',
    cityBadge: '今日の天気と街歩き提案',
    suitablePrefix: 'おすすめ：',
    launchMap: '3D 都市マップを開く',
    busTitle: 'バス路線',
    busSub: 'リアルタイム運行情報',
    voiceTitle: '音声ガイド',
    voiceOnSub: 'タップして今日の案内を再生',
    voiceOffSub: 'タップして音声ガイドを有効化',
    meetupTitle: '街歩き仲間',
    meetupSub: '件のミニツアーが参加募集中',
    tripsTitle: 'マイプラン',
    tripsSub: '件のスポット · ルート確認',

    menuLang: '言語パック設定',
    menuHistory: '閲覧履歴',
    menuVolume: '音量設定',
    logout: 'ログアウト',
    installBtn: 'パックを入手',
    installedTag: '入手済',
    inUseTag: '使用中',
    downloading: 'インストール中...',
    confirmSwitchTitle: '言語切り替えの確認',
    confirmInstallTitle: '言語パックのインストール',
    confirmSwitchMsg: (name) =>
      `アプリ全体の表示と音声ガイドを「${name}」に切り替えますか？`,
    confirmInstallMsg: (name, size) =>
      `「${name}」の言語パック（${size}）をダウンロードし、全画面と音声ガイドを日本語に切り替えますか？`,
    confirmBtn: '切り替える',
    confirmInstallBtn: '入手して切替',
    updateDoneTitle: '言語の更新完了',
    updateDoneMsg: (name) =>
      `「${name}」への更新が完了しました。画面表示と音声ガイドが切り替わりました！`,
    voiceReadyTest: '言語の更新が完了しました。音声ガイドを日本語に切り替えました。',
    weatherSpeechPrefix: '現在地は、',
    tempUnit: '度です。',

    searchPlaceholder: 'スポット・グルメを検索...',
    catSpot: '観光地',
    catFood: 'グルメ',
    catEvent: 'イベント',
    skipBtn: 'スキップ',
    likeBtn: 'お気に入り',
    reshuffleBtn: '入れ替え',
    travelerNote: '旅行者メモ',
    stopsCountUnit: '件',
    endRouteBtn: 'ルート終了',
    reviewsUnit: '件の口コミ',
    indoorTag: '屋内',
    outdoorTag: '屋外',

    busScreenTitle: 'バス運行情報',
    busInputPlaceholder: '路線番号を入力（例：307、藍1、紅30）',
    busQueryBtn: '到着時刻を検索',
    busClearBtn: 'クリア',
    busHotRoutes: '人気のバス路線',
    busDirectionTo: '行き先：',
    busStopListTitle: '停留所別 到着予測',
    busArrivingSoon: 'まもなく到着',
    busMinsAway: (m) => `約 ${m} 分`,

    tripsScreenTitle: 'マイ旅行プラン',
    shareTripBtn: 'プラン共有',
    addDayBtn: '日程追加',
    addStopBtn: 'スポット追加',
    viewDayRouteBtn: (d) => `Day ${d} のルートを地図で見る`,
    tripEmptyStops: 'この日の予定はまだありません。下から追加してください。',
    tripStopModalTitle: 'スポットを追加',
    tripStopNamePlaceholder: '観光地またはレストラン名',
    tripStopTimePlaceholder: '予定時間（例：14:30）',
    tripStopNotePlaceholder: 'メモ（任意）',

    meetupsScreenTitle: '街歩き仲間募集',
    meetupsSubtitle: '地元の旅行者と一緒に路地やグルメを散策しよう',
    createMeetupBtn: '募集する',
    meetupHostPrefix: '主催：',
    meetupSpotsLeft: (n) => `残り ${n} 名`,
    meetupFull: '満員',
    meetupJoinBtn: '+1 参加する',
    meetupJoinedBtn: '参加予約済 ✓',
    meetupTimeLabel: '集合時間',
    meetupPlaceLabel: '集合場所',
    meetupModalTitle: '新しい街歩きを募集',
    meetupTitlePlaceholder: 'タイトル',
    meetupPlacePlaceholder: '集合場所',
    meetupTimePlaceholder: '時間（例：16:30）',

    weather: {
      pleasant: {
        title: '穏やかで快適',
        tip: '心地よい風と柔らかな日差しで、リバーサイドやレトロな街並みの散策に最適です。',
        acts: ['リバーサイド散歩', '歴史街屋めぐり', '屋外マーケット'],
      },
      hot: {
        title: '真夏日・高温',
        tip: '日差しが強く蒸し暑い一日です。こまめに水分補給をし、日中は冷房の効いた屋内施設がおすすめです。',
        acts: ['美術館・博物館', '屋内展望台', 'かき氷スイーツ'],
      },
      drizzle: {
        title: '小雨模様',
        tip: 'しっとりとした涼しい空気です。折りたたみ傘を持って、騎楼や古民家カフェを楽しみましょう。',
        acts: ['騎楼散策', '文創園区', '古民家カフェ'],
      },
      heavyRain: {
        title: '激しい雨',
        tip: '雨脚が強く足元が滑りやすくなっています。公共交通機関で屋内展示や温かいグルメをお楽しみください。',
        acts: ['屋内展示', 'デパートグルメ', '温かい麺料理'],
      },
    },
  },

  'ko-KR': {
    backBtn: '뒤로',
    cancelBtn: '취소',
    saveBtn: '저장',
    okBtn: '확인',
    navBtn: '길안내',

    greeting: '좋은 아침입니다',
    explorerRole: '탐험가',
    cityBadge: '오늘의 날씨와 여행 제안',
    suitablePrefix: '추천 활동: ',
    launchMap: '3D 도시 지도 열기',
    busTitle: '버스 노선',
    busSub: '실시간 도착 및 노선 추적',
    voiceTitle: '음성 가이드',
    voiceOnSub: '탭하여 오늘의 안내 듣기',
    voiceOffSub: '탭하여 음성 가이드 켜기',
    meetupTitle: '동행 모임',
    meetupSub: '개의 로컬 투어 참여 가능',
    tripsTitle: '내 일정',
    tripsSub: '개의 등록된 장소 · 경로 보기',

    menuLang: '언어 팩 설정',
    menuHistory: '방문 기록',
    menuVolume: '음량 설정',
    logout: '로그아웃',
    installBtn: '팩 설치',
    installedTag: '설치됨',
    inUseTag: '사용 중',
    downloading: '설치 중...',
    confirmSwitchTitle: '언어 변경 확인',
    confirmInstallTitle: '언어 팩 설치 및 변경',
    confirmSwitchMsg: (name) =>
      `앱 전체 화면과 음성 가이드를 "${name}"(으)로 변경하시겠습니까?`,
    confirmInstallMsg: (name, size) =>
      `"${name}" 언어 팩(${size})을 다운로드하고 전체 화면과 음성 가이드를 한국어로 변경하시겠습니까?`,
    confirmBtn: '변경하기',
    confirmInstallBtn: '설치 후 변경',
    updateDoneTitle: '언어 업데이트 완료',
    updateDoneMsg: (name) =>
      `"${name}"(으)로 업데이트가 완료되었습니다. 전체 화면과 음성 가이드가 적용되었습니다!`,
    voiceReadyTest: '언어 업데이트가 완료되었습니다. 음성 가이드가 한국어로 설정되었습니다.',
    weatherSpeechPrefix: '현재 위치는 ',
    tempUnit: '도입니다.',

    searchPlaceholder: '명소 및 맛집 검색...',
    catSpot: '명소',
    catFood: '맛집',
    catEvent: '이벤트',
    skipBtn: '건너뛰기',
    likeBtn: '선호 추가',
    reshuffleBtn: '새로고침',
    travelerNote: '여행자 노트',
    stopsCountUnit: '개 장소',
    endRouteBtn: '경로 종료',
    reviewsUnit: '개 리뷰',
    indoorTag: '실내',
    outdoorTag: '야외',

    busScreenTitle: '실시간 버스',
    busInputPlaceholder: '노선 번호 입력 (예: 307, 藍1, 紅30)',
    busQueryBtn: '도착 정보 조회',
    busClearBtn: '지우기',
    busHotRoutes: '인기 버스 노선',
    busDirectionTo: '방면:',
    busStopListTitle: '정류장별 도착 예정 시간',
    busArrivingSoon: '곧 도착',
    busMinsAway: (m) => `약 ${m}분 후`,

    tripsScreenTitle: '내 여행 일정 플래너',
    shareTripBtn: '일정 공유',
    addDayBtn: '일차 추가',
    addStopBtn: '장소 추가',
    viewDayRouteBtn: (d) => `Day ${d} 경로 지도에서 보기`,
    tripEmptyStops: '아직 등록된 장소가 없습니다. 아래에서 추가해 보세요!',
    tripStopModalTitle: '일정 장소 추가',
    tripStopNamePlaceholder: '명소 또는 식당 이름',
    tripStopTimePlaceholder: '예정 시간 (예: 14:30)',
    tripStopNotePlaceholder: '메모 (선택 사항)',

    meetupsScreenTitle: '로컬 여행 동행 모임',
    meetupsSubtitle: '현지 여행자들과 함께 골목과 맛집을 탐험하세요',
    createMeetupBtn: '모임 만들기',
    meetupHostPrefix: '호스트: ',
    meetupSpotsLeft: (n) => `잔여 ${n}석`,
    meetupFull: '마감',
    meetupJoinBtn: '+1 참여하기',
    meetupJoinedBtn: '참여 완료 ✓',
    meetupTimeLabel: '모임 시간',
    meetupPlaceLabel: '모임 장소',
    meetupModalTitle: '새 동행 모임 만들기',
    meetupTitlePlaceholder: '모임 주제',
    meetupPlacePlaceholder: '모임 장소',
    meetupTimePlaceholder: '시간 (예: 16:30)',

    weather: {
      pleasant: {
        title: '온화하고 쾌적함',
        tip: '선선한 바람과 부드러운 햇살 덕분에 강변과 옛 거리를 천천히 산책하기 가장 좋은 날씨입니다.',
        acts: ['강변 산책', '옛 거리 탐방', '야외 플리마켓'],
      },
      hot: {
        title: '무더운 날씨',
        tip: '자외선이 강하고 덥습니다. 수분을 충분히 섭취하고 한낮에는 시원한 실내 전시관 일정을 추천합니다.',
        acts: ['미술관・박물관', '실내 전망대', '빙수 디저트'],
      },
      drizzle: {
        title: '보슬비 내림',
        tip: '선선한 공기와 함께 가벼운 비가 내립니다. 작은 우산을 챙겨 아케이드나 감성 카페를 즐겨보세요.',
        acts: ['아케이드 산책', '문화창의공원', '로컬 카페'],
      },
      heavyRain: {
        title: '강한 비',
        tip: '비가 많이 내리고 노면이 미끄럽습니다. 대중교통으로 바로 연결되는 실내 전시와 따뜻한 음식을 추천합니다.',
        acts: ['실내 전시', '백화점 미식 투어', '따뜻한 국수'],
      },
    },
  },
};

export async function speakSiriStyle(
  text,
  { language = 'zh-TW', volume = 0.85, onDone, onStopped } = {}
) {
  if (!text || volume <= 0) return;
  Speech.stop();

  let selectedVoiceId;
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const langPrefix = language.split('-')[0].toLowerCase();
    const matched = voices.filter((v) =>
      (v.language || '').toLowerCase().startsWith(langPrefix)
    );
    const enhanced = matched.find(
      (v) =>
        v.quality === Speech.VoiceQuality?.Enhanced ||
        /enhanced|premium|neural|natural|siri|meijia|tingting|kyoko|yuna|samantha/i.test(
          `${v.name} ${v.identifier}`
        )
    );
    if (enhanced) {
      selectedVoiceId = enhanced.identifier;
    } else if (matched[0]) {
      selectedVoiceId = matched[0].identifier;
    }
  } catch (_) {}

  const naturalText = text.replace(/。/g, '。 ').replace(/，/g, '， ');

  Speech.speak(naturalText, {
    language,
    voice: selectedVoiceId,
    pitch: 0.94,
    rate: 0.86,
    volume,
    onDone,
    onStopped,
  });
}

const DEFAULT_TRIPS = [
  {
    day: 1,
    subtitle: 'Day 1',
    stops: [],
  },
];

let globalState = {
  userProfile: null,
  demoMode: false,
  language: 'zh-TW',
  installedLanguages: ['zh-TW'],
  voiceVolume: 0.85,
  voiceEnabled: true,
  visitHistory: [],
  userPrefs: {},
  swipeCount: 0,
  events: [],
  tripTitle: '我的行程規劃',
  tripDays: DEFAULT_TRIPS,
};

let initialized = false;
const listeners = new Set();
let syncTimer = null;

function scheduleCloudKnnSync() {
  const profile = globalState.userProfile;
  const sub = profile?.google_sub;
  const userKey = profile?.user_key || profile?.id;
  if (!sub && !userKey) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    fetch(`${BACKEND_BASE_URL}/api/user/knn-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        google_sub: sub || undefined,
        user_key: userKey || undefined,
        knn_prefs: globalState.userPrefs,
        swipe_count: globalState.swipeCount,
        visit_history: globalState.visitHistory,
      }),
    }).catch(() => {});
  }, 1500);
}

function emitChange() {
  listeners.forEach((fn) => fn({ ...globalState }));
  const { events, demoMode, ...persistPayload } = globalState;
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(persistPayload)).catch(() => {});
}

function updateGlobalState(partialOrUpdater) {
  const patch =
    typeof partialOrUpdater === 'function'
      ? partialOrUpdater(globalState)
      : partialOrUpdater;
  globalState = { ...globalState, ...patch };
  emitChange();
}

function ensureHydrated() {
  if (initialized) return;
  initialized = true;
  AsyncStorage.getItem(STORAGE_KEY)
    .then((raw) => {
      if (!raw) return;
      const parsed = JSON.parse(raw);
      globalState = {
        ...globalState,
        ...(parsed.userProfile ? { userProfile: parsed.userProfile } : {}),
        ...(parsed.language ? { language: parsed.language } : {}),
        ...(Array.isArray(parsed.installedLanguages)
          ? { installedLanguages: parsed.installedLanguages }
          : {}),
        ...(typeof parsed.voiceVolume === 'number' ? { voiceVolume: parsed.voiceVolume } : {}),
        ...(typeof parsed.voiceEnabled === 'boolean' ? { voiceEnabled: parsed.voiceEnabled } : {}),
        ...(Array.isArray(parsed.visitHistory) ? { visitHistory: parsed.visitHistory } : {}),
        ...(parsed.userPrefs ? { userPrefs: parsed.userPrefs } : {}),
        ...(typeof parsed.swipeCount === 'number' ? { swipeCount: parsed.swipeCount } : {}),
        ...(parsed.tripTitle ? { tripTitle: parsed.tripTitle } : {}),
        ...(Array.isArray(parsed.tripDays) && parsed.tripDays.length > 0
          ? { tripDays: parsed.tripDays }
          : {}),
      };
      listeners.forEach((fn) => fn({ ...globalState }));
    })
    .catch(() => {});
}

export function AppStoreProvider({ children }) {
  return <>{children}</>;
}

export function useAppStore() {
  const [snap, setSnap] = useState(() => {
    ensureHydrated();
    return globalState;
  });

  useEffect(() => {
    ensureHydrated();
    const handler = (next) => setSnap(next);
    listeners.add(handler);
    return () => listeners.delete(handler);
  }, []);

  const setUserProfile = useCallback(
    (userProfile) => updateGlobalState({ userProfile }),
    []
  );

  // 切換或登入帳號時，以雲端帳號資料為準，不疊加前一個帳號的本地 KNN / 歷史紀錄
  const hydrateUserKnnFromCloud = useCallback((cloudData) => {
    updateGlobalState(() => ({
      userPrefs:
        cloudData?.knn_prefs && typeof cloudData.knn_prefs === 'object'
          ? { ...cloudData.knn_prefs }
          : {},
      swipeCount:
        typeof cloudData?.swipe_count === 'number' ? cloudData.swipe_count : 0,
      visitHistory: Array.isArray(cloudData?.visit_history)
        ? cloudData.visit_history
        : [],
    }));
  }, []);

  const setDemoMode = useCallback((demoMode) => updateGlobalState({ demoMode: Boolean(demoMode) }), []);
  const toggleDemoMode = useCallback(() => {
    let nextValue = false;
    updateGlobalState((prev) => {
      nextValue = !prev.demoMode;
      return { demoMode: nextValue };
    });
    return nextValue;
  }, []);

  const setLanguage = useCallback((language) => updateGlobalState({ language }), []);
  const installLanguagePack = useCallback((langCode) => {
    updateGlobalState((prev) => ({
      installedLanguages: prev.installedLanguages.includes(langCode)
        ? prev.installedLanguages
        : [...prev.installedLanguages, langCode],
      language: langCode,
    }));
  }, []);

  const setVoiceVolume = useCallback((voiceVolume) => updateGlobalState({ voiceVolume }), []);
  const setVoiceEnabled = useCallback((voiceEnabled) => updateGlobalState({ voiceEnabled }), []);
  const setEvents = useCallback((events) => updateGlobalState({ events }), []);
  const setTripTitle = useCallback((tripTitle) => updateGlobalState({ tripTitle }), []);

  // 登出時一併清空個人 KNN 偏好、滑卡次數與歷史紀錄，避免下一位登入者看到殘留資料
  const logoutUser = useCallback(async () => {
    if (syncTimer) clearTimeout(syncTimer);
    globalState = {
      ...globalState,
      userProfile: null,
      userPrefs: {},
      swipeCount: 0,
      visitHistory: [],
    };
    listeners.forEach((fn) => fn({ ...globalState }));
    const { events, demoMode, ...persistPayload } = globalState;
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(persistPayload));
    } catch (_) {}
  }, []);

  const addStopToTripDay = useCallback((dayNumber, stopObj) => {
    if (!stopObj || !Number.isFinite(Number(stopObj.lat)) || !Number.isFinite(Number(stopObj.lng))) {
      return;
    }
    const newStop = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: stopObj.name || stopObj.title || '未命名地點',
      lat: Number(stopObj.lat),
      lng: Number(stopObj.lng),
      timeSlot: stopObj.timeSlot || '14:00',
      score: String(stopObj.googleRating || stopObj.score || '4.5'),
      tag: stopObj.category || '地圖加入',
      note: stopObj.note || stopObj.fullAddress || stopObj.location || '',
    };
    updateGlobalState((prev) => {
      const exists = prev.tripDays.some((d) => d.day === dayNumber);
      if (!exists) {
        return {
          tripDays: [
            ...prev.tripDays,
            { day: dayNumber, subtitle: `Day ${dayNumber}`, stops: [newStop] },
          ].sort((a, b) => a.day - b.day),
        };
      }
      return {
        tripDays: prev.tripDays.map((d) =>
          d.day === dayNumber ? { ...d, stops: [...(d.stops || []), newStop] } : d
        ),
      };
    });
  }, []);

  const setTripDays = useCallback((updater) => {
    updateGlobalState((prev) => ({
      tripDays: typeof updater === 'function' ? updater(prev.tripDays) : updater,
    }));
  }, []);

  const addHistory = useCallback((entry) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    updateGlobalState((prev) => ({
      visitHistory: [
        {
          id: `h-${Date.now()}`,
          title: entry.title,
          category: entry.category || '景點',
          time: timeStr,
        },
        ...prev.visitHistory.filter((item) => item.title !== entry.title).slice(0, 29),
      ],
    }));
    scheduleCloudKnnSync();
  }, []);

  const clearHistory = useCallback(() => {
    updateGlobalState({ visitHistory: [] });
    scheduleCloudKnnSync();
  }, []);

  const recordSwipePreference = useCallback((tags, category, direction) => {
    const delta = direction === 'right' ? 1.5 : -1.0;
    const cat = category === 'food' ? 'food' : 'spot';
    updateGlobalState((prev) => {
      const nextPrefs = { ...prev.userPrefs };
      (tags || []).forEach((tag) => {
        const scopedKey = `${cat}::${tag}`;
        nextPrefs[scopedKey] = (Number(nextPrefs[scopedKey]) || 0) + delta;
      });
      const countKey = `meta::count:${cat}`;
      nextPrefs[countKey] = (Number(nextPrefs[countKey]) || 0) + 1;
      return {
        userPrefs: nextPrefs,
        swipeCount: prev.swipeCount + 1,
      };
    });
    scheduleCloudKnnSync();
  }, []);

  return {
    ...snap,
    t: I18N_DICT[snap.language] || I18N_DICT['zh-TW'],
    setUserProfile,
    logoutUser,
    clearUserProfile: logoutUser,
    addStopToTripDay,
    hydrateUserKnnFromCloud,
    setDemoMode,
    toggleDemoMode,
    setLanguage,
    installLanguagePack,
    setVoiceVolume,
    setVoiceEnabled,
    addHistory,
    clearHistory,
    recordSwipePreference,
    setEvents,
    setTripTitle,
    setTripDays,
  };
}