import { supabase } from './supabase';
import { Trip } from '../types';

export async function fetchAssignedTrips(driverId: string): Promise<Trip[]> {
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .eq('driver_id', driverId)
    .in('status', ['LR_CREATED', 'IN_TRANSIT'])
    .order('created_at', { ascending: false });

  if (error) {
    console.error(error);
    return [];
  }
  return data as Trip[];
}
