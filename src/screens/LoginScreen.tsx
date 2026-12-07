import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { useAppStore } from '../store/appStore';
import { getDeviceId } from '../services/DeviceService';

WebBrowser.maybeCompleteAuthSession();

const BACKEND_BASE_URL = 'https://tpdgt.onrender.com';

const GOOGLE_WEB_CLIENT_ID =
  '40195681406-gkh02n3p8ab7bp5sd2apc8fklou91pb1.apps.googleusercontent.com';
const GOOGLE_ANDROID_CLIENT_ID =
  '40195681406-bduj4vnkngajvb5207sbu593r3tiqihg.apps.googleusercontent.com';
// 防止 iOS 在初始化 Google.useAuthRequest 時直接拋錯閃退
const GOOGLE_IOS_CLIENT_ID =
  process.env.EXPO_PUBLIC_IOS_CLIENT_ID || 'ios-client-id-placeholder.apps.googleusercontent.com';

const IS_EXPO_GO = (() => {
  try {
    const Constants = require('expo-constants').default;
    return (
      Constants?.appOwnership === 'expo' ||
      Constants?.executionEnvironment === 'storeClient'
    );
  } catch {
    return false;
  }
})();

type Props = NativeStackScreenProps<RootStackParamList, 'Login'> & {
  onLoginSuccess?: (username: string) => void;
};

