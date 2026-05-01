export interface Driver {
  id: string;
  tenant_id: string;
  name: string;
  phone: string;
  license_number: string;
  license_expiry: string;
  status: 'AVAILABLE' | 'ON_TRIP';
  driver_tag: 'Company' | 'Market' | 'Custom';
  custom_driver_tag?: string;
}

export interface Truck {
  id: string;
  tenant_id: string;
  registration_number: string;
  truck_type: string;
  status: 'AVAILABLE' | 'ON_TRIP';
}

export type TripStatus = 'LR_CREATED' | 'IN_TRANSIT' | 'DELIVERED' | 'SETTLED';

export interface Trip {
  id: string;
  tenant_id: string;
  lr_number: string;
  truck_id: string;
  driver_id: string;
  status: TripStatus;
  origin: string;
  destination: string;
  senders: { name: string; phone: string }[];
  receivers: { name: string; phone: string }[];
  receiver_name: string;
  receiver_phone: string;
  goods_description: string;
  weight_kg: number;
  freight_amount: number;
  goods_value: number | null;
  ewaybill_required: boolean;
  lr_pdf_url: string | null;
  created_at: string;
}

export type PhotoType = 'LOADING' | 'UNLOADING' | 'POD';

export interface TripPhoto {
  id: string;
  trip_id: string;
  photo_type: PhotoType;
  photo_url: string;
  created_at: string;
}
