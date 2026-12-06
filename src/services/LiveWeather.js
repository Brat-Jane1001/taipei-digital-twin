/**
 * LiveWeather - 首頁與探索頁用的「目前位置」即時天氣
 *
 * 只取目前氣溫與天氣代碼（Open-Meteo，不需要金鑰）。
 * 完整預報、空氣品質仍由 WeatherService 負責，這裡不動它。
 */

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const TIMEOUT_MS = 10000;
const CACHE_TTL_MS = 10 * 60 * 1000;

// 同一個約 1 公里網格在 10 分鐘內只問一次
const cache = new Map();
const cacheKey = ({ latitude, longitude }) =>
  `${latitude.toFixed(2)},${longitude.toFixed(2)}`;

/**
 * @param {{ latitude: number, longitude: number }} coords
 * @returns {Promise<{ temp: number, code: number, isRaining: boolean }>}
 */
export async function fetchCurrentWeather(coords) {
  const key = cacheKey(coords);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const url =
      `${FORECAST_URL}?latitude=${coords.latitude.toFixed(4)}` +
      `&longitude=${coords.longitude.toFixed(4)}` +
      '&current=temperature_2m,weather_code,precipitation&timezone=auto';
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Weather service error (${res.status})`);
    const json = await res.json();
    const current = json?.current;
    if (!current || typeof current.temperature_2m !== 'number') {
      throw new Error('Weather response has no current data');
    }
    const code = Number(current.weather_code) || 0;
    const data = {
      temp: Math.round(current.temperature_2m),
      code,
      isRaining: code >= 51 || Number(current.precipitation) > 0,
    };
    cache.set(key, { at: Date.now(), data });
    return data;
  } finally {
    clearTimeout(timer);
  }
}