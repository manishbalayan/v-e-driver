import * as Location from 'expo-location';
import { supabase } from './supabase';

const INTERVAL_MS = 12000;
let _timer: ReturnType<typeof setInterval> | null = null;

export async function startLocationTracking(tripId: string): Promise<void> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new Error('Location permission denied');

  if (_timer) clearInterval(_timer);

  async function ping() {
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { error } = await supabase.from('location_updates').insert({
        trip_id: tripId,
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
      });
      if (error) console.error('Location insert failed:', error.message);
    } catch (e) {
      console.error('Location ping error:', e);
    }
  }

  await ping(); // immediate first ping
  _timer = setInterval(ping, INTERVAL_MS);
}

export function stopLocationTracking(): void {
  if (_timer) {
    clearInterval(_timer);
    _timer = null;
  }
}
