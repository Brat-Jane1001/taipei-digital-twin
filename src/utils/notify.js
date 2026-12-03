/**
 * src/utils/notify.js
 * 跨平台提示訊息與確認對話框工具（相容 iOS / Android / Web）
 */

import { Alert, Platform } from 'react-native';

/**
 * 顯示提示訊息
 * @param {string} title 標題
 * @param {string} [message] 內文
 */
export function notify(title, message = '') {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}

/**
 * 顯示確認對話框
 * 支援兩種常見呼叫方式：
 * 1. Callback 模式：confirmAction(title, message, onConfirm, onCancel)
 * 2. Promise 模式：const ok = await confirmAction(title, message)
 */
export function confirmAction(title, message = '', onConfirm, onCancel) {
  if (typeof onConfirm === 'function') {
    if (Platform.OS === 'web') {
      const ok = window.confirm(message ? `${title}\n${message}` : title);
      if (ok) {
        onConfirm();
      } else if (typeof onCancel === 'function') {
        onCancel();
      }
      return;
    }

    Alert.alert(title, message, [
      {
        text: '取消',
        style: 'cancel',
        onPress: onCancel,
      },
      {
        text: '確定',
        style: 'destructive',
        onPress: onConfirm,
      },
    ]);
    return;
  }

  return new Promise((resolve) => {
    if (Platform.OS === 'web') {
      resolve(window.confirm(message ? `${title}\n${message}` : title));
      return;
    }

    Alert.alert(title, message, [
      {
        text: '取消',
        style: 'cancel',
        onPress: () => resolve(false),
      },
      {
        text: '確定',
        style: 'destructive',
        onPress: () => resolve(true),
      },
    ]);
  });
}

export default {
  notify,
  confirmAction,
};