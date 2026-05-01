import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Trip, PhotoType } from '../types';
import { updateTripStatus } from '../services/tripActions';
import { pickImage, uploadTripPhoto } from '../services/photoService';
import { startLocationTracking, stopLocationTracking } from '../services/locationService';
import { useTripsStore } from '../store/tripsStore';
import { useAuthStore } from '../store/authStore';

interface Props {
  trip: Trip;
  onBack: () => void;
}

export default function TripDetailScreen({ trip, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const [statusLoading, setStatusLoading] = useState(false);
  const [uploadingType, setUploadingType] = useState<PhotoType | null>(null);
  const { driver } = useAuthStore();
  const { fetchTrips } = useTripsStore();

  // Stop tracking if user navigates away without completing the trip
  useEffect(() => {
    return () => { stopLocationTracking(); };
  }, []);

  async function handleStatusUpdate() {
    const nextStatus = trip.status === 'LR_CREATED' ? 'IN_TRANSIT' : 'DELIVERED';
    const label = nextStatus === 'IN_TRANSIT' ? 'Start Trip' : 'Mark Delivered';

    Alert.alert(label, `Confirm: ${label}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          setStatusLoading(true);
          try {
            await updateTripStatus(
              trip.id,
              nextStatus,
              nextStatus === 'DELIVERED' ? driver!.id : undefined,
              nextStatus === 'DELIVERED' ? trip.truck_id : undefined,
            );
            if (nextStatus === 'IN_TRANSIT') {
              startLocationTracking(trip.id).catch((e) =>
                console.error('Location tracking failed to start:', e.message)
              );
            } else if (nextStatus === 'DELIVERED') {
              stopLocationTracking();
            }
            if (driver?.id) await fetchTrips(driver.id);
            onBack();
          } catch (e: any) {
            Alert.alert('Update Failed', e.message);
          } finally {
            setStatusLoading(false);
          }
        },
      },
    ]);
  }

  async function handlePhotoUpload(type: PhotoType) {
    try {
      const asset = await pickImage();
      if (!asset) return;
      setUploadingType(type);
      await uploadTripPhoto(trip.id, trip.tenant_id, type, asset);
      Alert.alert('Success', `${type} photo uploaded.`);
    } catch (e: any) {
      Alert.alert('Upload Failed', e.message);
    } finally {
      setUploadingType(null);
    }
  }

  const canAct = trip.status === 'LR_CREATED' || trip.status === 'IN_TRANSIT';
  const btnLabel = trip.status === 'LR_CREATED' ? 'Start Trip' : 'Mark Delivered';
  const busy = statusLoading || uploadingType !== null;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn} disabled={busy}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.row}>
          <Text style={styles.lr}>{trip.lr_number}</Text>
          <Text style={[styles.badge, trip.status === 'IN_TRANSIT' ? styles.transit : styles.created]}>
            {trip.status === 'IN_TRANSIT' ? 'In Transit' : 'Not Started'}
          </Text>
        </View>

        <Text style={styles.route}>{trip.origin}  →  {trip.destination}</Text>
        <View style={styles.divider} />

        <Row label="Goods" value={trip.goods_description} />
        <Row label="Weight" value={`${trip.weight_kg} kg`} />
        <Row label="Freight" value={`₹${trip.freight_amount}`} />
        {trip.ewaybill_required && <Row label="E-Way Bill" value="Required" />}

        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Photos</Text>

        {(['LOADING', 'UNLOADING', 'POD'] as PhotoType[]).map((type) => (
          <TouchableOpacity
            key={type}
            style={[styles.photoBtn, uploadingType === type && styles.btnDisabled]}
            onPress={() => handlePhotoUpload(type)}
            disabled={busy}
          >
            {uploadingType === type
              ? <ActivityIndicator color="#1a1a1a" />
              : <Text style={styles.photoBtnText}>Upload {type} Photo</Text>
            }
          </TouchableOpacity>
        ))}

        {canAct && (
          <TouchableOpacity
            style={[styles.btn, trip.status === 'IN_TRANSIT' && styles.btnDelivered, busy && styles.btnDisabled]}
            onPress={handleStatusUpdate}
            disabled={busy}
          >
            {statusLoading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.btnText}>{btnLabel}</Text>
            }
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  backBtn: { paddingHorizontal: 16, paddingVertical: 12 },
  backText: { fontSize: 16, color: '#1a1a1a' },
  content: { padding: 16, paddingBottom: 40 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  lr: { fontSize: 20, fontWeight: '700' },
  badge: { fontSize: 12, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  transit: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  created: { backgroundColor: '#fef9c3', color: '#854d0e' },
  route: { fontSize: 15, color: '#444', marginBottom: 16 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 16 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  label: { fontSize: 14, color: '#888' },
  value: { fontSize: 14, fontWeight: '500', color: '#1a1a1a', flexShrink: 1, textAlign: 'right' },
  sectionTitle: { fontSize: 15, fontWeight: '600', marginBottom: 12 },
  photoBtn: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 8,
    padding: 14, alignItems: 'center', marginBottom: 10,
  },
  photoBtnText: { fontSize: 14, color: '#1a1a1a' },
  btn: { marginTop: 8, backgroundColor: '#1a1a1a', borderRadius: 8, padding: 16, alignItems: 'center' },
  btnDelivered: { backgroundColor: '#16a34a' },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
