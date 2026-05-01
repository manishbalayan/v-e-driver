import { supabase } from './supabase';
import { TripStatus } from '../types';

export async function updateTripStatus(
  tripId: string,
  status: TripStatus,
  driverId?: string,
  truckId?: string,
): Promise<void> {
  const { error: tripError } = await supabase
    .from('trips')
    .update({ status })
    .eq('id', tripId);

  if (tripError) throw tripError;

  if (status === 'DELIVERED') {
    if (!driverId || !truckId) throw new Error('driverId and truckId required for DELIVERED');

    const [{ error: driverError }, { error: truckError }] = await Promise.all([
      supabase.from('drivers').update({ status: 'AVAILABLE' }).eq('id', driverId),
      supabase.from('trucks').update({ status: 'AVAILABLE' }).eq('id', truckId),
    ]);

    if (driverError) {
      console.error('Failed to update driver status:', driverError);
      throw new Error(`Driver status update failed: ${driverError.message}`);
    }
    if (truckError) {
      console.error('Failed to update truck status:', truckError);
      throw new Error(`Truck status update failed: ${truckError.message}`);
    }
  }
}
