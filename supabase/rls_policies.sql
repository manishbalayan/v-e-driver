-- ============================================================
-- HELPER: resolves auth.uid() → drivers.id for the session
-- ============================================================
CREATE OR REPLACE FUNCTION auth.driver_id()
RETURNS UUID
LANGUAGE SQL STABLE
AS $$
  SELECT id FROM drivers WHERE auth_user_id = auth.uid() LIMIT 1;
$$;

-- ============================================================
-- drivers
-- ============================================================
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- Driver can only read their own row
CREATE POLICY "driver: select own row"
  ON drivers FOR SELECT
  USING (id = auth.driver_id());

-- ============================================================
-- trips
-- ============================================================
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;

-- Driver can only read trips assigned to them
CREATE POLICY "driver: select own trips"
  ON trips FOR SELECT
  USING (driver_id = auth.driver_id());

-- Driver can only update their own trips.
-- Column restriction (status only) is enforced via GRANT below — RLS cannot restrict columns.
CREATE POLICY "driver: update own trip status"
  ON trips FOR UPDATE
  USING (driver_id = auth.driver_id())
  WITH CHECK (
    driver_id = auth.driver_id()
    AND status IN ('LR_CREATED', 'IN_TRANSIT', 'DELIVERED', 'SETTLED')
  );

-- Revoke all column UPDATE rights from authenticated role, then grant only status
REVOKE UPDATE ON trips FROM authenticated;
GRANT UPDATE (status) ON trips TO authenticated;

-- ============================================================
-- trip_photos
-- ============================================================
ALTER TABLE trip_photos ENABLE ROW LEVEL SECURITY;

-- Driver can read photos for their trips
CREATE POLICY "driver: select own trip photos"
  ON trip_photos FOR SELECT
  USING (
    trip_id IN (
      SELECT id FROM trips WHERE driver_id = auth.driver_id()
    )
  );

-- Driver can only insert photos for their own trips
CREATE POLICY "driver: insert own trip photos"
  ON trip_photos FOR INSERT
  WITH CHECK (
    trip_id IN (
      SELECT id FROM trips WHERE driver_id = auth.driver_id()
    )
  );

-- ============================================================
-- location_updates
-- ============================================================
ALTER TABLE location_updates ENABLE ROW LEVEL SECURITY;

-- Driver can only insert location pings for their own active trips
CREATE POLICY "driver: insert own location updates"
  ON location_updates FOR INSERT
  WITH CHECK (
    trip_id IN (
      SELECT id FROM trips
      WHERE driver_id = auth.driver_id()
        AND status = 'IN_TRANSIT'
    )
  );

-- Driver can read location updates only for their own trips
CREATE POLICY "driver: select own location updates"
  ON location_updates FOR SELECT
  USING (
    trip_id IN (
      SELECT id FROM trips WHERE driver_id = auth.driver_id()
    )
  );

-- ============================================================
-- PERFORMANCE
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_trips_driver_id ON trips (driver_id);

-- ============================================================
-- STORAGE SECURITY NOTE
-- ============================================================
-- Current setup: trip-photos bucket is PUBLIC (MVP only).
-- For production:
--   1. Set bucket to PRIVATE in Supabase dashboard
--   2. Replace getPublicUrl() with createSignedUrl() in photoService.ts:
--        supabase.storage.from('trip-photos').createSignedUrl(path, 3600)
--   3. Add a storage RLS policy so only the owning driver can upload:
--        (storage.foldername(name))[1] = auth.driver_id()::text
