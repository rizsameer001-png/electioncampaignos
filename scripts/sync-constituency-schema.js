import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

async function syncConstituencySchema() {
  const connectionString = process.env.DATABASE_URL;

  console.log('=====================================================');
  console.log(' NEON POSTGRESQL DRIZZLE CONSTITUENCY SCHEMA MIGRATION');
  console.log('=====================================================');

  if (!connectionString) {
    console.error('❌ MIGRATION FAILED: DATABASE_URL environment variable is not defined.');
    console.error('Please configure DATABASE_URL in your environment or Settings before running migrations.');
    process.exit(1);
  }

  const maskedUrl = connectionString.replace(/:([^:@]+)@/, ':****@');
  console.log(`Connecting to database: ${maskedUrl}`);

  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes('sslmode=disable') ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000
  });

  try {
    const client = await pool.connect();
    console.log('✅ Connection established successfully.');
    console.log('Syncing constituency schema & table structure...');

    // 1. Create constituencies table if not exists with Drizzle ORM layout
    await client.query(`
      CREATE TABLE IF NOT EXISTS constituencies (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        state VARCHAR(150) NOT NULL,
        constituency_mp VARCHAR(255),
        mp_constituency VARCHAR(255),
        constituency_mla VARCHAR(255),
        mla_constituency VARCHAR(255),
        population INTEGER NOT NULL DEFAULT 100000,
        electoral_voters INTEGER DEFAULT 80000,
        total_booths INTEGER DEFAULT 100,
        gender_ratio INTEGER NOT NULL DEFAULT 950,
        literacy_rate NUMERIC(5, 2) DEFAULT 78.50,
        urban_pct INTEGER DEFAULT 50,
        rural_pct INTEGER DEFAULT 50,
        youth_pct INTEGER DEFAULT 35,
        agriculture_pct INTEGER DEFAULT 25,
        working_class_pct INTEGER DEFAULT 40,
        urban_rural_mix JSONB DEFAULT '{"urbanPct": 65, "ruralPct": 35}'::jsonb,
        past_winner_name VARCHAR(255),
        past_winner_party VARCHAR(150),
        victory_margin_votes INTEGER DEFAULT 12500,
        victory_margin_pct NUMERIC(5, 2) DEFAULT 8.50,
        top_key_local_issues JSONB DEFAULT '[]'::jsonb,
        demographics_data JSONB DEFAULT '{}'::jsonb,
        election_history JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);

    // 2. Safely ALTER table to ensure all columns exist (in case table was partially created)
    await client.query(`
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS constituency_mp VARCHAR(255);
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS mp_constituency VARCHAR(255);
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS constituency_mla VARCHAR(255);
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS mla_constituency VARCHAR(255);
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS population INTEGER DEFAULT 100000;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS electoral_voters INTEGER DEFAULT 80000;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS total_booths INTEGER DEFAULT 100;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS gender_ratio INTEGER DEFAULT 950;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS literacy_rate NUMERIC(5, 2) DEFAULT 78.50;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS urban_pct INTEGER DEFAULT 50;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS rural_pct INTEGER DEFAULT 50;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS youth_pct INTEGER DEFAULT 35;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS agriculture_pct INTEGER DEFAULT 25;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS working_class_pct INTEGER DEFAULT 40;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS urban_rural_mix JSONB DEFAULT '{"urbanPct": 65, "ruralPct": 35}'::jsonb;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS past_winner_name VARCHAR(255);
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS past_winner_party VARCHAR(150);
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS victory_margin_votes INTEGER DEFAULT 12500;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS victory_margin_pct NUMERIC(5, 2) DEFAULT 8.50;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS top_key_local_issues JSONB DEFAULT '[]'::jsonb;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS demographics_data JSONB DEFAULT '{}'::jsonb;
      ALTER TABLE constituencies ADD COLUMN IF NOT EXISTS election_history JSONB DEFAULT '[]'::jsonb;
    `);

    // 3. Create Unique Index for (name, state)
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS constituency_name_state_idx ON constituencies (name, state);
    `);

    // 4. Seed initial constituencies if empty
    const checkCount = await client.query('SELECT COUNT(*) FROM constituencies;');
    const currentCount = parseInt(checkCount.rows[0].count, 10);

    if (currentCount === 0) {
      console.log('Seeding initial constituency records...');
      await client.query(`
        INSERT INTO constituencies (
          name, state, constituency_mp, mp_constituency, constituency_mla, mla_constituency,
          population, electoral_voters, total_booths, gender_ratio, literacy_rate,
          urban_pct, rural_pct, past_winner_name, past_winner_party, victory_margin_votes,
          top_key_local_issues
        ) VALUES 
        (
          'Varanasi', 'Uttar Pradesh', 'Varanasi Lok Sabha', 'Varanasi', 'Varanasi Cantt Assembly', 'Varanasi Cantt',
          1425000, 1150000, 1250, 932, 80.12,
          75, 25, 'Narendra Modi', 'BJP', 479505,
          '["Urban Infrastructure & Traffic", "Ganga Cleanliness & Ghat Revitalisation", "Weaver & Silk Industry Subsidies"]'::jsonb
        ),
        (
          'Gorakhpur', 'Uttar Pradesh', 'Gorakhpur Lok Sabha', 'Gorakhpur', 'Gorakhpur Urban Assembly', 'Gorakhpur Urban',
          1280000, 980000, 1020, 928, 76.80,
          60, 40, 'Ravi Kishan', 'BJP', 301664,
          '["Flooding & Drainage Infrastructure", "AIIMS & Healthcare Expansion", "Agricultural Support & Fertilizer"]'::jsonb
        ),
        (
          'Lucknow', 'Uttar Pradesh', 'Lucknow Lok Sabha', 'Lucknow', 'Lucknow Central Assembly', 'Lucknow Central',
          1650000, 1320000, 1410, 940, 82.50,
          85, 15, 'Rajnath Singh', 'BJP', 347102,
          '["IT Corridor Expansion", "Public Transport & Metro Phase 2", "Youth Employment Hubs"]'::jsonb
        )
        ON CONFLICT (name, state) DO NOTHING;
      `);
      console.log('✅ Seeded 3 default constituency records (Varanasi, Gorakhpur, Lucknow).');
    } else {
      console.log(`ℹ️ Constituencies table already contains ${currentCount} records.`);
    }

    client.release();
    await pool.end();

    console.log('-----------------------------------------------------');
    console.log('✅ MIGRATION SUCCESSFUL: Constituency schema is synchronized!');
    console.log('=====================================================');
    process.exit(0);
  } catch (error) {
    console.error('-----------------------------------------------------');
    console.error('❌ MIGRATION ERROR:', error.message);
    console.error(error);
    console.error('-----------------------------------------------------');
    await pool.end().catch(() => {});
    process.exit(1);
  }
}

syncConstituencySchema();
