import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;

async function setupGpsTrackingTable() {
  const connectionString = process.env.DATABASE_URL;

  console.log('========================================================================');
  console.log(' NEON POSTGRESQL: SETTING UP GPS_TRACKING TABLE');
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

  try {
    console.log('📦 Creating gps_tracking table in Neon PostgreSQL...');

    await client.query(`
      CREATE TABLE IF NOT EXISTS gps_tracking (
        id VARCHAR(100) PRIMARY KEY,
        volunteer_id VARCHAR(100) NOT NULL UNIQUE,
        latitude NUMERIC(10, 7) NOT NULL,
        longitude NUMERIC(10, 7) NOT NULL,
        battery_percentage NUMERIC(5, 2) DEFAULT 100,
        accuracy NUMERIC(8, 2) DEFAULT 4.0,
        speed_kmh NUMERIC(6, 2) DEFAULT 0.0,
        heading NUMERIC(6, 2) DEFAULT 0.0,
        activity_status VARCHAR(100) DEFAULT 'active',
        activity_metrics JSONB DEFAULT '{}'::jsonb,
        device_model VARCHAR(150) DEFAULT 'Mobile GPS Device',
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_gps_tracking_vol_id ON gps_tracking(volunteer_id);
      CREATE INDEX IF NOT EXISTS idx_gps_tracking_timestamp ON gps_tracking(timestamp DESC);
      CREATE INDEX IF NOT EXISTS idx_gps_tracking_status ON gps_tracking(activity_status);

      -- GPS History / Breadcrumbs table
      CREATE TABLE IF NOT EXISTS gps_tracking_history (
        id SERIAL PRIMARY KEY,
        volunteer_id VARCHAR(100) NOT NULL REFERENCES gps_tracking(volunteer_id) ON DELETE CASCADE,
        latitude NUMERIC(10, 7) NOT NULL,
        longitude NUMERIC(10, 7) NOT NULL,
        battery_percentage NUMERIC(5, 2),
        accuracy NUMERIC(8, 2),
        speed_kmh NUMERIC(6, 2),
        activity_status VARCHAR(100),
        activity_metrics JSONB DEFAULT '{}'::jsonb,
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_gps_history_vol_time ON gps_tracking_history(volunteer_id, timestamp DESC);
    `);

    console.log('✅ gps_tracking and gps_tracking_history tables created successfully!');

    // Seed initial test records if empty
    const countRes = await client.query('SELECT COUNT(*) FROM gps_tracking;');
    if (parseInt(countRes.rows[0].count, 10) === 0) {
      console.log('🌱 Seeding initial records into gps_tracking...');
      const seedData = [
        {
          id: 'gps_vol_101',
          volunteer_id: 'vol-101',
          latitude: 25.3105,
          longitude: 82.9865,
          battery_percentage: 72,
          accuracy: 3.8,
          speed_kmh: 4.2,
          activity_status: 'Active Canvassing',
          activity_metrics: { doors_knocked: 86, voters_surveyed: 60, distance_km: 8.14 }
        },
        {
          id: 'gps_vol_102',
          volunteer_id: 'vol-102',
          latitude: 25.3280,
          longitude: 83.0010,
          battery_percentage: 89,
          accuracy: 4.1,
          speed_kmh: 3.5,
          activity_status: 'Voter Survey',
          activity_metrics: { doors_knocked: 64, voters_surveyed: 52, distance_km: 6.42 }
        },
        {
          id: 'gps_vol_103',
          volunteer_id: 'vol-103',
          latitude: 25.2950,
          longitude: 82.9980,
          battery_percentage: 65,
          accuracy: 4.5,
          speed_kmh: 0.0,
          activity_status: 'Pamphlet Drop',
          activity_metrics: { doors_knocked: 58, voters_surveyed: 46, distance_km: 5.18 }
        },
        {
          id: 'gps_vol_104',
          volunteer_id: 'vol-104',
          latitude: 25.3050,
          longitude: 83.0200,
          battery_percentage: 81,
          accuracy: 3.2,
          speed_kmh: 4.0,
          activity_status: 'Active Canvassing',
          activity_metrics: { doors_knocked: 78, voters_surveyed: 58, distance_km: 7.20 }
        },
        {
          id: 'gps_vol_105',
          volunteer_id: 'vol-105',
          latitude: 25.3350,
          longitude: 82.9750,
          battery_percentage: 54,
          accuracy: 5.0,
          speed_kmh: 5.1,
          activity_status: 'Active Canvassing',
          activity_metrics: { doors_knocked: 92, voters_surveyed: 68, distance_km: 9.35 }
        }
      ];

      for (const item of seedData) {
        await client.query(`
          INSERT INTO gps_tracking (
            id, volunteer_id, latitude, longitude, battery_percentage, accuracy, speed_kmh,
            activity_status, activity_metrics, timestamp, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          ON CONFLICT (volunteer_id) DO UPDATE SET
            latitude = EXCLUDED.latitude,
            longitude = EXCLUDED.longitude,
            battery_percentage = EXCLUDED.battery_percentage,
            accuracy = EXCLUDED.accuracy,
            speed_kmh = EXCLUDED.speed_kmh,
            activity_status = EXCLUDED.activity_status,
            activity_metrics = EXCLUDED.activity_metrics,
            updated_at = CURRENT_TIMESTAMP;
        `, [
          item.id,
          item.volunteer_id,
          item.latitude,
          item.longitude,
          item.battery_percentage,
          item.accuracy,
          item.speed_kmh,
          item.activity_status,
          JSON.stringify(item.activity_metrics)
        ]);

        await client.query(`
          INSERT INTO gps_tracking_history (
            volunteer_id, latitude, longitude, battery_percentage, accuracy, speed_kmh, activity_status, activity_metrics, timestamp
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP);
        `, [
          item.volunteer_id,
          item.latitude,
          item.longitude,
          item.battery_percentage,
          item.accuracy,
          item.speed_kmh,
          item.activity_status,
          JSON.stringify(item.activity_metrics)
        ]);
      }
      console.log('✅ Seeded gps_tracking initial data!');
    }

  } catch (err) {
    console.error('❌ Error creating gps_tracking tables:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

setupGpsTrackingTable()
  .then(() => {
    console.log('🎉 Setup completed successfully.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Fatal error during setup:', err);
    process.exit(1);
  });
