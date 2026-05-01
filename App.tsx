import 'react-native-url-polyfill/auto';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { useAuthStore } from './store/authStore';
import { restoreSession } from './services/auth';
import { supabase } from './services/supabase';
import LoginScreen from './screens/LoginScreen';
import TripListScreen from './screens/TripListScreen';

export default function App() {
  const { driver, session, setDriver, setSession, setLoading, loading } = useAuthStore();

  useEffect(() => {
    setLoading(true);
    restoreSession()
      .then(async (d) => {
        if (d) {
          const { data: { session: s } } = await supabase.auth.getSession();
          setSession(s);
          setDriver(d);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <SafeAreaProvider>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      {!driver || !session ? (
        <LoginScreen />
      ) : (
        <TripListScreen />
      )}
    </SafeAreaProvider>
  );
}
