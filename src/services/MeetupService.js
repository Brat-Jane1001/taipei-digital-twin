/**
 * MeetupService - 組隊 API
 * 每個請求都會帶 x-device-id，後端靠它判斷發起者 / 參加者
 */
import { API_BASE } from "../config";
import { getDeviceId } from "./DeviceService";

// 若 config 裡的 API_BASE 為空或仍為 localhost，自動指向 Render 正式後端
const RESOLVED_BASE =
  API_BASE && !API_BASE.includes("localhost") && !API_BASE.includes("127.0.0.1")
    ? API_BASE.replace(/\/$/, "")
    : "https://tpdgt.onrender.com";

async function request(path, { method = "GET", body, extraHeaders = {} } = {}) {
  const deviceId = await getDeviceId();
  let res;
  try {
    res = await fetch(`${RESOLVED_BASE}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        "x-device-id": deviceId,
        ...extraHeaders,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new Error("無法連線至伺服器，請檢查網路連線或確認 Render 後端已啟動。");
  }

  let json = null;
  try {
    json = await res.json();
  } catch (_) {
    /* 不是 JSON */
  }

  if (!res.ok || (json && json.success === false)) {
    throw new Error(json?.message || json?.error || `Request failed (${res.status})`);
  }

  // 相容 { success: true, data: ... } 與直接回傳陣列/物件
  return json?.data !== undefined ? json.data : json;
}

const MeetupService = {
  // 已核准、還沒開始的組隊
  list: () => request("/api/meetups"),

  // 提供給 MainExploreScreen 地圖與「活動」抽屜讀取已核准組隊
  getApprovedMeetups: () => request("/api/meetups"),

  // 我發起的（含審核中 / 被拒絕）與我加入的
  mine: () => request("/api/meetups/mine"),

  // 詳情，含參加者名單
  get: (id) => request(`/api/meetups/${id}`),

  // 發起組隊，送出後等管理員核准
  create: (payload) => request("/api/meetups", { method: "POST", body: payload }),

  // +1
  join: (id, displayName) =>
    request(`/api/meetups/${id}/join`, {
      method: "POST",
      body: { display_name: displayName },
    }),

  leave: (id) => request(`/api/meetups/${id}/leave`, { method: "POST" }),
  cancel: (id) => request(`/api/meetups/${id}/cancel`, { method: "POST" }),

  // ===== 後台管理員審核專用 =====
  adminList: (adminKey = "") =>
    request("/api/admin/meetups", {
      extraHeaders: adminKey ? { "x-admin-key": adminKey } : {},
    }),

  approve: (id, adminKey = "") =>
    request(`/api/admin/meetups/${id}/approve`, {
      method: "POST",
      extraHeaders: adminKey ? { "x-admin-key": adminKey } : {},
    }),

  reject: (id, adminKey = "") =>
    request(`/api/admin/meetups/${id}/reject`, {
      method: "POST",
      extraHeaders: adminKey ? { "x-admin-key": adminKey } : {},
    }),
};

export default MeetupService;