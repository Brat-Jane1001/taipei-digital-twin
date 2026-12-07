/**
<<<<<<< Updated upstream
 * BusService - 公車路線與即時位置（資料來自你的後端，不直接打 TDX）
 *
 * - 路線清單：存在手機 12 小時，開啟鍵盤時先用快取，過期才重抓
 * - 即時位置：後端有 15 秒快取，所以這裡每 15 秒問一次就好
=======
 * BusService.js - 雙北公車路線、沿線站牌座標、最近站牌與全路線即時車輛位置
>>>>>>> Stashed changes
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE } from '../config';

const ROUTES_KEY = '@taipei/bus_routes_v3';
const ROUTES_TTL = 12 * 3600 * 1000;

<<<<<<< Updated upstream
async function getJson(path, timeoutMs = 12000) {
=======
const TDX_CLIENT_ID = 'S11255032-8872eaaa-4683-4455';
const TDX_CLIENT_SECRET = 'd326d04e-c017-494d-bb7b-cea593b68eba';

let tdxTokenCache = null;
let tdxTokenExp = 0;

async function getTdxToken() {
  if (tdxTokenCache && Date.now() < tdxTokenExp) return tdxTokenCache;
  const r = await fetch(
    'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=client_credentials&client_id=${TDX_CLIENT_ID}&client_secret=${TDX_CLIENT_SECRET}`,
    }
  );
  if (!r.ok) throw new Error(`TDX token error (${r.status})`);
  const d = await r.json();
  tdxTokenCache = d.access_token;
  tdxTokenExp = Date.now() + ((d.expires_in || 3600) - 300) * 1000;
  return tdxTokenCache;
}

async function getJson(path, timeoutMs = 10000) {
>>>>>>> Stashed changes
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, { signal: ctrl.signal });
    let json = null;
<<<<<<< Updated upstream
    try { json = await res.json(); } catch (_) { /* 非 JSON */ }
    if (!res.ok || !json?.success) throw new Error(json?.message || `Request failed (${res.status})`);
=======
    try {
      json = await res.json();
    } catch (_) {}
    if (!res.ok || !json?.success) {
      throw new Error(json?.message || `Request failed (${res.status})`);
    }
>>>>>>> Stashed changes
    return json;
  } finally {
    clearTimeout(timer);
  }
}

