/**
 * src/services/DeviceService.js
 * 產生並保存本機隨機裝置識別碼
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const DEVICE_ID_KEY = '@taipei/device_id';

function generateNewId() {
  return 'dev_' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
}

export async function getDeviceId() {
  let id = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = generateNewId();
    await AsyncStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

export async function resetDeviceId() {
  const newId = generateNewId();
  await AsyncStorage.setItem(DEVICE_ID_KEY, newId);
  return newId;
}

export default { getDeviceId, resetDeviceId };