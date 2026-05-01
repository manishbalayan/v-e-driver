import { create } from 'zustand';
import { Trip } from '../types';
import { fetchAssignedTrips } from '../services/trips';

interface TripsState {
  trips: Trip[];
  loading: boolean;
  fetchTrips: (driverId: string) => Promise<void>;
}

export const useTripsStore = create<TripsState>((set) => ({
  trips: [],
  loading: false,
  fetchTrips: async (driverId) => {
    set({ loading: true });
    try {
      const trips = await fetchAssignedTrips(driverId);
      set({ trips });
    } finally {
      set({ loading: false });
    }
  },
}));
