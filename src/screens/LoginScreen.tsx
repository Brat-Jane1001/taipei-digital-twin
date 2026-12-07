import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
<<<<<<< Updated upstream
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
=======
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { useAppStore } from '../store/appStore';

WebBrowser.maybeCompleteAuthSession();

const BACKEND_BASE_URL = 'https://tpdgt.onrender.com';
const DEVICE_UUID_KEY = '@taipei_digital_twin_device_uuid_v1';
export const USER_PROFILE_STORAGE_KEY = '@taipei_digital_twin_user_v1';

const GOOGLE_WEB_CLIENT_ID =
  '40195681406-gkh02n3p8ab7bp5sd2apc8fklou91pb1.apps.googleusercontent.com';
const GOOGLE_ANDROID_CLIENT_ID =
  '40195681406-bduj4vnkngajvb5207sbu593r3tiqihg.apps.googleusercontent.com';

const isExpoGo = Constants.appOwnership === 'expo';

export interface UserProfile {
  id: string;
  user_key?: string;
  google_sub?: string;
  name: string;
  email?: string;
  avatar?: string;
  isGuest: boolean;
  provider: 'google' | 'local' | 'guest';
}

interface AppStoreLoginSlice {
  userProfile: UserProfile | null;
  setUserProfile: (profile: UserProfile | null) => void;
  hydrateUserKnnFromCloud?: (cloudKnn: {
    knn_prefs?: Record<string, number>;
    swipe_count?: number;
    visit_history?: any[];
  }) => void;
}

async function getOrCreateDeviceId(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(DEVICE_UUID_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated = `dev_${Platform.OS}_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 10)}`;
    await AsyncStorage.setItem(DEVICE_UUID_KEY, generated);
    return generated;
  } catch (_) {
    return `dev_${Platform.OS}_${Date.now().toString(36)}`;
  }
}
>>>>>>> Stashed changes

type Props = NativeStackScreenProps<RootStackParamList, 'Login'> & {
  onLoginSuccess?: (username: string) => void;
};

