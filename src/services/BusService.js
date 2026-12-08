/**
 * BusService - 雙北（及台南 GPS 實測）公車動態與站牌查詢
 * 內建請求排隊限速、429 自動退避重試、站牌/附近站點/即時車位快取、以及凌晨 TEST 模擬車位
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE } from '../config';
import { calcDistanceKm } from '../utils/geo';

const ROUTES_KEY = '@taipei/bus_routes_v1';
const ROUTES_TTL = 12 * 3600 * 1000;

const TDX_CLIENT_ID = 'S11255032-8872eaaa-4683-4455';
const TDX_CLIENT_SECRET = 'd326d04e-c017-494d-bb7b-cea593b68eba';

let tdxTokenCache = null;
let tdxTokenExp = 0;
let tokenPromise = null;

const liveBusMemCache = new Map();
const routeStopsMemCache = new Map();
const nearbyArrivalsCache = new Map();
const nearbyStopsCache = new Map();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const normRoute = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();

// 全域 TDX 排隊器：每次請求間隔至少 350ms，降低撞上 TDX 429 頻率限制的機率
let tdxQueue = Promise.resolve();
let lastTdxCallAt = 0;
function enqueueTdx(task) {
  const run = tdxQueue.then(async () => {
    const wait = Math.max(0, 350 - (Date.now() - lastTdxCallAt));
    if (wait > 0) await sleep(wait);
    lastTdxCallAt = Date.now();
    return task();
  });
  tdxQueue = run.catch(() => {});
  return run;
}

async function getTdxToken() {
  if (tdxTokenCache && Date.now() < tdxTokenExp) return tdxTokenCache;
  if (tokenPromise) return tokenPromise;

  tokenPromise = (async () => {
    try {
      const r = await fetch(
        'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `grant_type=client_credentials&client_id=${encodeURIComponent(
            TDX_CLIENT_ID
          )}&client_secret=${encodeURIComponent(TDX_CLIENT_SECRET)}`,
        }
      );
      if (!r.ok) throw new Error(`TDX Token failed (${r.status})`);
      const d = await r.json();
      tdxTokenCache = d.access_token;
      tdxTokenExp = Date.now() + ((d.expires_in || 3600) - 300) * 1000;
      return tdxTokenCache;
    } finally {
      tokenPromise = null;
    }
  })();

  return tokenPromise;
}

async function fetchTdxJson(url, headers) {
  const delays = [1000, 2000, 3200];
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      const res = await enqueueTdx(() => fetch(url, { headers }));
      if (res.ok) {
        const data = await res.json().catch(() => []);
        return Array.isArray(data) ? data : [];
      }
      if ((res.status === 429 || res.status >= 500) && attempt < delays.length) {
        await sleep(delays[attempt]);
        continue;
      }
      return [];
    } catch (_) {
      if (attempt < delays.length) {
        await sleep(delays[attempt]);
        continue;
      }
      return [];
    }
  }
  return [];
}

async function getJson(path, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, { signal: ctrl.signal });
    let json = null;
    try {
      json = await res.json();
    } catch (_) {}
    if (!res.ok || !json?.success) {
      throw new Error(json?.message || `Request failed (${res.status})`);
    }
    return json;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('The server took too long to answer. Try again.');
    if (e instanceof TypeError) throw new Error('Cannot reach the server. Check your connection.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

function formatEtaLabel(stopStatus, estimateTime) {
  if (stopStatus === 0 && typeof estimateTime === 'number') {
    return estimateTime <= 60 ? '即將進站' : `${Math.round(estimateTime / 60)} 分鐘`;
  }
  if (stopStatus === 2) return '交管不停靠';
  if (stopStatus === 3) return '末班已過';
  if (stopStatus === 4) return '今日未營運';
  return '尚未發車';
}

function pickBestMatchedRouteNorm(items, targetNorm) {
  const names = new Set();
  for (const item of items) {
    const n = normRoute(item?.RouteName?.Zh_tw);
    if (n) names.add(n);
  }
  if (names.has(targetNorm)) return targetNorm;
  const candidates = Array.from(names)
    .filter((n) => n.startsWith(targetNorm) || n.includes(targetNorm))
    .sort((a, b) => a.length - b.length);
  return candidates[0] || targetNorm;
}

const BusService = {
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
      const json = await getJson('/api/bus/routes', 20000);
      const normalized = (Array.isArray(json.data) ? json.data : []).map((r) => ({
        city: r.city || r.c || 'Taipei',
        name: r.name || r.n || '',
        from: r.from || r.f || '',
        to: r.to || r.t || '',
      }));
      AsyncStorage.setItem(ROUTES_KEY, JSON.stringify({ at: Date.now(), data: normalized })).catch(
        () => {}
      );
      return { routes: normalized, fromCache: false };
    } catch (e) {
      if (cached?.data?.length) return { routes: cached.data, fromCache: true };
      throw e;
    }
  },

  async getLiveCrossCity(routeName) {
    const clean = String(routeName || '').trim();
    if (!clean) return [];

    if (clean.toUpperCase() === 'TEST') {
      const jitter = (Math.random() - 0.5) * 0.0008;
      return [
        { id: 'EAL-0307', lat: 25.0468 + jitter, lng: 121.5155, d: 0, azimuth: 90, speed: 28 },
        { id: 'EAL-0308', lat: 25.0465, lng: 121.5212 + jitter, d: 0, azimuth: 85, speed: 22 },
        { id: 'KKB-1688', lat: 25.0488 - jitter, lng: 121.5186, d: 1, azimuth: 270, speed: 30 },
      ];
    }

    const targetNorm = normRoute(clean);
    const cachedLive = liveBusMemCache.get(targetNorm);
    if (cachedLive && Date.now() - cachedLive.at < 10 * 1000) {
      return cachedLive.data;
    }

    try {
      const token = await getTdxToken();
      const headers = { Authorization: `Bearer ${token}` };

      const allRaw = [];
      for (const city of ['Taipei', 'NewTaipei']) {
        const list = await fetchTdxJson(
          `https://tdx.transportdata.tw/api/basic/v2/Bus/RealTimeByFrequency/City/${city}/${encodeURIComponent(
            clean
          )}?$format=JSON`,
          headers
        );
        allRaw.push(...list);
      }

      const matchedNorm = pickBestMatchedRouteNorm(allRaw, targetNorm);
      const seen = new Set();
      const buses = [];
      for (const b of allRaw) {
        if (normRoute(b.RouteName?.Zh_tw) !== matchedNorm) continue;
        const lat = Number(b.BusPosition?.PositionLat);
        const lng = Number(b.BusPosition?.PositionLon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
        const plate = b.PlateNumb || '';
        const dir = Number(b.Direction || 0);
        const key = `${plate}-${dir}`;
        if (plate && seen.has(key)) continue;
        if (plate) seen.add(key);
        buses.push({
          id: plate,
          lat,
          lng,
          d: dir,
          azimuth: Number(b.Azimuth || 0),
          speed: Number(b.Speed || 0),
        });
      }
      if (buses.length > 0) {
        liveBusMemCache.set(targetNorm, { at: Date.now(), data: buses });
      }
      return buses;
    } catch (_) {
      return cachedLive?.data || [];
    }
  },

  async getStopsWithEtaCrossCity(routeName) {
    const clean = String(routeName || '').trim();
    if (!clean) return [];

    if (clean.toUpperCase() === 'TEST') {
      return [
        { uid: 't1', name: '臺北車站(忠孝)', lat: 25.0462, lng: 121.5171, d: 0, seq: 1, eta: '即將進站' },
        { uid: 't2', name: '行政院', lat: 25.0462, lng: 121.5205, d: 0, seq: 2, eta: '3 分鐘' },
        { uid: 't3', name: '捷運善導寺站', lat: 25.0448, lng: 121.5236, d: 0, seq: 3, eta: '6 分鐘' },
        { uid: 't4', name: '臺北車站(鄭州)', lat: 25.0493, lng: 121.5162, d: 1, seq: 1, eta: '2 分鐘' },
      ];
    }

    const targetNorm = normRoute(clean);
    let cachedEntry = routeStopsMemCache.get(targetNorm);

    try {
      const token = await getTdxToken();
      const headers = { Authorization: `Bearer ${token}` };

      if (!cachedEntry || Date.now() - cachedEntry.at >= 30 * 60 * 1000) {
        const taggedRoutes = [];
        for (const city of ['Taipei', 'NewTaipei']) {
          const arr = await fetchTdxJson(
            `https://tdx.transportdata.tw/api/basic/v2/Bus/StopOfRoute/City/${city}/${encodeURIComponent(
              clean
            )}?$format=JSON`,
            headers
          );
          arr.forEach((r) => taggedRoutes.push({ city, routeObj: r }));
        }

        const matchedNorm = pickBestMatchedRouteNorm(
          taggedRoutes.map((x) => x.routeObj),
          targetNorm
        );

        const seenStops = new Set();
        const matchedCities = new Set();
        const baseStops = [];
        for (const { city, routeObj } of taggedRoutes) {
          if (normRoute(routeObj.RouteName?.Zh_tw) !== matchedNorm) continue;
          matchedCities.add(city);
          const dir = Number(routeObj.Direction || 0);
          for (const s of routeObj.Stops || []) {
            const lat = Number(s.StopPosition?.PositionLat);
            const lng = Number(s.StopPosition?.PositionLon);
            const name = s.StopName?.Zh_tw || '';
            if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
            const uidKey = `${s.StopUID || name}-${dir}`;
            if (seenStops.has(uidKey)) continue;
            seenStops.add(uidKey);
            baseStops.push({
              uid: s.StopUID || uidKey,
              uidKey,
              name,
              lat,
              lng,
              d: dir,
              seq: Number(s.StopSequence || 0),
            });
          }
        }

        if (baseStops.length > 0) {
          cachedEntry = {
            at: Date.now(),
            stops: baseStops,
            cities: Array.from(matchedCities),
            matchedNorm,
          };
          routeStopsMemCache.set(targetNorm, cachedEntry);
        }
      }

      if (!cachedEntry?.stops?.length) return [];

      const etaMap = new Map();
      for (const city of cachedEntry.cities) {
        const arr = await fetchTdxJson(
          `https://tdx.transportdata.tw/api/basic/v2/Bus/EstimatedTimeOfArrival/City/${city}/${encodeURIComponent(
            clean
          )}?$format=JSON`,
          headers
        );
        for (const e of arr) {
          if (normRoute(e.RouteName?.Zh_tw) !== cachedEntry.matchedNorm) continue;
          const key = `${e.StopUID || e.StopName?.Zh_tw}-${e.Direction ?? 0}`;
          const etaText = formatEtaLabel(e.StopStatus, e.EstimateTime);
          if (!etaMap.has(key)) etaMap.set(key, etaText);
        }
      }

      return cachedEntry.stops.map((s) => ({
        ...s,
        eta: etaMap.get(s.uidKey) || '尚未發車',
      }));
    } catch (_) {
      return cachedEntry?.stops
        ? cachedEntry.stops.map((s) => ({ ...s, eta: '暫時無法更新' }))
        : [];
    }
  },

  async getNearbyStops(lat, lng, radiusM = 500, limit = 15) {
    const cacheKey = `${lat.toFixed(3)},${lng.toFixed(3)},${radiusM}`;
    const hit = nearbyStopsCache.get(cacheKey);
    if (hit && Date.now() - hit.at < 60 * 1000) return hit.data;

    try {
      const token = await getTdxToken();
      const headers = { Authorization: `Bearer ${token}` };
      const cities = lat < 24.5 ? ['Tainan'] : ['Taipei', 'NewTaipei'];
      const dLat = radiusM / 111000;
      const dLng = radiusM / 100000;
      const stopFilter =
        `StopPosition/PositionLat ge ${(lat - dLat).toFixed(5)} and ` +
        `StopPosition/PositionLat le ${(lat + dLat).toFixed(5)} and ` +
        `StopPosition/PositionLon ge ${(lng - dLng).toFixed(5)} and ` +
        `StopPosition/PositionLon le ${(lng + dLng).toFixed(5)}`;

      const byName = new Map();
      for (const city of cities) {
        const arr = await fetchTdxJson(
          `https://tdx.transportdata.tw/api/basic/v2/Bus/Stop/City/${city}?$filter=${encodeURIComponent(
            stopFilter
          )}&$top=60&$format=JSON`,
          headers
        );
        for (const s of arr) {
          const sLat = Number(s.StopPosition?.PositionLat);
          const sLng = Number(s.StopPosition?.PositionLon);
          const name = s.StopName?.Zh_tw || '';
          if (!name || !Number.isFinite(sLat) || !Number.isFinite(sLng)) continue;
          const distM = Math.round(
            calcDistanceKm({ from: { latitude: lat, longitude: lng }, to: { lat: sLat, lng: sLng } }) *
              1000
          );
          if (distM > radiusM) continue;
          const prev = byName.get(name);
          if (!prev || distM < prev.distanceMeters) {
            byName.set(name, {
              uid: s.StopUID || name,
              name,
              lat: sLat,
              lng: sLng,
              d: 0,
              distanceMeters: distM,
              eta: `距離約 ${distM} 公尺`,
            });
          }
        }
      }

      const result = Array.from(byName.values())
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
        .slice(0, limit);
      if (result.length > 0) {
        nearbyStopsCache.set(cacheKey, { at: Date.now(), data: result });
      }
      return result;
    } catch (_) {
      return [];
    }
  },

  async getNearbyStopArrivals(city = 'Taipei', lat, lng) {
    const cacheKey = `${city}:${lat.toFixed(3)},${lng.toFixed(3)}`;
    const hit = nearbyArrivalsCache.get(cacheKey);
    if (hit && Date.now() - hit.at < 60 * 1000) return hit.data;

    try {
      const token = await getTdxToken();
      const headers = { Authorization: `Bearer ${token}` };

      const dLat = 0.005;
      const dLng = 0.0055;
      const stopFilter =
        `StopPosition/PositionLat ge ${(lat - dLat).toFixed(5)} and ` +
        `StopPosition/PositionLat le ${(lat + dLat).toFixed(5)} and ` +
        `StopPosition/PositionLon ge ${(lng - dLng).toFixed(5)} and ` +
        `StopPosition/PositionLon le ${(lng + dLng).toFixed(5)}`;

      const stopList = await fetchTdxJson(
        `https://tdx.transportdata.tw/api/basic/v2/Bus/Stop/City/${city}?$filter=${encodeURIComponent(
          stopFilter
        )}&$top=60&$format=JSON`,
        headers
      );
      if (!stopList.length) return null;

      const stopsWithDist = stopList
        .map((s) => {
          const sLat = Number(s.StopPosition?.PositionLat);
          const sLng = Number(s.StopPosition?.PositionLon);
          const stopName = s.StopName?.Zh_tw || '';
          if (!stopName || !Number.isFinite(sLat) || !Number.isFinite(sLng)) return null;
          const distM = Math.round(
            calcDistanceKm({
              from: { latitude: lat, longitude: lng },
              to: { lat: sLat, lng: sLng },
            }) * 1000
          );
          return {
            stopUID: s.StopUID,
            stopID: s.StopID,
            stopName,
            lat: sLat,
            lng: sLng,
            distanceMeters: distM,
          };
        })
        .filter((s) => s && s.distanceMeters <= 600)
        .sort((a, b) => a.distanceMeters - b.distanceMeters);

      const nearestStop = stopsWithDist[0];
      if (!nearestStop) return null;

      const safeName = nearestStop.stopName.replace(/'/g, "''");
      const etaFilter = `StopName/Zh_tw eq '${safeName}'`;
      const etaList = await fetchTdxJson(
        `https://tdx.transportdata.tw/api/basic/v2/Bus/EstimatedTimeOfArrival/City/${city}?$filter=${encodeURIComponent(
          etaFilter
        )}&$top=30&$format=JSON`,
        headers
      );

      const routeMap = new Map();
      etaList.forEach((item) => {
        const rName = item.RouteName?.Zh_tw;
        if (!rName) return;
        const sec = typeof item.EstimateTime === 'number' ? item.EstimateTime : null;
        const status = item.StopStatus;

        const etaLabel = formatEtaLabel(status, sec);
        const sortSec = status === 0 && sec !== null ? sec : 999999;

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

      const result = {
        stopName: nearestStop.stopName,
        distanceMeters: nearestStop.distanceMeters,
        lat: nearestStop.lat,
        lng: nearestStop.lng,
        routes,
      };
      nearbyArrivalsCache.set(cacheKey, { at: Date.now(), data: result });
      return result;
    } catch (err) {
      console.warn('[BusService] getNearbyStopArrivals error:', err?.message || err);
      return null;
    }
  },
};

export default BusService;