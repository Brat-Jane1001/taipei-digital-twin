/**
 * BusService - 公車路線、最近站牌與即時位置
 *
 * - getRoutes(): 從後端快取雙北完整路線清單
 * - live(city, route): 查詢特定公車路線全部線上車輛（MapScreen 每 15 秒刷新）
 * - getNearbyStopArrivals(city, lat, lng): 根據使用者當前 GPS 找出距離最近的上車站牌與經過路線即時到站分鐘數
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE } from '../config';
import { calcDistanceKm } from '../utils/geo';

const ROUTES_KEY = '@taipei/bus_routes_v1';
const ROUTES_TTL = 12 * 3600 * 1000;

const TDX_CLIENT_ID     = 'S11255032-8872eaaa-4683-4455';
const TDX_CLIENT_SECRET = 'd326d04e-c017-494d-bb7b-cea593b68eba';

let tdxTokenCache = null;
let tdxTokenExp   = 0;

async function getTdxToken() {
  if (tdxTokenCache && Date.now() < tdxTokenExp) return tdxTokenCache;
  const r = await fetch(
    '[https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token](https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token)',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=client_credentials&client_id=${TDX_CLIENT_ID}&client_secret=${TDX_CLIENT_SECRET}`,
    }
  );
  const d = await r.json();
  tdxTokenCache = d.access_token;
  tdxTokenExp   = Date.now() + ((d.expires_in || 3600) - 300) * 1000;
  return tdxTokenCache;
}

async function getJson(path, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, { signal: ctrl.signal });
    let json = null;
    try { json = await res.json(); } catch (_) {}
    if (!res.ok || !json?.success) throw new Error(json?.message || `Request failed (${res.status})`);
    return json;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('The server took too long to answer. Try again.');
    if (e instanceof TypeError) throw new Error('Cannot reach the server. Check your connection.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

const BusService = {
  /** @returns {Promise<{routes: Array, fromCache: boolean}>} */
  async getRoutes() {
    let cached = null;
    try {
      const raw = await AsyncStorage.getItem(ROUTES_KEY);
      if (raw) cached = JSON.parse(raw);
    } catch (_) {}

    if (cached?.data?.length && Date.now() - cached.at < ROUTES_TTL) {
      return { routes: cached.data, fromCache: true };
    }
    try {
      const json = await getJson('/api/bus/routes', 30000);
      AsyncStorage.setItem(ROUTES_KEY, JSON.stringify({ at: Date.now(), data: json.data })).catch(() => {});
      return { routes: json.data, fromCache: false };
    } catch (e) {
      if (cached?.data?.length) return { routes: cached.data, fromCache: true };
      throw e;
    }
  },

  /** @returns {Promise<{buses: Array, fetchedAt: string, ttl: number, stale: boolean}>} */
  async live(city, route) {
    const json = await getJson(
      `/api/bus/live?city=${encodeURIComponent(city)}&route=${encodeURIComponent(route)}`
    );
    return {
      buses: json.data.buses,
      fetchedAt: json.data.fetched_at,
      ttl: json.data.ttl,
      stale: json.data.stale,
    };
  },

  /**
   * 根據使用者當前 GPS 座標，透過 TDX 查詢方圓 500 公尺內「最近上車站牌」及「經過該站牌的即時到站公車路線」
   */
  async getNearbyStopArrivals(city = 'Taipei', lat, lng) {
    const token = await getTdxToken();
    const headers = { Authorization: `Bearer ${token}` };

    // 1. 取得方圓 500 公尺內站牌
    const stopRes = await fetch(
      `[https://tdx.transportdata.tw/api/basic/V3/Map/Bus/Network/Stop/City/$](https://tdx.transportdata.tw/api/basic/V3/Map/Bus/Network/Stop/City/$){city}/Nearby/${lng}/${lat}/500?$format=JSON`,
      { headers }
    );
    const stopGeo = await stopRes.json();
    const features = stopGeo?.features || [];
    if (!features.length) return null;

    // 計算每個站牌與使用者的真實距離並挑出最近站牌
    const stopsWithDist = features
      .map((f) => {
        const p = f.properties || {};
        const [sLng, sLat] = f.geometry?.coordinates || [0, 0];
        const distM = Math.round(
          calcDistanceKm({ from: { latitude: lat, longitude: lng }, to: { lat: sLat, lng: sLng } }) * 1000
        );
        return {
          stopUID: p.StopUID,
          stopID: p.StopID,
          stopName: p.StopName?.Zh_tw || '',
          lat: sLat,
          lng: sLng,
          distanceMeters: distM,
        };
      })
      .filter((s) => s.stopName)
      .sort((a, b) => a.distanceMeters - b.distanceMeters);

    const nearestStop = stopsWithDist[0];
    if (!nearestStop) return null;

    // 2. 查詢經過同名站牌的 TDX 即時預估到站時間（EstimatedTimeOfArrival）
    const safeName = nearestStop.stopName.replace(/'/g, "''");
    const etaUrl =
      `[https://tdx.transportdata.tw/api/basic/v2/Bus/EstimatedTimeOfArrival/City/$](https://tdx.transportdata.tw/api/basic/v2/Bus/EstimatedTimeOfArrival/City/$){city}` +
      `?$filter=StopName/Zh_tw eq '${encodeURIComponent(safeName)}'&$top=30&$format=JSON`;
    const etaRes = await fetch(etaUrl, { headers });
    const etaList = await etaRes.json();

    const routeMap = new Map();
    (Array.isArray(etaList) ? etaList : []).forEach((item) => {
      const rName = item.RouteName?.Zh_tw;
      if (!rName) return;
      const sec = typeof item.EstimateTime === 'number' ? item.EstimateTime : null;
      const status = item.StopStatus; // 0:正常, 1:尚未發車, 2:交管不停靠, 3:末班車已過, 4:今日未營運

      let etaLabel = '尚未發車';
      let sortSec = 999999;
      if (status === 0 && sec !== null) {
        sortSec = sec;
        etaLabel = sec <= 60 ? '即將進站' : `${Math.round(sec / 60)} 分鐘`;
      } else if (status === 3) {
        etaLabel = '末班已過';
      } else if (status === 4) {
        etaLabel = '今日未營運';
      }

      const prev = routeMap.get(rName);
      if (!prev || sortSec < prev.sortSec) {
        routeMap.set(rName, {
          routeName: rName,
          direction: item.Direction === 1 ? '返程' : '去程',
          etaLabel,
          sortSec,
        });
      }
    });

    const routes = Array.from(routeMap.values())
      .sort((a, b) => a.sortSec - b.sortSec)
      .slice(0, 12);

    return {
      stopName: nearestStop.stopName,
      distanceMeters: nearestStop.distanceMeters,
      lat: nearestStop.lat,
      lng: nearestStop.lng,
      routes,
    };
  },
};

export default BusService;