export default function LoginScreen({ navigation, onLoginSuccess }: Props) {
<<<<<<< Updated upstream
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);

  const completeLogin = (displayName: string) => {
    if (typeof onLoginSuccess === 'function') {
      onLoginSuccess(displayName);
=======
  const { userProfile, setUserProfile, hydrateUserKnnFromCloud } =
    useAppStore() as unknown as AppStoreLoginSlice;

  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [checkingSavedSession, setCheckingSavedSession] = useState(true);

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    androidClientId: GOOGLE_ANDROID_CLIENT_ID,
    scopes: ['profile', 'email'],
  });

  const completeLogin = async (
    profile: UserProfile,
    cloudKnn?: {
      knn_prefs?: Record<string, number>;
      swipe_count?: number;
      visit_history?: any[];
    }
  ) => {
    try {
      await AsyncStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch (_) {}

    setUserProfile(profile);
    if (cloudKnn && typeof hydrateUserKnnFromCloud === 'function') {
      hydrateUserKnnFromCloud(cloudKnn);
    }
    if (typeof onLoginSuccess === 'function') {
      onLoginSuccess(profile.name);
    }
    navigation.replace('Home', { username: profile.name });
  };

  // 啟動時檢查 AsyncStorage 是否已有登入狀態（老用戶自動免登入跳轉 HomeScreen）
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (userProfile?.name && userProfile?.user_key) {
          if (!cancelled) {
            navigation.replace('Home', { username: userProfile.name });
          }
          return;
        }
        const raw = await AsyncStorage.getItem(USER_PROFILE_STORAGE_KEY);
        if (raw) {
          const parsed: UserProfile = JSON.parse(raw);
          if (parsed?.name && parsed?.user_key) {
            setUserProfile(parsed);
            if (!cancelled) {
              navigation.replace('Home', { username: parsed.name });
            }
            return;
          }
        }
      } catch (_) {
      } finally {
        if (!cancelled) {
          setCheckingSavedSession(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!response) return;

    if (response.type === 'cancel' || response.type === 'dismiss') {
      setGoogleLoading(false);
      return;
    }

    if (response.type === 'error') {
      setGoogleLoading(false);
      Alert.alert(
        'Google 登入失敗',
        response.error?.message || '請確認使用 Development Build 或正式 APK 測試 Google 登入'
      );
      return;
    }

    if (response.type === 'success') {
      const accessToken = response.authentication?.accessToken;
      const idToken = response.params?.id_token;

      (async () => {
        try {
          const res = await fetch(`${BACKEND_BASE_URL}/api/auth/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accessToken, idToken }),
          });
          const json = await res.json().catch(() => null);

          if (res.ok && json?.success && json.user) {
            await completeLogin(
              {
                id: String(json.user.id),
                user_key: json.user.user_key || `google_${json.user.google_sub}`,
                google_sub: json.user.google_sub,
                name: json.user.name,
                email: json.user.email,
                avatar: json.user.avatar,
                isGuest: false,
                provider: 'google',
              },
              {
                knn_prefs: json.user.knn_prefs,
                swipe_count: json.user.swipe_count,
                visit_history: json.user.visit_history,
              }
            );
            return;
          }

          Alert.alert('驗證失敗', json?.message || '無法取得 Google 帳戶資訊');
        } catch (_) {
          Alert.alert('網路錯誤', '無法連線至驗證伺服器，請檢查網路狀態');
        } finally {
          setGoogleLoading(false);
        }
      })();
    }
  }, [response]);

  const handleGooglePress = async () => {
    if (isExpoGo) {
      Alert.alert(
        '此環境暫不支援 Google 登入',
        'Expo Go 測試環境受限於原生 OAuth 重導向，請使用「帳號密碼登入／註冊」或「訪客體驗」，Google 登入僅限正式版 APK。'
      );
      return;
    }
    setGoogleLoading(true);
    try {
      await promptAsync();
    } catch (_) {
      setGoogleLoading(false);
>>>>>>> Stashed changes
    }
    navigation.replace('Home', { username: displayName });
  };

<<<<<<< Updated upstream
  const handleSubmit = () => {
    const displayName = account.trim() || '台北探索者';
    completeLogin(displayName);
=======
  const handleSubmit = async () => {
    const cleanAcc = account.trim();
    const cleanPwd = password.trim();
    if (!cleanAcc || cleanPwd.length < 4) {
      Alert.alert('資料不完整', '請輸入帳號，且密碼至少需要 4 個字元');
      return;
    }

    setAuthLoading(true);
    const endpoint = isSignUp ? '/api/auth/register' : '/api/auth/login';
    try {
      const res = await fetch(`${BACKEND_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'local',
          account: cleanAcc,
          password: cleanPwd,
          isSignUp,
        }),
      });
      const json = await res.json().catch(() => null);

      if (res.ok && json?.success && json.user) {
        await completeLogin(
          {
            id: String(json.user.id),
            user_key: json.user.user_key,
            name: json.user.name || cleanAcc,
            email: json.user.email,
            isGuest: false,
            provider: 'local',
          },
          {
            knn_prefs: json.user.knn_prefs,
            swipe_count: json.user.swipe_count,
            visit_history: json.user.visit_history,
          }
        );
        return;
      }

      Alert.alert(
        isSignUp ? '註冊失敗' : '登入失敗',
        json?.message || '請確認帳號與密碼是否正確（或後端伺服器正在喚醒中，請稍後再試）'
      );
    } catch (_) {
      Alert.alert('網路錯誤', '無法連線至驗證伺服器，請稍後再試');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setAuthLoading(true);
    const deviceId = await getOrCreateDeviceId();
    try {
      const res = await fetch(`${BACKEND_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'guest',
          deviceId,
        }),
      });
      const json = await res.json().catch(() => null);

      if (res.ok && json?.success && json.user) {
        await completeLogin(
          {
            id: String(json.user.id),
            user_key: json.user.user_key,
            name: json.user.name,
            isGuest: true,
            provider: 'guest',
          },
          {
            knn_prefs: json.user.knn_prefs,
            swipe_count: json.user.swipe_count,
            visit_history: json.user.visit_history,
          }
        );
        return;
      }
    } catch (_) {}

    await completeLogin({
      id: deviceId,
      user_key: `guest_${deviceId}`,
      name: `訪客旅人_${deviceId.slice(-4)}`,
      isGuest: true,
      provider: 'guest',
    });
    setAuthLoading(false);
>>>>>>> Stashed changes
  };

  const isSubmitDisabled = authLoading || !account.trim() || password.trim().length < 4;

  if (checkingSavedSession) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 }}>
          <ActivityIndicator size="large" color="#0095f6" />
          <Text style={{ fontSize: 13, color: '#64748B' }}>正在檢查登入狀態...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}
      >
        <View style={styles.card}>
          <Text style={styles.brandTitle}>Taipei Digital Twin</Text>

<<<<<<< Updated upstream
=======
          <TouchableOpacity
            style={[styles.googleBtn, isExpoGo && styles.googleBtnMuted]}
            onPress={handleGooglePress}
            disabled={(!isExpoGo && !request) || googleLoading || authLoading}
            activeOpacity={0.85}
          >
            {googleLoading ? (
              <ActivityIndicator size="small" color="#262626" />
            ) : (
              <>
                <Ionicons name="logo-google" size={18} color="#DB4437" />
                <Text style={styles.googleBtnText}>
                  {isExpoGo ? 'Google 登入（僅限正式版）' : '使用 Google 帳號繼續'}
                </Text>
              </>
            )}
          </TouchableOpacity>
          {isExpoGo && (
            <Text style={styles.expoHintText}>
              此環境暫不支援 Google 登入，請使用帳號密碼或訪客體驗
            </Text>
          )}

          <View style={styles.dividerRow}>
            <View style={styles.line} />
            <Text style={styles.orText}>或</Text>
            <View style={styles.line} />
          </View>

>>>>>>> Stashed changes
          <TextInput
            style={styles.input}
            placeholder="用戶名稱或電子郵件"
            placeholderTextColor="#8e8e8e"
            value={account}
            onChangeText={setAccount}
            autoCapitalize="none"
          />
          <TextInput
            style={styles.input}
            placeholder="密碼（至少 4 碼）"
            placeholderTextColor="#8e8e8e"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity
            style={[styles.loginBtn, isSubmitDisabled && styles.loginBtnDisabled]}
            disabled={isSubmitDisabled}
            onPress={handleSubmit}
          >
            {authLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.loginBtnText}>{isSignUp ? '註冊' : '登入'}</Text>
            )}
          </TouchableOpacity>

<<<<<<< Updated upstream
          <View style={styles.dividerRow}>
            <View style={styles.line} />
            <Text style={styles.orText}>或</Text>
            <View style={styles.line} />
          </View>

          <TouchableOpacity onPress={() => completeLogin('訪客旅人')}>
            <Text style={styles.guestText}>以裝置 ID 快速體驗（免帳號）</Text>
=======
          <TouchableOpacity
            style={styles.guestBtn}
            disabled={authLoading || googleLoading}
            onPress={handleGuestLogin}
          >
            <Text style={styles.guestText}>以裝置 ID 快速體驗（雲端保存偏好）</Text>
>>>>>>> Stashed changes
          </TouchableOpacity>

          {!isSignUp && (
            <TouchableOpacity style={{ marginTop: 14 }}>
              <Text style={styles.forgotText}>忘記密碼？</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.subCard}>
          <Text style={styles.subCardText}>
            {isSignUp ? '已經有帳號了？ ' : '沒有帳戶？ '}
            <Text style={styles.linkText} onPress={() => setIsSignUp(!isSignUp)}>
              {isSignUp ? '立即登入' : '立即註冊'}
            </Text>
          </Text>
        </View>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <Text style={styles.copyright}>COPYRIGHT@TPDGT</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fafafa', justifyContent: 'space-between' },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  card: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#dbdbdb',
    borderRadius: 4, paddingHorizontal: 24, paddingVertical: 32, alignItems: 'center',
  },
<<<<<<< Updated upstream
  brandTitle: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5, marginBottom: 28, color: '#262626' },
=======
  brandTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginBottom: 24,
    color: '#262626',
  },
  googleBtn: {
    width: '100%',
    height: 42,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  googleBtnMuted: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  googleBtnText: {
    color: '#1E293B',
    fontWeight: '700',
    fontSize: 14,
  },
  expoHintText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 6,
    textAlign: 'center',
  },
  dividerRow: { flexDirection: 'row', alignItems: 'center', width: '100%', marginVertical: 18 },
  line: { flex: 1, height: 1, backgroundColor: '#dbdbdb' },
  orText: { marginHorizontal: 14, color: '#8e8e8e', fontSize: 12, fontWeight: '600' },
>>>>>>> Stashed changes
  input: {
    width: '100%', height: 42, backgroundColor: '#fafafa', borderWidth: 1, borderColor: '#dbdbdb',
    borderRadius: 4, paddingHorizontal: 12, fontSize: 13, marginBottom: 10, color: '#262626',
  },
  loginBtn: {
    width: '100%', height: 38, backgroundColor: '#0095f6', borderRadius: 6,
    justifyContent: 'center', alignItems: 'center', marginTop: 8,
  },
  loginBtnDisabled: { backgroundColor: '#78c8f9' },
  loginBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', width: '100%', marginVertical: 18 },
  line: { flex: 1, height: 1, backgroundColor: '#dbdbdb' },
  orText: { marginHorizontal: 14, color: '#8e8e8e', fontSize: 12, fontWeight: '600' },
  guestText: { color: '#385185', fontWeight: '600', fontSize: 14 },
  forgotText: { color: '#00376b', fontSize: 12 },
  subCard: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#dbdbdb',
    borderRadius: 4, paddingVertical: 18, alignItems: 'center', marginTop: 10,
  },
  subCardText: { fontSize: 13, color: '#262626' },
  linkText: { color: '#0095f6', fontWeight: '600' },
  footer: { paddingVertical: 16, alignItems: 'center' },
  copyright: { fontSize: 12, color: '#8e8e8e', letterSpacing: 1, fontWeight: '500' },
});