function normalizeRouteList(rawList) {
  const seen = new Set();
  const out = [];
  for (const r of Array.isArray(rawList) ? rawList : []) {
    const name = String(r.name || r.n || '').trim();
    const city = r.city || r.c || 'Taipei';
    if (!name) continue;
    const key = `${city}:${name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      name,
      city,
      from: r.from || r.f || '',
      to: r.to || r.t || '',
    });
  }
  return out;
}

function isExactRouteMatch(tdxName, queryRoute) {
  const a = String(tdxName || '').replace(/\s+/g, '').toLowerCase();
  const b = String(queryRoute || '').replace(/\s+/g, '').toLowerCase();
  return a === b;
}

const BusService = {
  async getRoutes() {
    let cached = null;
    try {
      const raw = await AsyncStorage.getItem(ROUTES_KEY);
      if (raw) cached = JSON.parse(raw);
    } catch (_) { /* 快取壞掉就忽略 */ }

    if (cached?.data?.length && Date.now() - cached.at < ROUTES_TTL) {
      return { routes: normalizeRouteList(cached.data), fromCache: true };
    }

    try {
      const json = await getJson('/api/bus/routes', 15000);
      const normalized = normalizeRouteList(json.data);
      if (normalized.length > 0) {
        AsyncStorage.setItem(
          ROUTES_KEY,
          JSON.stringify({ at: Date.now(), data: normalized })
        ).catch(() => {});
        return { routes: normalized, fromCache: false };
      }
    } catch (_) {}

    try {
      const token = await getTdxToken();
      const cities = ['Taipei', 'NewTaipei'];
      const lists = await Promise.all(
        cities.map(async (city) => {
          const res = await fetch(
            `https://tdx.transportdata.tw/api/basic/v2/Bus/Route/City/${city}?$select=RouteName,DepartureStopNameZh,DestinationStopNameZh&$format=JSON`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          const rows = res.ok ? await res.json() : [];
          return (Array.isArray(rows) ? rows : []).map((r) => ({
            name: r?.RouteName?.Zh_tw || '',
            city,
            from: r?.DepartureStopNameZh || '',
            to: r?.DestinationStopNameZh || '',
          }));
        })
      );
      const flat = normalizeRouteList(lists.flat());
      if (flat.length > 0) {
        AsyncStorage.setItem(
          ROUTES_KEY,
          JSON.stringify({ at: Date.now(), data: flat })
        ).catch(() => {});
      }
      return { routes: flat, fromCache: false };
    } catch (e) {
<<<<<<< Updated upstream
      if (cached?.data?.length) return { routes: cached.data, fromCache: true };   // 離線也能用舊清單
      throw e;
=======
      if (cached?.data?.length) {
        return { routes: normalizeRouteList(cached.data), fromCache: true };
      }
      return { routes: [], fromCache: false };
>>>>>>> Stashed changes
    }
  },

  async live(city = 'Taipei', route) {
    const cleanRoute = String(route || '').trim();
    if (!cleanRoute) {
      return { buses: [], fetchedAt: new Date().toISOString(), ttl: 15, stale: false };
    }

    const token = await getTdxToken();
    const cities = city === 'NewTaipei' ? ['NewTaipei', 'Taipei'] : ['Taipei', 'NewTaipei'];

    const results = await Promise.all(
      cities.map(async (c) => {
        try {
          const url =
            `https://tdx.transportdata.tw/api/basic/v2/Bus/RealTimeByFrequency/City/${c}/` +
            `${encodeURIComponent(cleanRoute)}?$format=JSON`;
          const res = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) return [];
          const rows = await res.json();
          if (!Array.isArray(rows)) return [];
          return rows
            .filter(
              (b) =>
                isExactRouteMatch(b?.RouteName?.Zh_tw, cleanRoute) &&
                typeof b?.BusPosition?.PositionLat === 'number' &&
                typeof b?.BusPosition?.PositionLon === 'number' &&
                b.DutyStatus !== 2
            )
            .map((b) => ({
              id: String(b.PlateNumb || ''),
              city: c,
              d: b.Direction === 1 ? 1 : 0,
              lat: b.BusPosition.PositionLat,
              lng: b.BusPosition.PositionLon,
              h: Math.round(b.Azimuth ?? b.Bearing ?? 0),
              v: Math.round(b.Speed ?? 0),
              t: b.GPSTime || b.SrcUpdateTime || null,
            }));
        } catch (_) {
          return [];
        }
      })
    );
<<<<<<< Updated upstream
    return { buses: json.data.buses, fetchedAt: json.data.fetched_at, ttl: json.data.ttl, stale: json.data.stale };
