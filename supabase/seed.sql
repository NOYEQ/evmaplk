-- ============================================================================
-- EVMapLK — Curated Starter Dataset for Sri Lanka
-- Note: Coordinates reflect approximate public city/hub locations for MVP
-- seeding; verify exact bay coordinates before wide public announcement.
-- ============================================================================

INSERT INTO public.stations (
  id, slug, name, network, city, city_slug, corridors, address,
  lat, lng, google_maps_url, is_24_hours, is_verified,
  current_status, last_verified_at, metadata
) VALUES
  (
    '10000000-0000-4000-8000-000000000001',
    'chargenet-colombo-liberty-plaza',
    'chargeNET Liberty Plaza Fast Hub',
    'chargeNET',
    'Colombo',
    'colombo',
    ARRAY['colombo-kandy', 'colombo-galle', 'colombo-negombo-airport'],
    'R. A. De Mel Mawatha, Colombo 03',
    6.9114, 79.8516,
    'https://www.google.com/maps/search/?api=1&query=6.9114,79.8516',
    true, true,
    'working', now() - interval '45 minutes',
    '{"amenities":["Coffee Shop","Restrooms","Mall Parking"],"parkingNotes":"Basement bay B1 near elevator","operatorApp":"chargeNET App","pricingNote":"LKR 110/kWh DC Fast"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'volt-charge-colombo-one-galle-face',
    'Volt Charge One Galle Face',
    'Volt Charge',
    'Colombo',
    'colombo',
    ARRAY['colombo-galle', 'colombo-negombo-airport'],
    '1A Centre Road, Galle Face, Colombo 02',
    6.9271, 79.8449,
    'https://www.google.com/maps/search/?api=1&query=6.9271,79.8449',
    false, true,
    'queue', now() - interval '2 hours',
    '{"amenities":["Dining","Restrooms","Covered Parking"],"parkingNotes":"Level P2 EV Zone — busy 6pm-9pm","operatorApp":"Volt Charge"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    'leco-colombo-battaramulla',
    'LECO Solar EV Station Battaramulla',
    'LECO',
    'Colombo',
    'colombo',
    ARRAY['colombo-kandy', 'southern-expressway'],
    'Kaduwela Road, Battaramulla, Colombo',
    6.9012, 79.9182,
    'https://www.google.com/maps/search/?api=1&query=6.9012,79.9182',
    true, true,
    'working', now() - interval '6 hours',
    '{"amenities":["Solar Canopy","24/7 Security"],"parkingNotes":"Direct road access, easy turn-in for SUVs","pricingNote":"RFID / QR payment"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    'chargenet-panadura-galle-road',
    'chargeNET Panadura Town Hub',
    'chargeNET',
    'Panadura',
    'panadura',
    ARRAY['colombo-galle'],
    'Galle Road, Panadura',
    6.7132, 79.9074,
    'https://www.google.com/maps/search/?api=1&query=6.7132,79.9074',
    true, true,
    'working', now() - interval '3 hours',
    '{"amenities":["Supermarket","ATM"],"parkingNotes":"2 dedicated bays in front lot","operatorApp":"chargeNET App"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000005',
    'expressway-welipenna-service-area-south',
    'Southern Expressway Welipenna Service Area',
    'chargeNET',
    'Welipenna',
    'welipenna',
    ARRAY['southern-expressway'],
    'E01 Southern Expressway, Canowin Arcade, Welipenna',
    6.4472, 80.1235,
    'https://www.google.com/maps/search/?api=1&query=6.4472,80.1235',
    true, true,
    'working', now() - interval '1 hour',
    '{"amenities":["Food Court","Restrooms","24/7 Fuel & EV"],"parkingNotes":"Both Colombo-bound and Matara-bound arcades have chargers"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000006',
    'chargenet-galle-fort-gateway',
    'chargeNET Galle Fort Gateway',
    'chargeNET',
    'Galle',
    'galle',
    ARRAY['colombo-galle', 'southern-expressway'],
    'Wakwella Road, Galle',
    6.0367, 80.2170,
    'https://www.google.com/maps/search/?api=1&query=6.0367,80.2170',
    true, true,
    'working', now() - interval '10 hours',
    '{"amenities":["Cafe","Restrooms"],"parkingNotes":"5 min drive to Galle Fort","operatorApp":"chargeNET App"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000007',
    'villa-unawatuna-palm-bay-charger',
    'Palm Bay Boutique Villa Unawatuna',
    'Hospitality',
    'Galle',
    'galle',
    ARRAY['colombo-galle'],
    'Matara Road, Unawatuna, Galle',
    6.0120, 80.2494,
    'https://www.google.com/maps/search/?api=1&query=6.0120,80.2494',
    false, true,
    'unknown', NULL,
    '{"amenities":["Restaurant","Wi-Fi","Pool"],"parkingNotes":"Free for dining/staying guests; call ahead for walk-ins","phone":"+94 91 224 0000"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000008',
    'volt-charge-matara-polhena',
    'Volt Charge Matara Coastal Hub',
    'Volt Charge',
    'Matara',
    'matara',
    ARRAY['southern-expressway', 'colombo-galle'],
    'Anagarika Dharmapala Mawatha, Matara',
    5.9485, 80.5353,
    'https://www.google.com/maps/search/?api=1&query=5.9485,80.5353',
    true, true,
    'offline', now() - interval '3 hours',
    '{"amenities":["Mini Mart","Restrooms"],"parkingNotes":"DC port reported offline; AC Type 2 still working"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000009',
    'chargenet-kegalle-highway-rest',
    'chargeNET Kegalle Colombo-Kandy Stop',
    'chargeNET',
    'Kegalle',
    'kegalle',
    ARRAY['colombo-kandy'],
    'A1 Colombo-Kandy Road, Kegalle',
    7.2513, 80.3464,
    'https://www.google.com/maps/search/?api=1&query=7.2513,80.3464',
    true, true,
    'working', now() - interval '2 hours',
    '{"amenities":["Bakery","Restrooms","Shade"],"parkingNotes":"Key mid-route top-up before Kadugannawa climb"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000010',
    'chargenet-kandy-william-gopallawa',
    'chargeNET Kandy City Hub',
    'chargeNET',
    'Kandy',
    'kandy',
    ARRAY['colombo-kandy', 'kandy-nuwara-eliya'],
    'William Gopallawa Mawatha, Kandy',
    7.2906, 80.6337,
    'https://www.google.com/maps/search/?api=1&query=7.2906,80.6337',
    true, true,
    'working', now() - interval '1 hour',
    '{"amenities":["Supermarket","Coffee","Restrooms"],"parkingNotes":"Dedicated EV bays behind main entrance","operatorApp":"chargeNET App"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000011',
    'ev-lanka-peradeniya-junction',
    'EV Lanka Peradeniya Fast Charge',
    'EV Lanka',
    'Kandy',
    'kandy',
    ARRAY['colombo-kandy', 'kandy-nuwara-eliya'],
    'Peradeniya Road, Peradeniya, Kandy',
    7.2699, 80.5938,
    'https://www.google.com/maps/search/?api=1&query=7.2699,80.5938',
    false, true,
    'blocked', now() - interval '2 hours',
    '{"amenities":["Pharmacy","Tea Shop"],"parkingNotes":"Tight street-side bay — watch for parked vans"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000012',
    'ramboda-falls-view-destination-charge',
    'Ramboda Hill Stop Destination Charger',
    'Hospitality',
    'Nuwara Eliya',
    'nuwara-eliya',
    ARRAY['kandy-nuwara-eliya'],
    'A5 Peradeniya-Badulla Road, Ramboda',
    7.0568, 80.7016,
    'https://www.google.com/maps/search/?api=1&query=7.0568,80.7016',
    false, true,
    'working', now() - interval '14 hours',
    '{"amenities":["Restaurant","Scenic View","Restrooms"],"parkingNotes":"Essential mountain climb top-up; bring Type 2 cable"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000013',
    'nuwara-eliya-gregory-lake-charger',
    'Gregory Lake EV Charging Point',
    'chargeNET',
    'Nuwara Eliya',
    'nuwara-eliya',
    ARRAY['kandy-nuwara-eliya'],
    'Badulla Road, near Gregory Lake, Nuwara Eliya',
    6.9577, 80.7825,
    'https://www.google.com/maps/search/?api=1&query=6.9577,80.7825',
    true, true,
    'working', now() - interval '30 hours',
    '{"amenities":["Cafe","Hotel Lobby","Parking"],"parkingNotes":"Open 24/7; night temperatures drop to 12°C"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000014',
    'negombo-katunayake-airport-hub',
    'Katunayake Airport Gateway Fast Hub',
    'Volt Charge',
    'Negombo',
    'negombo',
    ARRAY['colombo-negombo-airport'],
    'Colombo-Negombo Road, Seeduwa / Katunayake',
    7.1808, 79.8841,
    'https://www.google.com/maps/search/?api=1&query=7.1808,79.8841',
    true, true,
    'working', now() - interval '50 minutes',
    '{"amenities":["24/7 Coffee","Restrooms","Airport Shuttle Access"],"parkingNotes":"Ideal for airport pickups and drops"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000015',
    'kurunegala-central-expressway-hub',
    'Kurunegala Expressway EV Hub',
    'chargeNET',
    'Kurunegala',
    'kurunegala',
    ARRAY['colombo-dambulla-anuradhapura', 'colombo-kandy'],
    'Colombo Road, near E04 Interchange, Kurunegala',
    7.4863, 80.3623,
    'https://www.google.com/maps/search/?api=1&query=7.4863,80.3623',
    true, true,
    'working', now() - interval '5 hours',
    '{"amenities":["Dining","Restrooms","Supermarket"],"parkingNotes":"Easy exit off Central Expressway"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000016',
    'dambulla-cultural-triangle-hub',
    'Dambulla Cultural Triangle Fast Charge',
    'chargeNET',
    'Dambulla',
    'dambulla',
    ARRAY['colombo-dambulla-anuradhapura'],
    'Kandy-Jaffna Highway (A9), Dambulla',
    7.8731, 80.6517,
    'https://www.google.com/maps/search/?api=1&query=7.8731,80.6517',
    true, true,
    'working', now() - interval '18 hours',
    '{"amenities":["Restaurant","Restrooms","Shaded Bays"],"parkingNotes":"Main hub for Sigiriya, Habarana & Anuradhapura trips"}'::jsonb
  ),
  (
    '10000000-0000-4000-8000-000000000017',
    'anuradhapura-new-town-ev-station',
    'Anuradhapura New Town EV Station',
    'Independent',
    'Anuradhapura',
    'anuradhapura',
    ARRAY['colombo-dambulla-anuradhapura'],
    'Maithripala Senanayake Mawatha, Anuradhapura',
    8.3114, 80.4037,
    'https://www.google.com/maps/search/?api=1&query=8.3114,80.4037',
    false, true,
    'working', now() - interval '36 hours',
    '{"amenities":["Guest House","Water Refill"],"parkingNotes":"Supports cars plus 3-wheeler / e-bike charging"}'::jsonb
  )
