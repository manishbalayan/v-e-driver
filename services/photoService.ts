import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supabase';
import { PhotoType } from '../types';

export async function pickImage(): Promise<ImagePicker.ImagePickerAsset | null> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    const cam = await ImagePicker.requestCameraPermissionsAsync();
    if (cam.status !== 'granted') throw new Error('Camera and gallery permissions denied');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.7,
    allowsEditing: false,
  });

  return result.canceled ? null : result.assets[0];
}

export async function uploadTripPhoto(
  tripId: string,
  tenantId: string,
  type: PhotoType,
  asset: ImagePicker.ImagePickerAsset,
): Promise<void> {
  const timestamp = Date.now();
  const path = `${tenantId}/${tripId}-${type}-${timestamp}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from('trip-photos')
    .upload(path, { uri: asset.uri, type: 'image/jpeg', name: path } as any, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (uploadError) {
    console.error('Storage upload failed:', uploadError);
    throw new Error(`Upload failed: ${uploadError.message}`);
  }

  const { data: urlData } = supabase.storage.from('trip-photos').getPublicUrl(path);

  const { error: dbError } = await supabase.from('trip_photos').insert({
    trip_id: tripId,
    photo_type: type,
    photo_url: urlData.publicUrl,
  });

  if (dbError) {
    // Upload succeeded but DB record failed — log path so it can be reconciled manually
    console.error(`DB insert failed for uploaded file: trip-photos/${path}`, dbError);
    throw new Error(`Photo record failed: ${dbError.message}`);
  }
}