export default function LoginScreen({ navigation, onLoginSuccess }: Props) {
  const { userProfile, setUserProfile, hydrateUserKnnFromCloud } = useAppStore() as any;
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    androidClientId: GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: GOOGLE_IOS_CLIENT_ID,
    scopes: ['profile', 'email'],
  });

  // 進入登入頁時背景靜默喚醒 Render 伺服器（解決冷啟動逾時）
  useEffect(() => {
    fetch(`${BACKEND_BASE_URL}/`).catch(() => {});
  }, []);

  const completeLogin = (
    profile: {
      id: string;
      user_key?: string;
      google_sub?: string;
      name: string;
      email?: string;
      avatar?: string;
      isGuest: boolean;
      provider: 'google' | 'local' | 'guest';
    },
    cloudKnn?: { knn_prefs?: Record<string, number>; swipe_count?: number; visit_history?: any[] }
  ) => {
    setUserProfile(profile);
    if (cloudKnn && typeof hydrateUserKnnFromCloud === 'function') {
      hydrateUserKnnFromCloud(cloudKnn);
    }
    if (typeof onLoginSuccess === 'function') {
      onLoginSuccess(profile.name);
    }
    navigation.replace('Home', { username: profile.name });
  };

  // 老用戶（Google / 帳密 / 訪客）下次開啟自動免登入跳轉首頁
  useEffect(() => {
    if (userProfile && userProfile.id && userProfile.name) {
      if (typeof onLoginSuccess === 'function') {
        onLoginSuccess(userProfile.name);
      }
      navigation.replace('Home', { username: userProfile.name });
    }
  }, [userProfile]);

  useEffect(() => {
    if (!response) return;

    if (response.type === 'cancel' || response.type === 'dismiss') {
      setGoogleLoading(false);
      return;
    }

    if (response.type === 'error') {
      setGoogleLoading(false);
      Alert.alert(
        '暫不支援 Google 登入',
        '此環境暫不支援 Google 登入，請使用帳號密碼或訪客體驗。'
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
            completeLogin(
              {
                id: json.user.id,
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

          if (accessToken) {
            const gRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (gRes.ok) {
              const gInfo = await gRes.json();
              completeLogin({
                id: `google_${gInfo.sub}`,
                google_sub: gInfo.sub,
                name: gInfo.name || gInfo.email?.split('@')[0] || 'Google 探索者',
                email: gInfo.email,
                avatar: gInfo.picture || '',
                isGuest: false,
                provider: 'google',
              });
              return;
            }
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
    if (IS_EXPO_GO || (Platform.OS === 'ios' && GOOGLE_IOS_CLIENT_ID.includes('placeholder'))) {
      Alert.alert(
        '暫不支援 Google 登入',
        '此環境暫不支援 Google 登入，請使用帳號密碼或訪客體驗。'
      );
      return;
    }
    setGoogleLoading(true);
    try {
      await promptAsync();
    } catch (_) {
      setGoogleLoading(false);
      Alert.alert(
        '暫不支援 Google 登入',
        '此環境暫不支援 Google 登入，請使用帳號密碼或訪客體驗。'
      );
    }
  };

  const handleSubmit = async () => {
    const cleanAccount = account.trim();
    const cleanPassword = password.trim();

    if (!cleanAccount || cleanPassword.length < 4) {
      Alert.alert('欄位不完整', '請輸入帳號與至少 4 碼密碼');
      return;
    }

    setAuthLoading(true);
    try {
      const endpoint = isSignUp ? '/api/auth/register' : '/api/auth/login';
      const res = await fetch(`${BACKEND_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_key: cleanAccount,
          username: cleanAccount,
          name: cleanAccount,
          email: cleanAccount.includes('@') ? cleanAccount : undefined,
          password: cleanPassword,
        }),
      });
      const json = await res.json().catch(() => null);

      if (res.ok && (json?.success || json?.ok || json?.user)) {
        const u = json.user || json.data || {};
        completeLogin(
          {
            id: String(u.id || `local_${cleanAccount}`),
            user_key: u.user_key || cleanAccount,
            name: u.name || u.display_name || cleanAccount,
            email: u.email || (cleanAccount.includes('@') ? cleanAccount : ''),
            isGuest: false,
            provider: 'local',
          },
          {
            knn_prefs: u.knn_prefs,
            swipe_count: u.swipe_count,
            visit_history: u.visit_history,
          }
        );
        return;
      }

      // 若後端尚未部署 /api/auth/register 或 /api/auth/login（404），給予明確提示並提供本機體驗
      if (res.status === 404) {
        Alert.alert(
          '後端帳密路由尚未部署',
          '目前已先以本機帳號模式登入體驗，待後端補齊 /api/auth 路由後即可自動同步雲端。',
          [
            {
              text: '繼續體驗',
              onPress: () =>
                completeLogin({
                  id: `local_${cleanAccount}`,
                  user_key: cleanAccount,
                  name: cleanAccount,
                  email: cleanAccount.includes('@') ? cleanAccount : '',
                  isGuest: false,
                  provider: 'local',
                }),
            },
          ]
        );
        return;
      }

      Alert.alert(
        isSignUp ? '註冊失敗' : '登入失敗',
        json?.message || json?.error || `伺服器回應錯誤 (${res.status})`
      );
    } catch (_) {
      Alert.alert('連線失敗', '無法連線至伺服器，請稍後再試或改用訪客登入');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    const deviceId = await getDeviceId();
    completeLogin({
      id: deviceId,
      user_key: deviceId,
      name: '訪客旅人',
      isGuest: true,
      provider: 'guest',
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}
      >
        <View style={styles.card}>
          <Text style={styles.brandTitle}>Taipei Digital Twin</Text>

          <TouchableOpacity
            style={styles.googleBtn}
            onPress={handleGooglePress}
            disabled={googleLoading}
            activeOpacity={0.85}
          >
            {googleLoading ? (
              <ActivityIndicator size="small" color="#262626" />
            ) : (
              <>
                <Ionicons name="logo-google" size={18} color="#DB4437" />
                <Text style={styles.googleBtnText}>使用 Google 帳號繼續（僅限正式版）</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.dividerRow}>
            <View style={styles.line} />
            <Text style={styles.orText}>或</Text>
            <View style={styles.line} />
          </View>

          <TextInput
            style={styles.input}
            placeholder="手機號碼、用戶名稱或電子郵件"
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
            style={[
              styles.loginBtn,
              (!account.trim() || password.length < 4 || authLoading) && styles.loginBtnDisabled,
            ]}
            onPress={handleSubmit}
            disabled={authLoading}
          >
            {authLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.loginBtnText}>{isSignUp ? '註冊' : '登入'}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.guestBtn} onPress={handleGuestLogin}>
            <Text style={styles.guestText}>以裝置 ID 快速體驗（免帳號）</Text>
          </TouchableOpacity>

          {!isSignUp && (
            <TouchableOpacity
              style={{ marginTop: 14 }}
              onPress={() => Alert.alert('忘記密碼', '請聯繫專題管理員重設，或使用訪客快速體驗。')}
            >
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
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#dbdbdb',
    borderRadius: 4,
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
  },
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
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  googleBtnText: {
    color: '#1E293B',
    fontWeight: '700',
    fontSize: 13,
  },
  dividerRow: { flexDirection: 'row', alignItems: 'center', width: '100%', marginVertical: 18 },
  line: { flex: 1, height: 1, backgroundColor: '#dbdbdb' },
  orText: { marginHorizontal: 14, color: '#8e8e8e', fontSize: 12, fontWeight: '600' },
  input: {
    width: '100%',
    height: 42,
    backgroundColor: '#fafafa',
    borderWidth: 1,
    borderColor: '#dbdbdb',
    borderRadius: 4,
    paddingHorizontal: 12,
    fontSize: 13,
    marginBottom: 10,
    color: '#262626',
  },
  loginBtn: {
    width: '100%',
    height: 38,
    backgroundColor: '#0095f6',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  loginBtnDisabled: { backgroundColor: '#78c8f9' },
  loginBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  guestBtn: { marginTop: 16 },
  guestText: { color: '#385185', fontWeight: '600', fontSize: 13.5 },
  forgotText: { color: '#00376b', fontSize: 12 },
  subCard: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#dbdbdb',
    borderRadius: 4,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 10,
  },
  subCardText: { fontSize: 13, color: '#262626' },
  linkText: { color: '#0095f6', fontWeight: '600' },
  footer: { paddingVertical: 16, alignItems: 'center' },
  copyright: { fontSize: 12, color: '#8e8e8e', letterSpacing: 1, fontWeight: '500' },
});