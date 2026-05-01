import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sendOTP, verifyOTP } from '../services/auth';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../services/supabase';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const { setDriver, setSession, setLoading, loading } = useAuthStore();

  async function handleSendOTP() {
    if (!phone.trim()) return;
    setLoading(true);
    try {
      await sendOTP(phone.trim());
      setStep('otp');
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOTP() {
    if (!otp.trim()) return;
    setLoading(true);
    try {
      const driver = await verifyOTP(phone.trim(), otp.trim());
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setDriver(driver);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 40 }]}>
      <Text style={styles.title}>Vypaar Express</Text>
      <Text style={styles.subtitle}>Driver Login</Text>

      {step === 'phone' ? (
        <>
          <TextInput
            style={styles.input}
            placeholder="+91XXXXXXXXXX"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            autoFocus
          />
          <TouchableOpacity style={styles.btn} onPress={handleSendOTP} disabled={loading}>
            <Text style={styles.btnText}>{loading ? 'Sending...' : 'Send OTP'}</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.hint}>OTP sent to {phone}</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter OTP"
            keyboardType="number-pad"
            value={otp}
            onChangeText={setOtp}
            autoFocus
          />
          <TouchableOpacity style={styles.btn} onPress={handleVerifyOTP} disabled={loading}>
            <Text style={styles.btnText}>{loading ? 'Verifying...' : 'Verify OTP'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setStep('phone')}>
            <Text style={styles.back}>Change number</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 40 },
  hint: { fontSize: 14, color: '#555', marginBottom: 12 },
  input: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 8,
    padding: 14, fontSize: 16, marginBottom: 16,
  },
  btn: {
    backgroundColor: '#1a1a1a', borderRadius: 8,
    padding: 16, alignItems: 'center',
  },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  back: { textAlign: 'center', marginTop: 16, color: '#666' },
});
