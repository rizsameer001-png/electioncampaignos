import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;

async function setupLiveVolunteerGpsTables() {
  const connectionString = process.env.DATABASE_URL;

  console.log('========================================================================');
  console.log(' NEON POSTGRESQL: VOLUNTEER GPS & TELEMETRY TABLES SETUP');
  console.log('========================================================================');

  if (!connectionString) {
    console.error('❌ FAILURE: DATABASE_URL environment variable is not defined.');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes('sslmode=disable') ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000
  });

  const client = await pool.connect();
  console.log('✅ Connected to Neon PostgreSQL successfully.\n');

  try {
    console.log('📦 Creating Live Volunteer Telemetry & Canvassing Tables...');

    // 1. Volunteer Telemetry Master Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS volunteer_telemetries (
        id VARCHAR(100) PRIMARY KEY,
        volunteer_id VARCHAR(100) NOT NULL UNIQUE,
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(50) NOT NULL,
        email VARCHAR(255),
        avatar TEXT,
        role VARCHAR(100) DEFAULT 'Ground Canvasser',
        ward_id VARCHAR(100) NOT NULL,
        ward_name VARCHAR(255) NOT NULL,
        ward_code VARCHAR(50) DEFAULT 'W-01',
        assigned_booth_id VARCHAR(100) NOT NULL,
        assigned_booth VARCHAR(255) NOT NULL,
        status VARCHAR(50) DEFAULT 'Active Canvassing', -- 'Active Canvassing', 'Voter Survey', 'Pamphlet Drop', 'On Break', 'Offline', 'Dispatched'
        is_online BOOLEAN DEFAULT true,
        action_type VARCHAR(100) DEFAULT 'Door-to-Door Canvass',
        latitude NUMERIC(10, 7) NOT NULL,
        longitude NUMERIC(10, 7) NOT NULL,
        map_x INTEGER DEFAULT 300,
        map_y INTEGER DEFAULT 250,
        gps_accuracy NUMERIC(8, 2) DEFAULT 4.5,
        speed_kmh NUMERIC(6, 2) DEFAULT 3.8,
        heading NUMERIC(6, 2) DEFAULT 0.0,
        battery_level INTEGER DEFAULT 85,
        is_charging BOOLEAN DEFAULT false,
        signal_strength INTEGER DEFAULT 95,
        today_distance_km NUMERIC(8, 3) DEFAULT 4.250,
        doors_knocked INTEGER DEFAULT 42,
        voters_surveyed INTEGER DEFAULT 35,
        pamphlets_distributed INTEGER DEFAULT 110,
        supporter_count INTEGER DEFAULT 24,
        undecided_count INTEGER DEFAULT 8,
        opposition_count INTEGER DEFAULT 3,
        current_assignment TEXT DEFAULT 'Door-to-door Voter Canvassing in Assigned Ward',
        coverage_radius_meters INTEGER DEFAULT 450,
        device_model VARCHAR(150) DEFAULT 'Android Mobile GPS',
        last_ping_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_vol_telemetry_status ON volunteer_telemetries(status);
      CREATE INDEX IF NOT EXISTS idx_vol_telemetry_ward ON volunteer_telemetries(ward_id);
      CREATE INDEX IF NOT EXISTS idx_vol_telemetry_booth ON volunteer_telemetries(assigned_booth_id);

      -- 2. Location Breadcrumbs / GPS History Table
      CREATE TABLE IF NOT EXISTS volunteer_location_breadcrumbs (
        id SERIAL PRIMARY KEY,
        volunteer_id VARCHAR(100) NOT NULL REFERENCES volunteer_telemetries(volunteer_id) ON DELETE CASCADE,
        latitude NUMERIC(10, 7) NOT NULL,
        longitude NUMERIC(10, 7) NOT NULL,
        map_x INTEGER,
        map_y INTEGER,
        speed_kmh NUMERIC(6, 2),
        battery_level INTEGER,
        gps_accuracy NUMERIC(8, 2),
        label TEXT,
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_breadcrumbs_vol_time ON volunteer_location_breadcrumbs(volunteer_id, recorded_at DESC);

      -- 3. Live Canvass Logs (Door knocks & voter sentiments)
      CREATE TABLE IF NOT EXISTS canvass_logs (
        id SERIAL PRIMARY KEY,
        volunteer_id VARCHAR(100) NOT NULL,
        volunteer_name VARCHAR(255) NOT NULL,
        volunteer_phone VARCHAR(50) NOT NULL,
        voter_name VARCHAR(255),
        house_no VARCHAR(100),
        address TEXT,
        ward_id VARCHAR(100),
        ward_name VARCHAR(255),
        booth_number INTEGER,
        sentiment VARCHAR(50) NOT NULL, -- 'Supporter', 'Undecided', 'Opposition'
        issues_noted JSONB DEFAULT '[]'::jsonb,
        feedback_notes TEXT,
        latitude NUMERIC(10, 7),
        longitude NUMERIC(10, 7),
        battery_level_at_log INTEGER,
        logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_canvass_logs_vol ON canvass_logs(volunteer_id);
      CREATE INDEX IF NOT EXISTS idx_canvass_logs_sentiment ON canvass_logs(sentiment);
    `);

    console.log('✅ Tables created. Seeding initial volunteer telemetries and route breadcrumbs...');

    // Seed Real Volunteer Telemetry Roster
    const seedVolunteers = [
      {
        id: 'vol-gps-1',
        volunteer_id: 'vol-101',
        name: 'Rahul Kumar',
        phone: '+91 98765 43210',
        email: 'rahul.kumar@campaign.org',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        role: 'Booth Captain',
        ward_id: 'ward-14',
        ward_name: 'Dashaswamedh Ghat',
        ward_code: 'W-14',
        assigned_booth_id: 'BTH-110',
        assigned_booth: 'Booth #110 (Ghat Sanskrit School)',
        status: 'Active Canvassing',
        is_online: true,
        action_type: 'Door-to-Door Canvass',
        latitude: 25.3076,
        longitude: 83.0107,
        map_x: 355,
        map_y: 280,
        gps_accuracy: 3.8,
        speed_kmh: 4.2,
        battery_level: 72,
        is_charging: false,
        signal_strength: 96,
        today_distance_km: 8.140,
        doors_knocked: 86,
        voters_surveyed: 60,
        pamphlets_distributed: 180,
        supporter_count: 26,
        undecided_count: 9,
        opposition_count: 3,
        current_assignment: 'Door-to-door Voter Canvassing in Ghat Lanes',
        coverage_radius_meters: 450,
        device_model: 'OnePlus Nord CE 3 (GPS Active)',
        breadcrumbs: [
          { lat: 25.3090, lng: 83.0080, x: 330, y: 250, speed: 4.0, battery: 85, label: 'Shift Start (Ghat Entry)' },
          { lat: 25.3082, lng: 83.0095, x: 340, y: 265, speed: 3.9, battery: 80, label: 'Tea Stall Canvass (25 Voters)' },
          { lat: 25.3078, lng: 83.0102, x: 350, y: 275, speed: 4.3, battery: 76, label: '50 Doors Milestone' },
          { lat: 25.3076, lng: 83.0107, x: 355, y: 280, speed: 4.2, battery: 72, label: 'Current Position (Booth #110)' }
        ]
      },
      {
        id: 'vol-gps-2',
        volunteer_id: 'vol-102',
        name: 'Priya Sharma',
        phone: '+91 98765 12345',
        email: 'priya.sharma@campaign.org',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        role: 'Youth Outreach Coordinator',
        ward_id: 'ward-5',
        ward_name: 'Assi Ghat & BHU North',
        ward_code: 'W-05',
        assigned_booth_id: 'BTH-108',
        assigned_booth: 'Booth #108 (Assi Inter College)',
        status: 'Voter Survey',
        is_online: true,
        action_type: 'Youth & Student Survey',
        latitude: 25.2917,
        longitude: 82.9995,
        map_x: 395,
        map_y: 410,
        gps_accuracy: 4.1,
        speed_kmh: 3.8,
        battery_level: 89,
        is_charging: false,
        signal_strength: 98,
        today_distance_km: 6.420,
        doors_knocked: 64,
        voters_surveyed: 52,
        pamphlets_distributed: 160,
        supporter_count: 38,
        undecided_count: 11,
        opposition_count: 3,
        current_assignment: 'Youth Employment & Tech Policy Survey at Assi Hostel Gate',
        coverage_radius_meters: 500,
        device_model: 'Samsung Galaxy A54 (GPS Active)',
        breadcrumbs: [
          { lat: 25.2940, lng: 82.9970, x: 370, y: 360, speed: 3.6, battery: 98, label: 'Assi Crossing Check-in' },
          { lat: 25.2930, lng: 82.9985, x: 385, y: 380, speed: 3.8, battery: 94, label: 'Hostel Gate 2 Canvass' },
          { lat: 25.2917, lng: 82.9995, x: 395, y: 410, speed: 3.8, battery: 89, label: 'Current Position (Assi College)' }
        ]
      },
      {
        id: 'vol-gps-3',
        volunteer_id: 'vol-103',
        name: 'Mohd. Salim Ansari',
        phone: '+91 91234 56789',
        email: 'salim.ansari@campaign.org',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        role: 'Weavers Liaison Officer',
        ward_id: 'ward-21',
        ward_name: 'Madanpura Artisan Quarters',
        ward_code: 'W-21',
        assigned_booth_id: 'BTH-112',
        assigned_booth: 'Booth #112 (Madanpura Primary Center)',
        status: 'Active Canvassing',
        is_online: true,
        action_type: 'Weavers Mohalla Outreach',
        latitude: 25.3050,
        longitude: 83.0010,
        map_x: 255,
        map_y: 295,
        gps_accuracy: 5.0,
        speed_kmh: 2.9,
        battery_level: 65,
        is_charging: false,
        signal_strength: 92,
        today_distance_km: 5.180,
        doors_knocked: 58,
        voters_surveyed: 46,
        pamphlets_distributed: 130,
        supporter_count: 31,
        undecided_count: 12,
        opposition_count: 3,
        current_assignment: 'Handloom Electricity Subsidy Discussion with Master Weavers',
        coverage_radius_meters: 400,
        device_model: 'Redmi Note 13 Pro',
        breadcrumbs: [
          { lat: 25.3065, lng: 83.0030, x: 275, y: 280, speed: 3.1, battery: 82, label: 'Madanpura Chowk' },
          { lat: 25.3050, lng: 83.0010, x: 255, y: 295, speed: 2.9, battery: 65, label: 'Current Position (Handloom Cluster)' }
        ]
      },
      {
        id: 'vol-gps-4',
        volunteer_id: 'vol-104',
        name: 'Sunita Devi Patel',
        phone: '+91 94150 99881',
        email: 'sunita.patel@campaign.org',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
        role: 'Women Wing Field Lead',
        ward_id: 'ward-3',
        ward_name: 'Bhelupur Residential',
        ward_code: 'W-03',
        assigned_booth_id: 'BTH-105',
        assigned_booth: 'Booth #105 (Bhelupur Kanya Vidyalaya)',
        status: 'Active Canvassing',
        is_online: true,
        action_type: 'Self-Help Group (SHG) Outreach',
        latitude: 25.3005,
        longitude: 82.9912,
        map_x: 210,
        map_y: 330,
        gps_accuracy: 3.5,
        speed_kmh: 3.5,
        battery_level: 81,
        is_charging: false,
        signal_strength: 95,
        today_distance_km: 7.200,
        doors_knocked: 78,
        voters_surveyed: 58,
        pamphlets_distributed: 210,
        supporter_count: 42,
        undecided_count: 14,
        opposition_count: 2,
        current_assignment: 'LPG Subsidy & Drinking Water Survey in Bhelupur Colony',
        coverage_radius_meters: 500,
        device_model: 'Vivo V29 5G',
        breadcrumbs: [
          { lat: 25.3030, lng: 82.9890, x: 190, y: 310, speed: 3.7, battery: 95, label: 'SHG Hall Meeting' },
          { lat: 25.3005, lng: 82.9912, x: 210, y: 330, speed: 3.5, battery: 81, label: 'Current Position (Colony Lane 4)' }
        ]
      },
      {
        id: 'vol-gps-5',
        volunteer_id: 'vol-105',
        name: 'Vikas Pandey',
        phone: '+91 97920 11223',
        email: 'vikas.pandey@campaign.org',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        role: 'Senior Citizen Helper',
        ward_id: 'ward-8',
        ward_name: 'Cantonment & Nadesar',
        ward_code: 'W-08',
        assigned_booth_id: 'BTH-102',
        assigned_booth: 'Booth #102 (Cantt High School)',
        status: 'Pamphlet Drop',
        is_online: true,
        action_type: 'Senior Citizen Registration',
        latitude: 25.3340,
        longitude: 82.9850,
        map_x: 180,
        map_y: 110,
        gps_accuracy: 4.2,
        speed_kmh: 4.8,
        battery_level: 54,
        is_charging: false,
        signal_strength: 90,
        today_distance_km: 9.350,
        doors_knocked: 92,
        voters_surveyed: 68,
        pamphlets_distributed: 240,
        supporter_count: 48,
        undecided_count: 16,
        opposition_count: 4,
        current_assignment: 'Form 12D (Postal Ballot for 85+ Elderly) Distribution',
        coverage_radius_meters: 600,
        device_model: 'Realme 12 Pro',
        breadcrumbs: [
          { lat: 25.3380, lng: 82.9810, x: 150, y: 80, speed: 4.9, battery: 78, label: 'Nadesar Main Road' },
          { lat: 25.3340, lng: 82.9850, x: 180, y: 110, speed: 4.8, battery: 54, label: 'Current Position (Cantt Colony)' }
        ]
      }
    ];

    for (const vol of seedVolunteers) {
      await client.query(`
        INSERT INTO volunteer_telemetries (
          id, volunteer_id, name, phone, email, avatar, role,
          ward_id, ward_name, ward_code, assigned_booth_id, assigned_booth,
          status, is_online, action_type, latitude, longitude, map_x, map_y,
          gps_accuracy, speed_kmh, battery_level, is_charging, signal_strength,
          today_distance_km, doors_knocked, voters_surveyed, pamphlets_distributed,
          supporter_count, undecided_count, opposition_count, current_assignment,
          coverage_radius_meters, device_model, last_ping_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12,
          $13, $14, $15, $16, $17, $18, $19,
          $20, $21, $22, $23, $24,
          $25, $26, $27, $28,
          $29, $30, $31, $32,
          $33, $34, NOW(), NOW()
        )
        ON CONFLICT (volunteer_id) DO UPDATE SET
          name = EXCLUDED.name,
          phone = EXCLUDED.phone,
          battery_level = EXCLUDED.battery_level,
          latitude = EXCLUDED.latitude,
          longitude = EXCLUDED.longitude,
          speed_kmh = EXCLUDED.speed_kmh,
          today_distance_km = EXCLUDED.today_distance_km,
          doors_knocked = EXCLUDED.doors_knocked,
          voters_surveyed = EXCLUDED.voters_surveyed,
          supporter_count = EXCLUDED.supporter_count,
          undecided_count = EXCLUDED.undecided_count,
          opposition_count = EXCLUDED.opposition_count,
          current_assignment = EXCLUDED.current_assignment,
          last_ping_at = NOW();
      `, [
        vol.id, vol.volunteer_id, vol.name, vol.phone, vol.email, vol.avatar, vol.role,
        vol.ward_id, vol.ward_name, vol.ward_code, vol.assigned_booth_id, vol.assigned_booth,
        vol.status, vol.is_online, vol.action_type, vol.latitude, vol.longitude, vol.map_x, vol.map_y,
        vol.gps_accuracy, vol.speed_kmh, vol.battery_level, vol.is_charging, vol.signal_strength,
        vol.today_distance_km, vol.doors_knocked, vol.voters_surveyed, vol.pamphlets_distributed,
        vol.supporter_count, vol.undecided_count, vol.opposition_count, vol.current_assignment,
        vol.coverage_radius_meters, vol.device_model
      ]);

      // Seed Breadcrumbs for each volunteer
      if (vol.breadcrumbs && vol.breadcrumbs.length > 0) {
        for (const bc of vol.breadcrumbs) {
          await client.query(`
            INSERT INTO volunteer_location_breadcrumbs (
              volunteer_id, latitude, longitude, map_x, map_y, speed_kmh, battery_level, label, recorded_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW() - INTERVAL '15 minutes')
          `, [vol.volunteer_id, bc.lat, bc.lng, bc.x, bc.y, bc.speed, bc.battery, bc.label]);
        }
      }
    }

    // Seed Real Door Knock Canvass Logs
    await client.query(`
      INSERT INTO canvass_logs (
        volunteer_id, volunteer_name, volunteer_phone, voter_name, house_no, address,
        ward_id, ward_name, booth_number, sentiment, issues_noted, feedback_notes,
        latitude, longitude, battery_level_at_log, logged_at
      ) VALUES
      ('vol-101', 'Rahul Kumar', '+91 98765 43210', 'Ram Prasad Shukla', 'H-104/A', 'Ghat Lane 3, Dashaswamedh', 'ward-14', 'Dashaswamedh Ghat', 110, 'Supporter', '["Clean Ghats", "Electricity"]'::jsonb, 'Very positive on local development work and heritage corridor.', 25.3082, 83.0095, 76, NOW() - INTERVAL '40 minutes'),
      ('vol-101', 'Rahul Kumar', '+91 98765 43210', 'Shyama Devi', 'H-108/B', 'Ghat Lane 4, Dashaswamedh', 'ward-14', 'Dashaswamedh Ghat', 110, 'Undecided', '["Sewage Overflow", "Pension"]'::jsonb, 'Wants assurance on sewer cleaning before voting day.', 25.3079, 83.0101, 74, NOW() - INTERVAL '20 minutes'),
      ('vol-101', 'Rahul Kumar', '+91 98765 43210', 'Anand Keshari', 'Shop #12', 'Ghat Market, Dashaswamedh', 'ward-14', 'Dashaswamedh Ghat', 110, 'Opposition', '["Trader GST Complexities"]'::jsonb, 'Leaning opposition due to local municipal tax disagreements.', 25.3076, 83.0107, 72, NOW() - INTERVAL '5 minutes')
      ON CONFLICT DO NOTHING;
    `);

    console.log('✅ Successfully seeded volunteer telemetries, breadcrumbs, and canvass logs in Neon PostgreSQL!');
  } catch (err) {
    console.error('❌ Error during volunteer telemetry migration/seed:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

setupLiveVolunteerGpsTables();