ON CONFLICT (slug) DO NOTHING;

-- Connectors for seeded stations
INSERT INTO public.connectors (station_id, type, power_kw, port_count, current_type)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'CCS2', 60.00, 2, 'DC'),
  ('10000000-0000-4000-8000-000000000001', 'CHAdeMO', 50.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000001', 'Type 2', 22.00, 2, 'AC'),

  ('10000000-0000-4000-8000-000000000002', 'CCS2', 50.00, 2, 'DC'),
  ('10000000-0000-4000-8000-000000000002', 'GB/T', 60.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000002', 'Type 2', 11.00, 4, 'AC'),

  ('10000000-0000-4000-8000-000000000003', 'CCS2', 30.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000003', 'CHAdeMO', 30.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000003', 'E-Bike / 3-Wheeler', 3.30, 2, 'AC'),

  ('10000000-0000-4000-8000-000000000004', 'CCS2', 30.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000004', 'CHAdeMO', 30.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000004', 'Type 2', 7.40, 1, 'AC'),

  ('10000000-0000-4000-8000-000000000005', 'CCS2', 60.00, 2, 'DC'),
  ('10000000-0000-4000-8000-000000000005', 'CHAdeMO', 50.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000005', 'GB/T', 60.00, 1, 'DC'),

  ('10000000-0000-4000-8000-000000000006', 'CCS2', 50.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000006', 'CHAdeMO', 50.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000006', 'Type 2', 7.40, 2, 'AC'),

  ('10000000-0000-4000-8000-000000000007', 'Type 2', 7.40, 1, 'AC'),
  ('10000000-0000-4000-8000-000000000007', 'Wall Outlet (3.3kW)', 3.30, 2, 'AC'),

  ('10000000-0000-4000-8000-000000000008', 'CCS2', 50.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000008', 'Type 2', 22.00, 2, 'AC'),

  ('10000000-0000-4000-8000-000000000009', 'CCS2', 30.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000009', 'CHAdeMO', 30.00, 1, 'DC'),

  ('10000000-0000-4000-8000-000000000010', 'CCS2', 60.00, 2, 'DC'),
  ('10000000-0000-4000-8000-000000000010', 'CHAdeMO', 50.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000010', 'GB/T', 60.00, 1, 'DC'),

  ('10000000-0000-4000-8000-000000000011', 'CCS2', 30.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000011', 'Type 2', 7.40, 1, 'AC'),

  ('10000000-0000-4000-8000-000000000012', 'Type 2', 7.40, 2, 'AC'),
  ('10000000-0000-4000-8000-000000000012', 'Wall Outlet (3.3kW)', 3.30, 2, 'AC'),

  ('10000000-0000-4000-8000-000000000013', 'CCS2', 30.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000013', 'CHAdeMO', 30.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000013', 'Type 2', 7.40, 1, 'AC'),

  ('10000000-0000-4000-8000-000000000014', 'CCS2', 60.00, 2, 'DC'),
  ('10000000-0000-4000-8000-000000000014', 'GB/T', 60.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000014', 'Type 2', 22.00, 2, 'AC'),

  ('10000000-0000-4000-8000-000000000015', 'CCS2', 50.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000015', 'CHAdeMO', 50.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000015', 'Type 2', 11.00, 1, 'AC'),

  ('10000000-0000-4000-8000-000000000016', 'CCS2', 50.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000016', 'CHAdeMO', 30.00, 1, 'DC'),
  ('10000000-0000-4000-8000-000000000016', 'Type 2', 7.40, 2, 'AC'),

  ('10000000-0000-4000-8000-000000000017', 'Type 2', 7.40, 1, 'AC'),
  ('10000000-0000-4000-8000-000000000017', 'Wall Outlet (3.3kW)', 3.30, 2, 'AC'),
  ('10000000-0000-4000-8000-000000000017', 'E-Bike / 3-Wheeler', 3.30, 2, 'AC');

-- Sample initial check-ins
INSERT INTO public.check_ins (station_id, status, note, created_at)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'working', 'CCS2 bay 1 pulled 54kW cleanly on BYD Atto 3.', now() - interval '45 minutes'),
  ('10000000-0000-4000-8000-000000000002', 'queue', '2 cars waiting for DC fast, Type 2 AC bays open.', now() - interval '2 hours'),
  ('10000000-0000-4000-8000-000000000005', 'working', 'Both CCS2 units online on southbound arcade.', now() - interval '1 hour'),
  ('10000000-0000-4000-8000-000000000008', 'offline', 'DC screen showing breaker fault; AC Type 2 still charging.', now() - interval '3 hours'),
  ('10000000-0000-4000-8000-000000000010', 'working', 'Quick handshake on CHAdeMO 42kW, zero queue.', now() - interval '1 hour'),
  ('10000000-0000-4000-8000-000000000011', 'blocked', 'Delivery van parked across bay, guard called to move it.', now() - interval '2 hours'),
  ('10000000-0000-4000-8000-000000000014', 'working', 'GB/T 60kW running smooth, great coffee next door.', now() - interval '50 minutes');
