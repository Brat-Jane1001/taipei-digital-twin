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
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'> & {
  onLoginSuccess?: (username: string) => void;
};

export default function LoginScreen({ navigation, onLoginSuccess }: Props) {
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);

  const completeLogin = (displayName: string) => {
    if (typeof onLoginSuccess === 'function') {
      onLoginSuccess(displayName);
    }
    // 登入後取代目前畫面進入主探索頁（避免按返回鍵又回到登入頁）
    navigation.replace('MainExplore');
  };

  const handleSubmit = () => {
    const displayName = account.trim() || '台北探索者';
    completeLogin(displayName);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}
      >
        {/* 主登入卡片 */}
        <View style={styles.card}>
          <Text style={styles.brandTitle}>Taipei Digital Twin</Text>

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
            placeholder="密碼"
            placeholderTextColor="#8e8e8e"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity
            style={[styles.loginBtn, (!account && !password) && styles.loginBtnDisabled]}
            onPress={handleSubmit}
          >
            <Text style={styles.loginBtnText}>{isSignUp ? '註冊' : '登入'}</Text>
          </TouchableOpacity>

          <View style={styles.dividerRow}>
            <View style={styles.line} />
            <Text style={styles.orText}>或</Text>
            <View style={styles.line} />
          </View>

          <TouchableOpacity onPress={() => completeLogin('訪客旅人')}>
            <Text style={styles.guestText}>以裝置 ID 快速體驗（免帳號）</Text>
          </TouchableOpacity>

          {!isSignUp && (
            <TouchableOpacity style={{ marginTop: 14 }}>
              <Text style={styles.forgotText}>忘記密碼？</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 切換註冊 / 登入卡片 */}
        <View style={styles.subCard}>
          <Text style={styles.subCardText}>
            {isSignUp ? '已經有帳號了？ ' : '沒有帳戶？ '}
            <Text style={styles.linkText} onPress={() => setIsSignUp(!isSignUp)}>
              {isSignUp ? '立即登入' : '立即註冊'}
            </Text>
          </Text>
        </View>
      </KeyboardAvoidingView>

      {/* 底部版權宣告 */}
      <View style={styles.footer}>
        <Text style={styles.copyright}>COPYWRIGHT@TPDGT</Text>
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
  brandTitle: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5, marginBottom: 28, color: '#262626' },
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