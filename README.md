# Vypaar Express — Driver App

React Native (Expo) companion app for the Vypaar Express logistics platform. Drivers use this app to manage assigned trips, update statuses, upload photos, and share live location.

## Features

- Phone OTP login via Supabase Auth
- View assigned trips (LR_CREATED, IN_TRANSIT)
- Start trip and mark delivered with status sync
- Upload Loading, Unloading, and POD photos to Supabase Storage
- Live foreground location tracking during transit
- Row-level security — drivers access only their own data

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React Native (Expo SDK 54) |
| Backend | Supabase (Auth, PostgreSQL, Storage, Realtime) |
| State | Zustand |
| Language | TypeScript |

---

## Prerequisites

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- Expo Go app on a physical device, or an Android/iOS emulator
- A Supabase project with the Fleet Manager schema already applied

---

## Environment Setup

Create a `.env` file in the project root:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Then update `services/supabase.ts` to read from env:

```ts
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;
```

---

## Installation

```bash
npm install
npx expo start
```

---

## Running the App

| Target | Command |
|---|---|
| Expo Go (physical device) | Scan QR code from `npx expo start` |
| Android emulator | Press `a` in the Expo CLI |
| iOS simulator | Press `i` in the Expo CLI |

---

## Supabase Setup

Run the following in the **Supabase SQL Editor** in order.

### 1. Add `auth_user_id` to drivers table

```sql
ALTER TABLE drivers
  ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id);
```

### 2. Create `location_updates` table

```sql
CREATE TABLE location_updates (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id    UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  lat        FLOAT NOT NULL,
  lng        FLOAT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_location_updates_trip ON location_updates (trip_id, created_at DESC);
```

### 3. Apply RLS policies

Run the full contents of [`supabase/rls_policies.sql`](./supabase/rls_policies.sql).

This file:
- Enables RLS on `drivers`, `trips`, `trip_photos`, `location_updates`
- Creates an `auth.driver_id()` helper function
- Restricts all driver access to their own data
- Limits trip updates to the `status` column only

### 4. Storage bucket

- Go to **Supabase Dashboard → Storage**
- Create a bucket named `trip-photos`
- Set it to **Public** (required for MVP — see Limitations)

---

## Project Structure

```
├── App.tsx                  # Entry point, session restore, root navigation
├── screens/
│   ├── LoginScreen.tsx      # Phone + OTP login flow
│   ├── TripListScreen.tsx   # List of active assigned trips
│   └── TripDetailScreen.tsx # Trip info, status actions, photo uploads
├── services/
│   ├── supabase.ts          # Supabase client (AsyncStorage session)
│   ├── auth.ts              # OTP send/verify, session restore, sign out
│   ├── trips.ts             # Fetch assigned trips
│   ├── tripActions.ts       # Status updates + driver/truck sync
│   ├── photoService.ts      # Image picker + Supabase Storage upload
│   └── locationService.ts   # Foreground GPS tracking interval
├── store/
│   ├── authStore.ts         # driver, session, loading state
│   └── tripsStore.ts        # trips array, loading, fetchTrips()
├── types/
│   └── index.ts             # Driver, Truck, Trip, TripPhoto interfaces
└── supabase/
    └── rls_policies.sql     # All RLS policies and column grants
```

---

## Testing Flow

1. **Login** — Enter a phone number registered in the `drivers` table. Enter the OTP received via SMS.
2. **Trip list** — Trips with status `LR_CREATED` or `IN_TRANSIT` appear automatically.
3. **Start trip** — Tap a trip → tap **Start Trip** → confirm. Status updates to `IN_TRANSIT` and location tracking begins.
4. **Upload photos** — Tap **Upload LOADING / UNLOADING / POD Photo** to pick an image. Verify the record appears in the `trip_photos` table in the Supabase dashboard.
5. **Mark delivered** — Tap **Mark Delivered** → confirm. Trip status becomes `DELIVERED`, driver and truck statuses revert to `AVAILABLE`, location tracking stops.
6. **Verify** — In the Supabase dashboard, check `trips`, `drivers`, `trucks`, `trip_photos`, and `location_updates` tables to confirm all updates landed correctly.

---

## Limitations & Production Notes

**Location tracking is foreground-only.**
The GPS interval pauses when the app is backgrounded. Background tracking requires `expo-task-manager` and registering a background location task — not yet implemented.

**Storage bucket is public (MVP).**
Any URL to a photo in `trip-photos` is publicly accessible without authentication. For production:
1. Set the bucket to **Private** in Supabase dashboard
2. Replace `getPublicUrl()` with `createSignedUrl(path, 3600)` in `services/photoService.ts`
3. Add a storage RLS policy scoped to the uploading driver

**No column-level DB enum on `status`.**
The RLS `WITH CHECK` validates status values in (`LR_CREATED`, `IN_TRANSIT`, `DELIVERED`, `SETTLED`). For stronger enforcement, add a Postgres check constraint:
```sql
ALTER TABLE trips ADD CONSTRAINT trips_status_check
  CHECK (status IN ('LR_CREATED', 'IN_TRANSIT', 'DELIVERED', 'SETTLED'));
```

**Driver → Fleet Manager RLS coexistence.**
These policies apply to the `authenticated` role. If the Fleet Manager app also uses `authenticated` (not `service_role`), its policies must be reviewed to avoid conflicts.