=======

    const plateMap = new Map();
    let resolvedCity = city;
    for (const list of results) {
      for (const bus of list) {
        if (!plateMap.has(bus.id)) {
          plateMap.set(bus.id, bus);
          resolvedCity = bus.city;
        }
      }
    }

    return {
      buses: Array.from(plateMap.values()),
      fetchedAt: new Date().toISOString(),
      ttl: 15,
      stale: false,
      resolvedCity,
    };
  },

  async getRouteStops(city = 'Taipei', route) {
    const cleanRoute = String(route || '').trim();
    if (!cleanRoute) return [];

    const token = await getTdxToken();
    const cities = city === 'NewTaipei' ? ['NewTaipei', 'Taipei'] : ['Taipei', 'NewTaipei'];

    for (const c of cities) {
      try {
        const [stopRes, etaRes] = await Promise.all([
          fetch(
            `https://tdx.transportdata.tw/api/basic/v2/Bus/StopOfRoute/City/${c}/${encodeURIComponent(cleanRoute)}?$format=JSON`,
            { headers: { Authorization: `Bearer ${token}` } }
          ),
          fetch(
            `https://tdx.transportdata.tw/api/basic/v2/Bus/EstimatedTimeOfArrival/City/${c}/${encodeURIComponent(cleanRoute)}?$format=JSON`,
            { headers: { Authorization: `Bearer ${token}` } }
          ),
        ]);

        if (!stopRes.ok) continue;
        const stopRoutes = await stopRes.json();
        const matchedRoutes = (Array.isArray(stopRoutes) ? stopRoutes : []).filter((r) =>
          isExactRouteMatch(r?.RouteName?.Zh_tw, cleanRoute)
        );
        if (!matchedRoutes.length) continue;

        const etaRows = etaRes.ok ? await etaRes.json() : [];
        const etaMap = new Map();
        (Array.isArray(etaRows) ? etaRows : []).forEach((item) => {
          if (!isExactRouteMatch(item?.RouteName?.Zh_tw, cleanRoute)) return;
          const key = `${item.Direction === 1 ? 1 : 0}:${item.StopUID || item.StopName?.Zh_tw}`;
          let label = '未發車';
          if (item.StopStatus === 0 && typeof item.EstimateTime === 'number') {
            label =
              item.EstimateTime <= 60
                ? '即將進站'
                : `約 ${Math.round(item.EstimateTime / 60)} 分`;
          } else if (item.StopStatus === 3) {
            label = '末班已過';
          }
          etaMap.set(key, label);
        });

        const stops = [];
        for (const r of matchedRoutes) {
          const dir = r.Direction === 1 ? 1 : 0;
          for (const st of r.Stops || []) {
            const lat = st?.StopPosition?.PositionLat;
            const lng = st?.StopPosition?.PositionLon;
            const name = st?.StopName?.Zh_tw || '';
            if (typeof lat !== 'number' || typeof lng !== 'number' || !name) continue;
            const eta =
              etaMap.get(`${dir}:${st.StopUID}`) ||
              etaMap.get(`${dir}:${name}`) ||
              '營運中';
            stops.push({
              uid: `${c}-${dir}-${st.StopUID || st.StopSequence}`,
              name,
              d: dir,
              seq: st.StopSequence || 0,
              lat,
              lng,
              eta,
            });
          }
        }

        if (stops.length > 0) return stops;
      } catch (_) {}
    }

    return [];
  },

  async getNearbyStopArrivals(city = 'Taipei', lat, lng) {
    const token = await getTdxToken();
    const headers = { Authorization: `Bearer ${token}` };

    const stopRes = await fetch(
      `https://tdx.transportdata.tw/api/basic/V3/Map/Bus/Network/Stop/City/${city}/Nearby/${lng}/${lat}/500?$format=JSON`,
      { headers }
    );
    if (!stopRes.ok) return null;
    const stopGeo = await stopRes.json();
    const features = stopGeo?.features || [];
    if (!features.length) return null;

    const stopsWithDist = features
      .map((f) => {
        const p = f.properties || {};
        const [sLng, sLat] = f.geometry?.coordinates || [0, 0];
        const distM = Math.round(
          calcDistanceKm({
            from: { latitude: lat, longitude: lng },
            to: { lat: sLat, lng: sLng },
          }) * 1000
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

    const safeName = nearestStop.stopName.replace(/'/g, "''");
    const etaUrl =
      `https://tdx.transportdata.tw/api/basic/v2/Bus/EstimatedTimeOfArrival/City/${city}` +
      `?$filter=StopName/Zh_tw eq '${encodeURIComponent(safeName)}'&$top=30&$format=JSON`;
    const etaRes = await fetch(etaUrl, { headers });
    const etaList = etaRes.ok ? await etaRes.json() : [];

    const routeMap = new Map();
    (Array.isArray(etaList) ? etaList : []).forEach((item) => {
      const rName = item.RouteName?.Zh_tw;
      if (!rName) return;
      const sec = typeof item.EstimateTime === 'number' ? item.EstimateTime : null;
      const status = item.StopStatus;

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
>>>>>>> Stashed changes
  },
};

export default BusService;
