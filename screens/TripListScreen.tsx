import { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../store/authStore';
import { useTripsStore } from '../store/tripsStore';
import { Trip } from '../types';
import TripDetailScreen from './TripDetailScreen';

function TripCard({ trip, onPress }: { trip: Trip; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.row}>
        <Text style={styles.lr}>{trip.lr_number}</Text>
        <Text style={[styles.badge, trip.status === 'IN_TRANSIT' ? styles.transit : styles.created]}>
          {trip.status === 'IN_TRANSIT' ? 'In Transit' : 'Not Started'}
        </Text>
      </View>
      <Text style={styles.route}>{trip.origin}  →  {trip.destination}</Text>
      <Text style={styles.goods} numberOfLines={1}>{trip.goods_description}</Text>
    </TouchableOpacity>
  );
}

export default function TripListScreen() {
  const insets = useSafeAreaInsets();
  const { driver } = useAuthStore();
  const { trips, loading, fetchTrips } = useTripsStore();
  const [selected, setSelected] = useState<Trip | null>(null);

  useEffect(() => {
    if (driver?.id) fetchTrips(driver.id);
  }, [driver?.id]);

  if (selected) {
    return <TripDetailScreen trip={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Text style={styles.header}>My Trips</Text>
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={trips}
          keyExtractor={(t) => t.id}
          renderItem={({ item }) => <TripCard trip={item} onPress={() => setSelected(item)} />}
          contentContainerStyle={trips.length === 0 && styles.empty}
          ListEmptyComponent={<Text style={styles.emptyText}>No active trips assigned.</Text>}
          onRefresh={() => driver?.id && fetchTrips(driver.id)}
          refreshing={loading}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { fontSize: 22, fontWeight: '700', padding: 16 },
  card: {
    backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 12,
    borderRadius: 10, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  lr: { fontSize: 16, fontWeight: '700' },
  badge: { fontSize: 12, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  transit: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  created: { backgroundColor: '#fef9c3', color: '#854d0e' },
  route: { fontSize: 14, color: '#333', marginBottom: 4 },
  goods: { fontSize: 13, color: '#888' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#999', fontSize: 15 },
});
