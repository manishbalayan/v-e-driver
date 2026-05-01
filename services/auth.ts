import { supabase } from './supabase';
import { Driver } from '../types';
import { stopLocationTracking } from './locationService';

export async function sendOTP(phone: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({ phone });
  if (error) throw error;
}

export async function verifyOTP(phone: string, token: string): Promise<Driver> {
  const { data: sessionData, error: verifyError } = await supabase.auth.verifyOtp({
    phone,
    token,
    type: 'sms',
  });
  if (verifyError) throw verifyError;

  const uid = sessionData.user?.id;
  if (!uid) throw new Error('No user returned after OTP verification');

  // Fetch driver by phone
  const { data: driver, error: fetchError } = await supabase
    .from('drivers')
    .select('*')
    .eq('phone', phone)
    .single();

  if (fetchError || !driver) throw new Error('Driver not found for this phone number');

  // Link auth_user_id if not yet set
  if (!driver.auth_user_id) {
    const { error: updateError } = await supabase
      .from('drivers')
      .update({ auth_user_id: uid })
      .eq('id', driver.id);
    if (updateError) throw updateError;
    driver.auth_user_id = uid;
  }

  return driver as Driver;
}

export async function restoreSession(): Promise<Driver | null> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;

  const { data: driver } = await supabase
    .from('drivers')
    .select('*')
    .eq('auth_user_id', session.user.id)
    .single();

  return driver ?? null;
}

export async function signOut(): Promise<void> {
  stopLocationTracking();
  await supabase.auth.signOut();
}
