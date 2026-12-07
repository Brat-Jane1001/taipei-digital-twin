/**
 * src/store/appStore.js
<<<<<<< Updated upstream
 * 全域狀態管理（含語言安裝包、全 App 多語系字典、Siri 調校語音引擎、行程持久化）
=======
 * 全域狀態管理（登入使用者資料、Demo 模式、語系與語音包、KNN 偏好同步、行程規劃、導航狀態）
>>>>>>> Stashed changes
 */

import React, { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';

<<<<<<< Updated upstream
const STORAGE_KEY = '@taipei_digital_twin_state_v5';
=======
const STORAGE_KEY = '@taipei_digital_twin_state_v1';
export const BACKEND_BASE_URL = 'https://tpdgt.onrender.com';

export const DEMO_TAIPEI_STATION = {
  latitude: 25.0478,
  longitude: 121.517,
  label: '台北車站（Demo 模式）',
};
>>>>>>> Stashed changes

export const LANGUAGE_PACKS = [
  {
    code: 'zh-TW',
    nativeName: '繁體中文（台灣）',
    englishName: 'Traditional Chinese',
    region: '台灣預設語系',
    size: '內建',
    builtIn: true,
  },
  {
    code: 'en-US',
    nativeName: 'English (US)',
    englishName: 'American English',
    region: '英語介面與自然語音包',
    size: '14.2 MB',
    builtIn: false,
  },
  {
    code: 'ja-JP',
    nativeName: '日本語',
    englishName: 'Japanese',
    region: '日語介面與自然語音包',
    size: '16.8 MB',
    builtIn: false,
  },
  {
    code: 'ko-KR',
    nativeName: '한국어',
    englishName: 'Korean',
    region: '韓語介面與自然語音包',
    size: '15.4 MB',
    builtIn: false,
  },
];

export const I18N_DICT = {
  'zh-TW': {
    // 共用
    backBtn: '返回',
    cancelBtn: '取消',
    saveBtn: '儲存',
    okBtn: '知道了',
    navBtn: '導航',
    addToTripBtn: '＋加入行程',

    // 首頁 HomeScreen
    greeting: '早安',
    explorerRole: '探索者',
<<<<<<< Updated upstream
    cityBadge: '今日天氣生活提案 · 台北市',
=======
    cityBadge: '即時天氣與城市建議',
>>>>>>> Stashed changes
    suitablePrefix: '適合活動：',
    launchMap: '進入 3D 城市探索地圖',
    busTitle: '公車路線',
    busSub: '即時到站與路線追蹤',
    voiceTitle: '語音導覽',
    voiceOnSub: '點擊播報今日天氣與行程',
    voiceOffSub: '點擊開啟語音導覽',
    meetupTitle: '同好揪團',
    meetupSub: '場在地微旅行開放加入',
    tripsTitle: '我的行程',
    tripsSub: '個已排景點 · 路線預覽',

<<<<<<< Updated upstream
    // 側邊抽屜與語言安裝包
    menuLang: '語言設置',
    menuHistory: '歷史紀錄',
    menuVolume: '音量設置',
    logout: '登出帳戶',
    installBtn: '下載安裝包',
=======
    menuLang: '語言包設定',
    menuHistory: '瀏覽足跡紀錄',
    menuVolume: '語音播報音量',
    logout: '登出帳號',
    installBtn: '下載語言包',
>>>>>>> Stashed changes
    installedTag: '已安裝',
    inUseTag: '使用中',
    downloading: '下載安裝中...',
    confirmSwitchTitle: '切換顯示語言',
    confirmInstallTitle: '下載並安裝語言包',
    confirmSwitchMsg: (name) =>
      `確定要將整個 App 介面與語音導覽切換為「${name}」嗎？`,
    confirmInstallMsg: (name, size) =>
      `需要下載「${name}」離線語言與語音包（${size}），安裝後整個 App 介面與語音導覽將全面更新為該語言，是否繼續？`,
    confirmBtn: '確定切換',
    confirmInstallBtn: '下載並切換',
<<<<<<< Updated upstream
    updateDoneTitle: '語言更新完畢',
    updateDoneMsg: (name) => `已成功更新為「${name}」，全畫面文字與語音導覽皆已同步完成！`,
    voiceReadyTest: '您好，語言更新完畢，台北數位孿生語音導覽已切換為繁體中文。',
    weatherSpeechPrefix: '今日台北',
    tempUnit: '度',

    // 地圖探索 MainExploreScreen
    searchPlaceholder: '搜尋 Google 2500+ 評論景點美食...',
=======
    updateDoneTitle: '語言更新完成',
    updateDoneMsg: (name) =>
      `已成功更新為「${name}」，全站介面與語音導覽皆已切換完成！`,
    voiceReadyTest: '語言更新完成，語音導覽已切換為繁體中文。',
    weatherSpeechPrefix: '您目前所在的',
    tempUnit: '度。',

    searchPlaceholder: '搜尋景點、美食或公車路線 (如 307)...',
>>>>>>> Stashed changes
    catSpot: '景點',
    catFood: '美食',
    catEvent: '活動',
    skipBtn: '略過',
    likeBtn: '加入偏好',
    reshuffleBtn: '重新推薦',
    travelerNote: '旅人筆記',
    stopsCountUnit: '站',
    endRouteBtn: '結束路線',
    reviewsUnit: '則真實評價',
    indoorTag: '室內場館',
    outdoorTag: '戶外漫步',

<<<<<<< Updated upstream
    // 公車動態 BusKeypadScreen
    busScreenTitle: '台北公車即時動態',
=======
    busScreenTitle: '即時公車動態',
>>>>>>> Stashed changes
    busInputPlaceholder: '輸入公車路線（例如：307、藍1、紅30）',
    busQueryBtn: '查詢到站',
    busClearBtn: '清除',
<<<<<<< Updated upstream
    busHotRoutes: '熱門觀光路線快選',
=======
    busHotRoutes: '雙北熱門路線快選',
>>>>>>> Stashed changes
    busDirectionTo: '往',
    busStopListTitle: '沿線站牌預估到站',
    busArrivingSoon: '即將進站',
    busMinsAway: (m) => `約 ${m} 分`,

    // 我的行程 TripsScreen
    tripsScreenTitle: '我的旅遊行程規劃',
    shareTripBtn: '分享行程',
    addDayBtn: '新增天數',
<<<<<<< Updated upstream
    addStopBtn: '新增行程站點',
    viewDayRouteBtn: (d) => `在地圖上查看 Day ${d} 路線`,
    tripEmptyStops: '這一天尚未安排景點，點擊下方新增站點！',
    tripStopModalTitle: '新增行程站點',
    tripStopNamePlaceholder: '景點或餐廳名稱',
    tripStopTimePlaceholder: '預計時間（例如 14:30 下午）',
    tripStopNotePlaceholder: '備註（選填）',

    // 同好揪團 MeetupsScreen
    meetupsScreenTitle: '同好微旅行揪團',
    meetupsSubtitle: '與在地旅人一起探索台北巷弄與美食',
=======
    addStopBtn: '新增行程景點',
    viewDayRouteBtn: (d) => `在地圖檢視 Day ${d} 整日路線`,
    tripEmptyStops: '目前尚未安排任何景點，請點擊下方按鈕或從地圖搜尋直接加入！',
    tripStopModalTitle: '新增行程景點',
    tripStopNamePlaceholder: '景點或餐廳名稱（輸入自動搜尋座標）',
    tripStopTimePlaceholder: '預計時間（例如 14:30）',
    tripStopNotePlaceholder: '備註說明（選填）',

    meetupsScreenTitle: '在地同好揪團',
    meetupsSubtitle: '和志同道合的旅伴一起散步、探店、吃夜市',
>>>>>>> Stashed changes
    createMeetupBtn: '發起揪團',
    meetupHostPrefix: '主揪：',
    meetupSpotsLeft: (n) => `剩 ${n} 個名額`,
    meetupFull: '已額滿',
    meetupJoinBtn: '我要 +1 報名',
    meetupJoinedBtn: '已報名參加 ✓',
    meetupTimeLabel: '集合時間',
    meetupPlaceLabel: '集合地點',
    meetupModalTitle: '發起新的同好揪團',
<<<<<<< Updated upstream
    meetupTitlePlaceholder: '活動主題（例如：大稻埕夕陽攝影團）',
    meetupPlacePlaceholder: '集合地點（例如：捷運北門站 3 號出口）',
    meetupTimePlaceholder: '集合時間（例如：16:30）',

    weather: {
      pleasant: {
        title: '天氣溫和舒適',
        tip: '微風徐徐、陽光剛好不刺眼，最適合放慢腳步感受台北老街與河岸光影，早晚微涼記得帶件薄外套。',
        acts: ['大稻埕河岸散步', '百年街屋巡禮', '戶外創意市集'],
      },
      hot: {
        title: '炎熱高溫',
        tip: '戶外紫外線偏強、體感悶熱，記得隨時補充水分並做好防曬，正午時段建議優先安排冷氣室內行程。',
        acts: ['故宮／美術館看展', '101 室內觀景', '永康街芒果冰消暑'],
      },
      drizzle: {
        title: '細雨綿綿',
        tip: '飄著細雨空氣微涼，帶把折疊傘就能享受不擁擠的台北，適合沿著紅磚騎樓漫步或找間老宅咖啡廳看雨。',
        acts: ['剝皮寮騎樓漫步', '松菸文創逛展', '老宅手沖咖啡'],
      },
      heavyRain: {
        title: '滂沱大雨',
        tip: '雨勢較大且路面濕滑，出門請留意行車與步行安全，建議搭乘捷運直達室內場館。',
        acts: ['捷運直達室內特展', '百貨美食街巡禮', '熱騰騰牛肉麵暖胃'],
=======
    meetupTitlePlaceholder: '活動主題',
    meetupPlacePlaceholder: '集合地點',
    meetupTimePlaceholder: '時間（如 16:30）',

    weather: {
      pleasant: {
        title: '溫和舒適',
        tip: '微風徐徐、陽光柔和，非常適合沿著河岸步道與歷史街區悠閒漫步。',
        acts: ['河岸散步', '老街巡禮', '戶外市集'],
      },
      hot: {
        title: '晴朗偏熱',
        tip: '今日紫外線較強且氣溫偏高，建議隨身補充水分，正午時段優先安排冷氣室內展館。',
        acts: ['美術館看展', '室內觀景台', '冰品甜點'],
      },
      drizzle: {
        title: '微雨涼爽',
        tip: '空氣清新帶點細雨，隨身攜帶摺疊傘，最適合走進騎樓老街或文創咖啡廳。',
        acts: ['騎樓漫步', '文創園區', '老宅咖啡'],
      },
      heavyRain: {
        title: '雨勢較大',
        tip: '路面濕滑且雨勢明顯，建議搭乘大眾運輸直達室內展覽與百貨美食街。',
        acts: ['室內展覽', '百貨美食', '暖胃湯麵'],
>>>>>>> Stashed changes
      },
    },
  },

  'en-US': {
    backBtn: 'Back',
    cancelBtn: 'Cancel',
    saveBtn: 'Save',
    okBtn: 'Got it',
    navBtn: 'Navigate',
    addToTripBtn: '+ Add Trip',

    greeting: 'Good morning',
    explorerRole: 'Explorer',
    cityBadge: 'Daily Weather Guide · Taipei',
    suitablePrefix: 'Recommended: ',
    launchMap: 'Launch 3D City Map',
    busTitle: 'Bus Routes',
    busSub: 'Live arrivals & route tracking',
    voiceTitle: 'Audio Guide',
    voiceOnSub: 'Tap to play today’s Taipei briefing',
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
    voiceReadyTest: 'Language update complete. Taipei Digital Twin audio guide is now set to English.',
    weatherSpeechPrefix: 'Today in Taipei, ',
    tempUnit: ' degrees.',

<<<<<<< Updated upstream
    searchPlaceholder: 'Search top-rated Taipei spots & food...',
=======
    searchPlaceholder: 'Search spots, food or bus (e.g. 307)...',
>>>>>>> Stashed changes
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

    busScreenTitle: 'Taipei Live Bus Tracker',
    busInputPlaceholder: 'Enter route (e.g. 307, Blue 1, Red 30)',
    busQueryBtn: 'Check Arrivals',
    busClearBtn: 'Clear',
    busHotRoutes: 'Popular Sightseeing Routes',
    busDirectionTo: 'To',
    busStopListTitle: 'Upcoming Stops & ETA',
    busArrivingSoon: 'Arriving',
    busMinsAway: (m) => `In ${m} min`,

    tripsScreenTitle: 'My Trip Planner',
    shareTripBtn: 'Share Trip',
    addDayBtn: 'Add Day',
    addStopBtn: 'Add Stop',
    viewDayRouteBtn: (d) => `View Day ${d} Route on Map`,
<<<<<<< Updated upstream
    tripEmptyStops: 'No stops planned yet. Tap below to add a stop!',
=======
    tripEmptyStops: 'No stops planned yet. Tap below or add directly from the map!',
>>>>>>> Stashed changes
    tripStopModalTitle: 'Add Trip Stop',
    tripStopNamePlaceholder: 'Place or restaurant name',
    tripStopTimePlaceholder: 'Time slot (e.g. 14:30 PM)',
    tripStopNotePlaceholder: 'Notes (optional)',

    meetupsScreenTitle: 'Local Travel Meetups',
    meetupsSubtitle: 'Explore Taipei alleys and street food with fellow travelers',
    createMeetupBtn: 'Host Walk',
    meetupHostPrefix: 'Host: ',
    meetupSpotsLeft: (n) => `${n} spots left`,
    meetupFull: 'Full',
    meetupJoinBtn: '+1 Join Walk',
    meetupJoinedBtn: 'Joined ✓',
    meetupTimeLabel: 'Meet Time',
    meetupPlaceLabel: 'Meet Point',
    meetupModalTitle: 'Host a New Meetup',
    meetupTitlePlaceholder: 'Topic (e.g. Dadaocheng Sunset Walk)',
    meetupPlacePlaceholder: 'Meeting point (e.g. MRT Beimen Exit 3)',
    meetupTimePlaceholder: 'Time (e.g. 16:30)',

    weather: {
      pleasant: {
        title: 'Mild & Pleasant',
        tip: 'Gentle breeze and soft sunlight make it ideal for strolling along Dadaocheng riverside and historic streets.',
        acts: ['Dadaocheng Riverside', 'Historic Street Walk', 'Outdoor Market'],
      },
      hot: {
        title: 'Hot & Sunny',
        tip: 'Strong UV rays and warm humidity today. Stay hydrated and prioritize air-conditioned indoor galleries at noon.',
        acts: ['Palace Museum', 'Taipei 101 Observatory', 'Mango Shaved Ice'],
      },
      drizzle: {
        title: 'Light Drizzle',
        tip: 'Cool air with light rain. Bring a compact umbrella and enjoy quiet brick arcades or cozy heritage cafes.',
        acts: ['Bopiliao Arcades', 'Songshan Cultural Park', 'Heritage Cafe'],
      },
      heavyRain: {
        title: 'Heavy Rain',
        tip: 'Wet roads and strong showers. Take the MRT directly to indoor exhibitions and comfort food spots.',
        acts: ['MRT Indoor Exhibits', 'Department Store Dining', 'Hot Beef Noodles'],
      },
    },
  },

  'ja-JP': {
    backBtn: '戻る',
    cancelBtn: 'キャンセル',
    saveBtn: '保存',
    okBtn: '完了',
    navBtn: 'ナビ',
    addToTripBtn: '＋行程追加',

    greeting: 'おはようございます',
    explorerRole: 'エクスプローラー',
    cityBadge: '今日の天気と街歩き提案 · 台北市',
    suitablePrefix: 'おすすめ：',
    launchMap: '3D 都市マップを開く',
    busTitle: 'バス路線',
    busSub: 'リアルタイム運行情報',
    voiceTitle: '音声ガイド',
    voiceOnSub: 'タップして今日の台北案内を再生',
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
    voiceReadyTest: '言語の更新が完了しました。台北デジタルツインの音声ガイドを日本語に切り替えました。',
    weatherSpeechPrefix: '本日の台北は、',
    tempUnit: '度です。',

<<<<<<< Updated upstream
    searchPlaceholder: '高評価の台北スポット・グルメを検索...',
=======
    searchPlaceholder: 'スポット・グルメ・バス番号(307)を検索...',
>>>>>>> Stashed changes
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

    busScreenTitle: '台北バス運行情報',
    busInputPlaceholder: '路線番号を入力（例：307、藍1、紅30）',
    busQueryBtn: '到着時刻を検索',
    busClearBtn: 'クリア',
    busHotRoutes: '人気の観光バス路線',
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
    meetupsSubtitle: '地元の旅行者と一緒に台北の路地やグルメを散策しよう',
    createMeetupBtn: '募集する',
    meetupHostPrefix: '主催：',
    meetupSpotsLeft: (n) => `残り ${n} 名`,
    meetupFull: '満員',
    meetupJoinBtn: '+1 参加する',
    meetupJoinedBtn: '参加予約済 ✓',
    meetupTimeLabel: '集合時間',
    meetupPlaceLabel: '集合場所',
    meetupModalTitle: '新しい街歩きを募集',
    meetupTitlePlaceholder: 'タイトル（例：大稲埕の夕日散歩）',
    meetupPlacePlaceholder: '集合場所（例：MRT北門駅 3番出口）',
    meetupTimePlaceholder: '時間（例：16:30）',

    weather: {
      pleasant: {
        title: '穏やかで快適',
        tip: '心地よい風と柔らかな日差しで、大稲埕のリバーサイドやレトロな街並みの散策に最適です。',
        acts: ['大稲埕リバーサイド', '歴史街屋めぐり', '屋外マーケット'],
      },
      hot: {
        title: '真夏日・高温',
        tip: '日差しが強く蒸し暑い一日です。こまめに水分補給をし、日中は冷房の効いた屋内施設がおすすめです。',
        acts: ['故宮博物院', '台北101展望台', 'マンゴーかき氷'],
      },
      drizzle: {
        title: '小雨模様',
        tip: 'しっとりとした涼しい空気です。折りたたみ傘を持って、赤レンガの騎楼や古民家カフェを楽しみましょう。',
        acts: ['剥皮寮の騎楼散策', '松山文創園区', '古民家カフェ'],
      },
      heavyRain: {
        title: '激しい雨',
        tip: '雨脚が強く足元が滑りやすくなっています。MRTで直結の屋内展示や温かいグルメをお楽しみください。',
        acts: ['MRT直結の屋内展示', 'デパートグルメ', '熱々の牛肉麺'],
      },
    },
  },

  'ko-KR': {
    backBtn: '뒤로',
    cancelBtn: '취소',
    saveBtn: '저장',
    okBtn: '확인',
    navBtn: '길안내',
    addToTripBtn: '+ 일정추가',

    greeting: '좋은 아침입니다',
    explorerRole: '탐험가',
    cityBadge: '오늘의 날씨와 여행 제안 · 타이베이',
    suitablePrefix: '추천 활동: ',
    launchMap: '3D 도시 지도 열기',
    busTitle: '버스 노선',
    busSub: '실시간 도착 및 노선 추적',
    voiceTitle: '음성 가이드',
    voiceOnSub: '탭하여 오늘의 타이베이 안내 듣기',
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
    voiceReadyTest: '언어 업데이트가 완료되었습니다. 타이베이 디지털 트윈 음성 가이드가 한국어로 설정되었습니다.',
    weatherSpeechPrefix: '오늘 타이베이는 ',
    tempUnit: '도입니다.',

<<<<<<< Updated upstream
    searchPlaceholder: '인기 타이베이 명소 및 맛집 검색...',
=======
    searchPlaceholder: '명소, 맛집 또는 버스 번호(307) 검색...',
>>>>>>> Stashed changes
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

    busScreenTitle: '타이베이 실시간 버스',
    busInputPlaceholder: '노선 번호 입력 (예: 307, 藍1, 紅30)',
    busQueryBtn: '도착 정보 조회',
    busClearBtn: '지우기',
    busHotRoutes: '인기 관광 버스 노선',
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
    meetupsSubtitle: '현지 여행자들과 함께 타이베이 골목과 맛집을 탐험하세요',
    createMeetupBtn: '모임 만들기',
    meetupHostPrefix: '호스트: ',
    meetupSpotsLeft: (n) => `잔여 ${n}석`,
    meetupFull: '마감',
    meetupJoinBtn: '+1 참여하기',
    meetupJoinedBtn: '참여 완료 ✓',
    meetupTimeLabel: '모임 시간',
    meetupPlaceLabel: '모임 장소',
    meetupModalTitle: '새 동행 모임 만들기',
    meetupTitlePlaceholder: '모임 주제 (예: 다다오청 노을 산책)',
    meetupPlacePlaceholder: '모임 장소 (예: 베이먼역 3번 출구)',
    meetupTimePlaceholder: '시간 (예: 16:30)',

    weather: {
      pleasant: {
        title: '온화하고 쾌적함',
        tip: '선선한 바람과 부드러운 햇살 덕분에 다다오청 강변과 옛 거리를 천천히 산책하기 가장 좋은 날씨입니다.',
        acts: ['다다오청 강변 산책', '옛 거리 탐방', '야외 플리마켓'],
      },
      hot: {
        title: '무더운 날씨',
        tip: '자외선이 강하고 덥습니다. 수분을 충분히 섭취하고 한낮에는 시원한 실내 전시관 일정을 추천합니다.',
        acts: ['국립고궁박물원', '타이베이 101 전망대', '망고 빙수'],
      },
      drizzle: {
        title: '보슬비 내림',
        tip: '선선한 공기와 함께 가벼운 비가 내립니다. 작은 우산을 챙겨 붉은 벽돌 아케이드나 감성 카페를 즐겨보세요.',
        acts: ['보피랴오 아케이드', '쑹산 문화창의공원', '한옥풍 로컬 카페'],
      },
      heavyRain: {
        title: '강한 비',
        tip: '비가 많이 내리고 노면이 미끄럽습니다. 지하철로 바로 연결되는 실내 전시와 따뜻한 음식을 추천합니다.',
        acts: ['지하철 연결 실내 전시', '백화점 미식 투어', '따뜻한 우육면'],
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
    subtitle: '老城文化與河岸夕陽線',
    stops: [
      {
        id: 'st-101',
        name: '大稻埕迪化街歷史街區',
        lat: 25.0558,
        lng: 121.5096,
        timeSlot: '13:30 下午',
        score: '9.4',
        tag: '免費取消 · 文化首選',
        note: '永樂市場周邊老宅咖啡與百年南北貨巡禮',
        image: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?w=800',
      },
      {
        id: 'st-102',
        name: '寧夏夜市美食街',
        lat: 25.0559,
        lng: 121.5153,
        timeSlot: '17:30 傍晚',
        score: '9.1',
        tag: '高人氣在地美食',
        note: '步行約 9 分鐘可達，建議傍晚六點前抵達',
        image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800',
      },
    ],
  },
];

let globalState = {
  language: 'zh-TW',
  installedLanguages: ['zh-TW'],
  voiceVolume: 0.85,
  voiceEnabled: true,
  visitHistory: [],
  userPrefs: {},
  swipeCount: 0,
  events: [],
  tripTitle: '台北週末微旅行',
  tripDays: DEFAULT_TRIPS,
};

let initialized = false;
const listeners = new Set();
<<<<<<< Updated upstream
=======
let syncTimer = null;

function scheduleCloudKnnSync() {
  const profile = globalState.userProfile;
  const userKey =
    profile?.user_key ||
    (profile?.google_sub ? `google_${profile.google_sub}` : '');
  if (!userKey) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    fetch(`${BACKEND_BASE_URL}/api/user/knn-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_key: userKey,
        knn_prefs: globalState.userPrefs,
        swipe_count: globalState.swipeCount,
        visit_history: globalState.visitHistory,
      }),
    }).catch(() => {});
  }, 1500);
}
>>>>>>> Stashed changes

function emitChange() {
  listeners.forEach((fn) => fn({ ...globalState }));
  const { events, ...persistPayload } = globalState;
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

<<<<<<< Updated upstream
=======
  const setUserProfile = useCallback(
    (userProfile) => updateGlobalState({ userProfile }),
    []
  );

  const logoutUser = useCallback(() => {
    if (syncTimer) clearTimeout(syncTimer);
    updateGlobalState({ userProfile: null });
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  }, []);

  const clearUserProfile = logoutUser;

  const hydrateUserKnnFromCloud = useCallback((cloudData) => {
    updateGlobalState((prev) => {
      const mergedPrefs = { ...(cloudData?.knn_prefs || {}) };
      Object.entries(prev.userPrefs || {}).forEach(([k, v]) => {
        if (mergedPrefs[k] == null) mergedPrefs[k] = v;
      });
      return {
        userPrefs: mergedPrefs,
        swipeCount: Math.max(prev.swipeCount || 0, cloudData?.swipe_count || 0),
        visitHistory:
          Array.isArray(cloudData?.visit_history) && cloudData.visit_history.length > 0
            ? cloudData.visit_history
            : prev.visitHistory,
      };
    });
    scheduleCloudKnnSync();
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

>>>>>>> Stashed changes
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

  const setTripDays = useCallback((updater) => {
    updateGlobalState((prev) => ({
      tripDays: typeof updater === 'function' ? updater(prev.tripDays) : updater,
    }));
  }, []);

  const addStopToTripDay = useCallback((dayNum, place) => {
    if (!place || !Number.isFinite(Number(place.lat)) || !Number.isFinite(Number(place.lng))) {
      return false;
    }
    const targetDay = Number(dayNum) || 1;
    const newStop = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: place.title || place.name || '地圖自選景點',
      lat: Number(place.lat),
      lng: Number(place.lng),
      timeSlot: place.timeSlot || '14:00',
      score: place.score || '9.5',
      tag: place.category || '地圖探索加入',
      note: place.address || place.description || '從 3D 城市地圖加入行程',
    };

    updateGlobalState((prev) => {
      const existsDay = prev.tripDays.some((d) => d.day === targetDay);
      const baseDays = existsDay
        ? prev.tripDays
        : [
            ...prev.tripDays,
            { day: targetDay, subtitle: `Day ${targetDay}`, stops: [] },
          ];
      return {
        tripDays: baseDays.map((d) =>
          d.day === targetDay ? { ...d, stops: [...d.stops, newStop] } : d
        ),
      };
    });
    return true;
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
  }, []);

  const clearHistory = useCallback(() => {
    updateGlobalState({ visitHistory: [] });
  }, []);

  const recordSwipePreference = useCallback((tags, category, direction) => {
    const delta = direction === 'right' ? 1.5 : -1.0;
    updateGlobalState((prev) => {
      const nextPrefs = { ...prev.userPrefs };
      (tags || []).forEach((tag) => {
        nextPrefs[tag] = (nextPrefs[tag] || 0) + delta;
      });
      if (category) {
        const catKey = `cat:${category}`;
        nextPrefs[catKey] = (nextPrefs[catKey] || 0) + delta;
      }
      return {
        userPrefs: nextPrefs,
        swipeCount: prev.swipeCount + 1,
      };
    });
  }, []);

  return {
    ...snap,
    t: I18N_DICT[snap.language] || I18N_DICT['zh-TW'],
<<<<<<< Updated upstream
=======
    setUserProfile,
    logoutUser,
    clearUserProfile,
    hydrateUserKnnFromCloud,
    setDemoMode,
    toggleDemoMode,
>>>>>>> Stashed changes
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
    addStopToTripDay,
  };
}