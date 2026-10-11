// scripts/migrate-and-seed-electoral-hub.js
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('DATABASE_URL environment variable is not defined.');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false }
});

async function runMigrationAndSeed() {
  const client = await pool.connect();
  console.log('⚡ Connected to PostgreSQL database. Starting Phase 1 migration...');

  try {
    await client.query('BEGIN');

    // =========================================================================
    // 1. ELECTORAL DATA HUB HIERARCHY TABLES
    // India -> State -> District -> PC -> AC -> Ward -> Booth -> Voter
    // =========================================================================

    // A. Electoral States & Union Territories Master
    await client.query(`
      CREATE TABLE IF NOT EXISTS electoral_states (
        id SERIAL PRIMARY KEY,
        state_code VARCHAR(10) UNIQUE NOT NULL,
        name VARCHAR(150) NOT NULL,
        type VARCHAR(50) DEFAULT 'State',
        capital VARCHAR(150),
        official_language VARCHAR(100) DEFAULT 'Hindi / English',
        total_pcs INTEGER DEFAULT 0,
        total_acs INTEGER DEFAULT 0,
        total_electors BIGINT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);
    console.log('✅ Created/Verified electoral_states table');

    // B. Electoral Districts Master (Administrative Bridge)
    await client.query(`
      CREATE TABLE IF NOT EXISTS electoral_districts (
        id SERIAL PRIMARY KEY,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE CASCADE,
        district_code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(150) NOT NULL,
        headquarters VARCHAR(150),
        census_code VARCHAR(50),
        total_population BIGINT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);
    console.log('✅ Created/Verified electoral_districts table');

    // C. Parliamentary Constituencies (PC / Lok Sabha)
    await client.query(`
      CREATE TABLE IF NOT EXISTS electoral_pcs (
        id SERIAL PRIMARY KEY,
        pc_number INTEGER NOT NULL,
        pc_code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(150) NOT NULL,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE CASCADE,
        category VARCHAR(20) DEFAULT 'GEN',
        total_electors BIGINT DEFAULT 0,
        delimit_year INTEGER DEFAULT 2008,
        returning_officer_designation VARCHAR(150) DEFAULT 'District Magistrate / Collector',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);
    console.log('✅ Created/Verified electoral_pcs table');

    // D. Assembly Constituencies (AC / Vidhan Sabha)
    await client.query(`
      CREATE TABLE IF NOT EXISTS electoral_acs (
        id SERIAL PRIMARY KEY,
        ac_number INTEGER NOT NULL,
        ac_code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(150) NOT NULL,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE CASCADE,
        district_id INTEGER REFERENCES electoral_districts(id) ON DELETE SET NULL,
        pc_id INTEGER REFERENCES electoral_pcs(id) ON DELETE SET NULL,
        category VARCHAR(20) DEFAULT 'GEN',
        total_electors BIGINT DEFAULT 0,
        total_booths INTEGER DEFAULT 0,
        urban_pct INTEGER DEFAULT 50,
        rural_pct INTEGER DEFAULT 50,
        literacy_rate NUMERIC(5,2) DEFAULT 75.0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);
    console.log('✅ Created/Verified electoral_acs table');

    // E. Wards & Local Bodies Master (Urban Nagar Nigam / Rural Block)
    await client.query(`
      CREATE TABLE IF NOT EXISTS electoral_wards (
        id SERIAL PRIMARY KEY,
        ward_code VARCHAR(50) UNIQUE NOT NULL,
        ward_number INTEGER NOT NULL,
        name VARCHAR(150) NOT NULL,
        ac_id INTEGER REFERENCES electoral_acs(id) ON DELETE CASCADE,
        district_id INTEGER REFERENCES electoral_districts(id) ON DELETE SET NULL,
        local_body_type VARCHAR(100) DEFAULT 'Municipal Corporation',
        total_voters INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);
    console.log('✅ Created/Verified electoral_wards table');

    // F. Polling Booths & Stations (Universal Geographic Anchor Node)
    await client.query(`
      CREATE TABLE IF NOT EXISTS electoral_booths (
        id SERIAL PRIMARY KEY,
        booth_code VARCHAR(50) UNIQUE NOT NULL,
        booth_number INTEGER NOT NULL,
        name VARCHAR(255) NOT NULL,
        building_name TEXT NOT NULL,
        ac_id INTEGER REFERENCES electoral_acs(id) ON DELETE CASCADE,
        ward_id INTEGER REFERENCES electoral_wards(id) ON DELETE SET NULL,
        district_id INTEGER REFERENCES electoral_districts(id) ON DELETE SET NULL,
        latitude NUMERIC(10, 7),
        longitude NUMERIC(10, 7),
        total_voters INTEGER DEFAULT 0,
        male_voters INTEGER DEFAULT 0,
        female_voters INTEGER DEFAULT 0,
        third_gender_voters INTEGER DEFAULT 0,
        is_sensitive BOOLEAN DEFAULT false,
        is_model_booth BOOLEAN DEFAULT false,
        blo_name VARCHAR(150),
        blo_phone VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);
    console.log('✅ Created/Verified electoral_booths table');

    // Add indexes for high-speed hierarchical discovery
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_electoral_districts_state ON electoral_districts(state_id);
      CREATE INDEX IF NOT EXISTS idx_electoral_pcs_state ON electoral_pcs(state_id);
      CREATE INDEX IF NOT EXISTS idx_electoral_acs_state ON electoral_acs(state_id);
      CREATE INDEX IF NOT EXISTS idx_electoral_acs_district ON electoral_acs(district_id);
      CREATE INDEX IF NOT EXISTS idx_electoral_acs_pc ON electoral_acs(pc_id);
      CREATE INDEX IF NOT EXISTS idx_electoral_wards_ac ON electoral_wards(ac_id);
      CREATE INDEX IF NOT EXISTS idx_electoral_booths_ac ON electoral_booths(ac_id);
      CREATE INDEX IF NOT EXISTS idx_electoral_booths_ward ON electoral_booths(ward_id);
    `);

    // =========================================================================
    // 2. POLITICAL PARTIES & CANDIDATE LIFECYCLE MANAGEMENT TABLES
    // =========================================================================

    // G. Political Parties Registry
    await client.query(`
      CREATE TABLE IF NOT EXISTS political_parties (
        id SERIAL PRIMARY KEY,
        party_code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        abbr VARCHAR(20) NOT NULL,
        eci_recognition_type VARCHAR(100) DEFAULT 'National Party',
        symbol_name VARCHAR(100),
        symbol_url TEXT,
        flag_url TEXT,
        headquarters_address TEXT,
        party_president VARCHAR(150),
        general_secretary VARCHAR(150),
        founded_year INTEGER,
        official_website VARCHAR(255),
        status VARCHAR(50) DEFAULT 'Active',
        total_seats_contested INTEGER DEFAULT 0,
        total_seats_won INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);
    console.log('✅ Created/Verified political_parties table');

    // H. Candidate Nominations & ECI Statutory Lifecycle State Machine
    await client.query(`
      CREATE TABLE IF NOT EXISTS candidate_nominations (
        id SERIAL PRIMARY KEY,
        candidate_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        candidate_name VARCHAR(255) NOT NULL,
        party_id INTEGER REFERENCES political_parties(id) ON DELETE SET NULL,
        party_name VARCHAR(150) DEFAULT 'Independent',
        party_abbr VARCHAR(50) DEFAULT 'IND',
        is_independent BOOLEAN DEFAULT false,
        election_type VARCHAR(50) NOT NULL,
        election_year INTEGER DEFAULT 2026,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE CASCADE,
        pc_id INTEGER REFERENCES electoral_pcs(id) ON DELETE SET NULL,
        ac_id INTEGER REFERENCES electoral_acs(id) ON DELETE SET NULL,
        ward_id INTEGER REFERENCES electoral_wards(id) ON DELETE SET NULL,
        nomination_number VARCHAR(100),
        nomination_filing_date DATE,
        affidavit_url TEXT,
        symbol_allocated VARCHAR(100),
        symbol_icon_url TEXT,
        lifecycle_stage VARCHAR(100) DEFAULT 'ASPIRANT_ENROLLED' NOT NULL,
        scrutiny_status VARCHAR(50) DEFAULT 'Pending',
        scrutiny_notes TEXT,
        form_a_issued BOOLEAN DEFAULT false,
        form_b_issued BOOLEAN DEFAULT false,
        deposit_amount NUMERIC(10,2) DEFAULT 25000.00,
        votes_secured INTEGER DEFAULT 0,
        evm_votes INTEGER DEFAULT 0,
        postal_votes INTEGER DEFAULT 0,
        vote_share_pct NUMERIC(5, 2) DEFAULT 0.00,
        margin_difference INTEGER DEFAULT 0,
        result_outcome VARCHAR(50) DEFAULT 'Under Contest',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);
    console.log('✅ Created/Verified candidate_nominations table');

    // I. Universal Import Staging Engine Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS import_batches (
        id SERIAL PRIMARY KEY,
        batch_number VARCHAR(50) UNIQUE NOT NULL,
        data_type VARCHAR(50) NOT NULL,
        file_name VARCHAR(255),
        total_records INTEGER DEFAULT 0,
        valid_records INTEGER DEFAULT 0,
        invalid_records INTEGER DEFAULT 0,
        duplicate_records INTEGER DEFAULT 0,
        status VARCHAR(50) DEFAULT 'STAGED',
        error_log JSONB DEFAULT '[]'::jsonb,
        reconciliation_summary JSONB DEFAULT '{}'::jsonb,
        imported_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        completed_at TIMESTAMP
      );
    `);
    console.log('✅ Created/Verified import_batches table');

    // J. Elections Master, Polling Phases & Campaign Roadmap Events
    await client.query(`
      CREATE TABLE IF NOT EXISTS elections (
        id VARCHAR(100) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        election_type_id VARCHAR(100),
        election_year INTEGER NOT NULL,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE SET NULL,
        total_seats INTEGER DEFAULT 0,
        status VARCHAR(50) DEFAULT 'UNDER_PREPARATION',
        nomination_start_date DATE,
        nomination_end_date DATE,
        scrutiny_date DATE,
        withdrawal_end_date DATE,
        polling_start_date DATE,
        polling_end_date DATE,
        counting_date DATE,
        result_declaration_date DATE,
        code_of_conduct_date DATE,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS polling_phases (
        id SERIAL PRIMARY KEY,
        election_id VARCHAR(100) REFERENCES elections(id) ON DELETE CASCADE,
        phase_number INTEGER NOT NULL,
        phase_name VARCHAR(150),
        poll_date DATE,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE SET NULL,
        assigned_acs JSONB DEFAULT '[]'::jsonb,
        assigned_pcs JSONB DEFAULT '[]'::jsonb,
        total_booths INTEGER DEFAULT 0,
        total_voters BIGINT DEFAULT 0,
        status VARCHAR(50) DEFAULT 'SCHEDULED',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );

      CREATE TABLE IF NOT EXISTS campaign_roadmap_events (
        id SERIAL PRIMARY KEY,
        election_id VARCHAR(100) REFERENCES elections(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        event_type VARCHAR(100) DEFAULT 'Milestone',
        event_date DATE,
        event_time TIME,
        state_id INTEGER REFERENCES electoral_states(id) ON DELETE SET NULL,
        pc_id INTEGER REFERENCES electoral_pcs(id) ON DELETE SET NULL,
        ac_id INTEGER REFERENCES electoral_acs(id) ON DELETE SET NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'UPCOMING',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
      );
    `);
    console.log('✅ Created/Verified elections, polling_phases, and campaign_roadmap_events tables');

    // =========================================================================
    // 3. SEED MASTER ELECTORAL DATA (National, States, PCs, ACs, Wards, Booths)
    // =========================================================================
    console.log('🌱 Seeding Master Electoral Dataset...');

    // 1. Seed States
    const states = [
      { code: 'UP', name: 'Uttar Pradesh', type: 'State', capital: 'Lucknow', lang: 'Hindi / Urdu', pcs: 80, acs: 403, electors: 153000000 },
      { code: 'DL', name: 'Delhi (NCT)', type: 'Union Territory', capital: 'New Delhi', lang: 'Hindi / English / Punjabi', pcs: 7, acs: 70, electors: 14700000 },
      { code: 'MH', name: 'Maharashtra', type: 'State', capital: 'Mumbai', lang: 'Marathi / Hindi', pcs: 48, acs: 288, electors: 92400000 },
      { code: 'KA', name: 'Karnataka', type: 'State', capital: 'Bengaluru', lang: 'Kannada', pcs: 28, acs: 224, electors: 53800000 },
      { code: 'WB', name: 'West Bengal', type: 'State', capital: 'Kolkata', lang: 'Bengali / English', pcs: 42, acs: 294, electors: 75200000 },
      { code: 'TN', name: 'Tamil Nadu', type: 'State', capital: 'Chennai', lang: 'Tamil', pcs: 39, acs: 234, electors: 62300000 },
      { code: 'GJ', name: 'Gujarat', type: 'State', capital: 'Gandhinagar', lang: 'Gujarati / Hindi', pcs: 26, acs: 182, electors: 49100000 },
      { code: 'RJ', name: 'Rajasthan', type: 'State', capital: 'Jaipur', lang: 'Hindi / Rajasthani', pcs: 25, acs: 200, electors: 52900000 },
      { code: 'BR', name: 'Bihar', type: 'State', capital: 'Patna', lang: 'Hindi / Bhojpuri / Maithili', pcs: 40, acs: 243, electors: 76400000 },
      { code: 'MP', name: 'Madhya Pradesh', type: 'State', capital: 'Bhopal', lang: 'Hindi', pcs: 29, acs: 230, electors: 56100000 }
    ];

    for (const st of states) {
      await client.query(`
        INSERT INTO electoral_states (state_code, name, type, capital, official_language, total_pcs, total_acs, total_electors)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (state_code) DO UPDATE 
        SET name = EXCLUDED.name, total_pcs = EXCLUDED.total_pcs, total_acs = EXCLUDED.total_acs, total_electors = EXCLUDED.total_electors;
      `, [st.code, st.name, st.type, st.capital, st.lang, st.pcs, st.acs, st.electors]);
    }

    const upStateRes = await client.query(`SELECT id FROM electoral_states WHERE state_code = 'UP'`);
    const dlStateRes = await client.query(`SELECT id FROM electoral_states WHERE state_code = 'DL'`);
    const mhStateRes = await client.query(`SELECT id FROM electoral_states WHERE state_code = 'MH'`);
    const kaStateRes = await client.query(`SELECT id FROM electoral_states WHERE state_code = 'KA'`);

    const upStateId = upStateRes.rows[0].id;
    const dlStateId = dlStateRes.rows[0].id;
    const mhStateId = mhStateRes.rows[0].id;
    const kaStateId = kaStateRes.rows[0].id;

    // 2. Seed Districts
    const districts = [
      { stateId: upStateId, code: 'UP-VAR', name: 'Varanasi', hq: 'Varanasi', census: '187', pop: 3676841 },
      { stateId: upStateId, code: 'UP-LKO', name: 'Lucknow', hq: 'Lucknow', census: '157', pop: 4589838 },
      { stateId: upStateId, code: 'UP-PRAYAG', name: 'Prayagraj', hq: 'Prayagraj', census: '175', pop: 5954391 },
      { stateId: upStateId, code: 'UP-GOR', name: 'Gorakhpur', hq: 'Gorakhpur', census: '190', pop: 4440895 },
      { stateId: dlStateId, code: 'DL-NEW', name: 'New Delhi', hq: 'Connaught Place', census: '094', pop: 142004 },
      { stateId: dlStateId, code: 'DL-SOUTH', name: 'South Delhi', hq: 'Saket', census: '098', pop: 2731929 },
      { stateId: mhStateId, code: 'MH-MUM', name: 'Mumbai City', hq: 'Mumbai', census: '519', pop: 3085411 },
      { stateId: mhStateId, code: 'MH-PUN', name: 'Pune', hq: 'Pune', census: '521', pop: 9429408 },
      { stateId: kaStateId, code: 'KA-BLR-U', name: 'Bengaluru Urban', hq: 'Bengaluru', census: '572', pop: 9621551 }
    ];

    for (const dist of districts) {
      await client.query(`
        INSERT INTO electoral_districts (state_id, district_code, name, headquarters, census_code, total_population)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (district_code) DO UPDATE 
        SET name = EXCLUDED.name, total_population = EXCLUDED.total_population;
      `, [dist.stateId, dist.code, dist.name, dist.hq, dist.census, dist.pop]);
    }

    const varDistrictRes = await client.query(`SELECT id FROM electoral_districts WHERE district_code = 'UP-VAR'`);
    const lkoDistrictRes = await client.query(`SELECT id FROM electoral_districts WHERE district_code = 'UP-LKO'`);
    const varDistrictId = varDistrictRes.rows[0].id;
    const lkoDistrictId = lkoDistrictRes.rows[0].id;

    // 3. Seed Parliamentary Constituencies (PCs)
    const pcs = [
      { num: 77, code: 'PC-UP-77', name: 'Varanasi', stateId: upStateId, cat: 'GEN', electors: 1856750 },
      { num: 35, code: 'PC-UP-35', name: 'Lucknow', stateId: upStateId, cat: 'GEN', electors: 2045600 },
      { num: 52, code: 'PC-UP-52', name: 'Prayagraj', stateId: upStateId, cat: 'GEN', electors: 1789400 },
      { num: 64, code: 'PC-UP-64', name: 'Gorakhpur', stateId: upStateId, cat: 'GEN', electors: 1980300 },
      { num: 4, code: 'PC-DL-04', name: 'New Delhi', stateId: dlStateId, cat: 'GEN', electors: 1520000 },
      { num: 7, code: 'PC-DL-07', name: 'South Delhi', stateId: dlStateId, cat: 'GEN', electors: 2150000 },
      { num: 31, code: 'PC-MH-31', name: 'Mumbai South', stateId: mhStateId, cat: 'GEN', electors: 1540000 },
      { num: 26, code: 'PC-KA-26', name: 'Bangalore South', stateId: kaStateId, cat: 'GEN', electors: 2210000 }
    ];

    for (const pc of pcs) {
      await client.query(`
        INSERT INTO electoral_pcs (pc_number, pc_code, name, state_id, category, total_electors)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (pc_code) DO UPDATE 
        SET name = EXCLUDED.name, total_electors = EXCLUDED.total_electors;
      `, [pc.num, pc.code, pc.name, pc.stateId, pc.cat, pc.electors]);
    }

    const varPcRes = await client.query(`SELECT id FROM electoral_pcs WHERE pc_code = 'PC-UP-77'`);
    const varPcId = varPcRes.rows[0].id;

    // 4. Seed Assembly Constituencies (ACs) for Varanasi PC
    const acs = [
      { num: 387, code: 'AC-UP-387', name: 'Rohaniya', stateId: upStateId, distId: varDistrictId, pcId: varPcId, cat: 'GEN', electors: 395000, booths: 382, urb: 30, rur: 70, lit: 74.2 },
      { num: 388, code: 'AC-UP-388', name: 'Varanasi North', stateId: upStateId, distId: varDistrictId, pcId: varPcId, cat: 'GEN', electors: 412000, booths: 398, urb: 95, rur: 5, lit: 81.5 },
      { num: 389, code: 'AC-UP-389', name: 'Varanasi South', stateId: upStateId, distId: varDistrictId, pcId: varPcId, cat: 'GEN', electors: 320000, booths: 310, urb: 100, rur: 0, lit: 83.2 },
      { num: 390, code: 'AC-UP-390', name: 'Varanasi Cantt.', stateId: upStateId, distId: varDistrictId, pcId: varPcId, cat: 'GEN', electors: 445000, booths: 425, urb: 90, rur: 10, lit: 84.8 },
      { num: 391, code: 'AC-UP-391', name: 'Sevapuri', stateId: upStateId, distId: varDistrictId, pcId: varPcId, cat: 'GEN', electors: 348000, booths: 340, urb: 15, rur: 85, lit: 71.9 }
    ];

    for (const ac of acs) {
      await client.query(`
        INSERT INTO electoral_acs (ac_number, ac_code, name, state_id, district_id, pc_id, category, total_electors, total_booths, urban_pct, rural_pct, literacy_rate)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (ac_code) DO UPDATE 
        SET name = EXCLUDED.name, total_electors = EXCLUDED.total_electors, total_booths = EXCLUDED.total_booths;
      `, [ac.num, ac.code, ac.name, ac.stateId, ac.distId, ac.pcId, ac.cat, ac.electors, ac.booths, ac.urb, ac.rur, ac.lit]);
    }

    const varNorthAcRes = await client.query(`SELECT id FROM electoral_acs WHERE ac_code = 'AC-UP-388'`);
    const varCanttAcRes = await client.query(`SELECT id FROM electoral_acs WHERE ac_code = 'AC-UP-390'`);
    const varNorthAcId = varNorthAcRes.rows[0].id;
    const varCanttAcId = varCanttAcRes.rows[0].id;

    // 5. Seed Wards for Varanasi North and Cantt
    const wards = [
      { code: 'WRD-UP-VAR-12', num: 12, name: 'Chetganj Ward', acId: varNorthAcId, distId: varDistrictId, type: 'Nagar Nigam', voters: 28400 },
      { code: 'WRD-UP-VAR-14', num: 14, name: 'Jaitpura Ward', acId: varNorthAcId, distId: varDistrictId, type: 'Nagar Nigam', voters: 31200 },
      { code: 'WRD-UP-VAR-18', num: 18, name: 'Shivpur Ward', acId: varNorthAcId, distId: varDistrictId, type: 'Nagar Nigam', voters: 34500 },
      { code: 'WRD-UP-VAR-22', num: 22, name: 'Orderly Bazar Ward', acId: varCanttAcId, distId: varDistrictId, type: 'Nagar Nigam', voters: 29800 },
      { code: 'WRD-UP-VAR-25', num: 25, name: 'Sigra Ward', acId: varCanttAcId, distId: varDistrictId, type: 'Nagar Nigam', voters: 36200 }
    ];

    for (const w of wards) {
      await client.query(`
        INSERT INTO electoral_wards (ward_code, ward_number, name, ac_id, district_id, local_body_type, total_voters)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (ward_code) DO UPDATE 
        SET name = EXCLUDED.name, total_voters = EXCLUDED.total_voters;
      `, [w.code, w.num, w.name, w.acId, w.distId, w.type, w.voters]);
    }

    const jaitpuraWardRes = await client.query(`SELECT id FROM electoral_wards WHERE ward_code = 'WRD-UP-VAR-14'`);
    const sigraWardRes = await client.query(`SELECT id FROM electoral_wards WHERE ward_code = 'WRD-UP-VAR-25'`);
    const jaitpuraWardId = jaitpuraWardRes.rows[0].id;
    const sigraWardId = sigraWardRes.rows[0].id;

    // 6. Seed Polling Booths (Anchor nodes)
    const booths = [
      {
        code: 'BTH-UP-VAR-388-001',
        num: 1,
        name: 'Primary School Alaipur Room 1',
        building: 'Primary School Alaipur, Varanasi',
        acId: varNorthAcId,
        wardId: jaitpuraWardId,
        distId: varDistrictId,
        lat: 25.3341,
        lng: 83.0125,
        total: 1120,
        male: 590,
        female: 528,
        third: 2,
        sensitive: false,
        model: true,
        blo: 'Rameshwar Yadav',
        bloPhone: '+91 94152 11001'
      },
      {
        code: 'BTH-UP-VAR-388-002',
        num: 2,
        name: 'Primary School Alaipur Room 2',
        building: 'Primary School Alaipur, Varanasi',
        acId: varNorthAcId,
        wardId: jaitpuraWardId,
        distId: varDistrictId,
        lat: 25.3344,
        lng: 83.0128,
        total: 1045,
        male: 540,
        female: 505,
        third: 0,
        sensitive: true,
        model: false,
        blo: 'Sunil Kumar Gupta',
        bloPhone: '+91 94152 11002'
      },
      {
        code: 'BTH-UP-VAR-390-042',
        num: 42,
        name: 'St. John Girls Inter College Hall A',
        building: 'St. John Girls Inter College, Sigra',
        acId: varCanttAcId,
        wardId: sigraWardId,
        distId: varDistrictId,
        lat: 25.3176,
        lng: 82.9863,
        total: 1280,
        male: 670,
        female: 608,
        third: 2,
        sensitive: false,
        model: true,
        blo: 'Pooja Srivastava',
        bloPhone: '+91 94152 11042'
      },
      {
        code: 'BTH-UP-VAR-390-043',
        num: 43,
        name: 'St. John Girls Inter College Hall B',
        building: 'St. John Girls Inter College, Sigra',
        acId: varCanttAcId,
        wardId: sigraWardId,
        distId: varDistrictId,
        lat: 25.3178,
        lng: 82.9865,
        total: 1190,
        male: 620,
        female: 569,
        third: 1,
        sensitive: false,
        model: false,
        blo: 'Amitabh Mishra',
        bloPhone: '+91 94152 11043'
      }
    ];

    for (const b of booths) {
      await client.query(`
        INSERT INTO electoral_booths (booth_code, booth_number, name, building_name, ac_id, ward_id, district_id, latitude, longitude, total_voters, male_voters, female_voters, third_gender_voters, is_sensitive, is_model_booth, blo_name, blo_phone)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
        ON CONFLICT (booth_code) DO UPDATE 
        SET name = EXCLUDED.name, total_voters = EXCLUDED.total_voters, blo_phone = EXCLUDED.blo_phone;
      `, [b.code, b.num, b.name, b.building, b.acId, b.wardId, b.distId, b.lat, b.lng, b.total, b.male, b.female, b.third, b.sensitive, b.model, b.blo, b.bloPhone]);
    }

    // 7. Seed Political Parties (National & State Registered)
    const parties = [
      {
        code: 'BJP',
        name: 'Bharatiya Janata Party',
        abbr: 'BJP',
        type: 'National Party',
        symbol: 'Lotus',
        symbolUrl: 'https://images.unsplash.com/photo-1590402494682-cd3fb53b1f70?auto=format&fit=crop&w=200&q=80',
        flagUrl: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=300&q=80',
        hq: '6-A, Deen Dayal Upadhyaya Marg, New Delhi',
        president: 'J. P. Nadda',
        genSec: 'Arun Singh',
        year: 1980,
        website: 'https://www.bjp.org'
      },
      {
        code: 'INC',
        name: 'Indian National Congress',
        abbr: 'INC',
        type: 'National Party',
        symbol: 'Hand',
        symbolUrl: 'https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=200&q=80',
        flagUrl: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=300&q=80',
        hq: '24, Akbar Road, New Delhi',
        president: 'Mallikarjun Kharge',
        genSec: 'K. C. Venugopal',
        year: 1885,
        website: 'https://www.inc.in'
      },
      {
        code: 'AAP',
        name: 'Aam Aadmi Party',
        abbr: 'AAP',
        type: 'National Party',
        symbol: 'Broom',
        symbolUrl: 'https://images.unsplash.com/photo-1584824486509-112e4181ff6b?auto=format&fit=crop&w=200&q=80',
        flagUrl: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=300&q=80',
        hq: '206, Rouse Avenue, DDU Marg, New Delhi',
        president: 'Arvind Kejriwal',
        genSec: 'Pankaj Gupta',
        year: 2012,
        website: 'https://aamaadmiparty.org'
      },
      {
        code: 'SP',
        name: 'Samajwadi Party',
        abbr: 'SP',
        type: 'State Recognized',
        symbol: 'Bicycle',
        symbolUrl: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=200&q=80',
        flagUrl: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=300&q=80',
        hq: '19, Vikramaditya Marg, Lucknow',
        president: 'Akhilesh Yadav',
        genSec: 'Ram Gopal Yadav',
        year: 1992,
        website: 'https://samajwadiparty.in'
      },
      {
        code: 'BSP',
        name: 'Bahujan Samaj Party',
        abbr: 'BSP',
        type: 'National Party',
        symbol: 'Elephant',
        symbolUrl: 'https://images.unsplash.com/photo-1557050543-4d5f4e07ef46?auto=format&fit=crop&w=200&q=80',
        flagUrl: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=300&q=80',
        hq: '4, Gurudwara Rakabganj Road, New Delhi',
        president: 'Mayawati',
        genSec: 'Satish Chandra Mishra',
        year: 1984,
        website: 'https://www.bspindia.co.in'
      },
      {
        code: 'IND',
        name: 'Independent Contenders & Alliances',
        abbr: 'IND',
        type: 'Independent Alliance',
        symbol: 'Free Symbols List (ECI)',
        symbolUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=200&q=80',
        flagUrl: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=300&q=80',
        hq: 'N/A',
        president: 'Self-Nominated',
        genSec: 'N/A',
        year: 1951,
        website: 'https://eci.gov.in'
      }
    ];

    for (const p of parties) {
      await client.query(`
        INSERT INTO political_parties (party_code, name, abbr, eci_recognition_type, symbol_name, symbol_url, flag_url, headquarters_address, party_president, general_secretary, founded_year, official_website)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (party_code) DO UPDATE 
        SET name = EXCLUDED.name, party_president = EXCLUDED.party_president, symbol_name = EXCLUDED.symbol_name;
      `, [p.code, p.name, p.abbr, p.type, p.symbol, p.symbolUrl, p.flagUrl, p.hq, p.president, p.genSec, p.year, p.website]);
    }

    // 8. Seed Candidate Nominations (Linking Dr. Ananya Verma and Contenders)
    const bjpPartyRes = await client.query(`SELECT id FROM political_parties WHERE party_code = 'BJP'`);
    const incPartyRes = await client.query(`SELECT id FROM political_parties WHERE party_code = 'INC'`);
    const spPartyRes = await client.query(`SELECT id FROM political_parties WHERE party_code = 'SP'`);
    const indPartyRes = await client.query(`SELECT id FROM political_parties WHERE party_code = 'IND'`);

    const bjpPartyId = bjpPartyRes.rows[0]?.id;
    const incPartyId = incPartyRes.rows[0]?.id;
    const spPartyId = spPartyRes.rows[0]?.id;
    const indPartyId = indPartyRes.rows[0]?.id;

    // Dr. Ananya Verma
    await client.query(`
      INSERT INTO candidate_nominations (
        candidate_name, party_id, party_name, party_abbr, is_independent, election_type, election_year,
        state_id, pc_id, ac_id, nomination_number, nomination_filing_date, lifecycle_stage, scrutiny_status,
        form_a_issued, form_b_issued, votes_secured, vote_share_pct, result_outcome
      ) VALUES (
        'Dr. Ananya Verma', $1, 'Bharatiya Janata Party', 'BJP', false, 'Vidhan Sabha (AC)', 2026,
        $2, $3, $4, 'NOM-UP-VAR-388-001', '2026-03-12', 'ACTIVE_CAMPAIGN', 'Accepted',
        true, true, 89450, 48.6, 'Under Contest'
      ) ON CONFLICT DO NOTHING;
    `, [bjpPartyId, upStateId, varPcId, varNorthAcId]);

    // Contender 2 (INC)
    await client.query(`
      INSERT INTO candidate_nominations (
        candidate_name, party_id, party_name, party_abbr, is_independent, election_type, election_year,
        state_id, pc_id, ac_id, nomination_number, nomination_filing_date, lifecycle_stage, scrutiny_status,
        form_a_issued, form_b_issued, votes_secured, vote_share_pct, result_outcome
      ) VALUES (
        'Rajesh Kumar Tripathi', $1, 'Indian National Congress', 'INC', false, 'Vidhan Sabha (AC)', 2026,
        $2, $3, $4, 'NOM-UP-VAR-388-002', '2026-03-14', 'ACTIVE_CAMPAIGN', 'Accepted',
        true, true, 64200, 34.9, 'Under Contest'
      ) ON CONFLICT DO NOTHING;
    `, [incPartyId, upStateId, varPcId, varNorthAcId]);

    // Contender 3 (SP)
    await client.query(`
      INSERT INTO candidate_nominations (
        candidate_name, party_id, party_name, party_abbr, is_independent, election_type, election_year,
        state_id, pc_id, ac_id, nomination_number, nomination_filing_date, lifecycle_stage, scrutiny_status,
        form_a_issued, form_b_issued, votes_secured, vote_share_pct, result_outcome
      ) VALUES (
        'Mohammed Tariq Ansari', $1, 'Samajwadi Party', 'SP', false, 'Vidhan Sabha (AC)', 2026,
        $2, $3, $4, 'NOM-UP-VAR-388-003', '2026-03-15', 'ACTIVE_CAMPAIGN', 'Accepted',
        true, true, 28100, 15.3, 'Under Contest'
      ) ON CONFLICT DO NOTHING;
    `, [spPartyId, upStateId, varPcId, varNorthAcId]);

    // Contender 4 (Independent)
    await client.query(`
      INSERT INTO candidate_nominations (
        candidate_name, party_id, party_name, party_abbr, is_independent, election_type, election_year,
        state_id, pc_id, ac_id, nomination_number, nomination_filing_date, lifecycle_stage, scrutiny_status,
        form_a_issued, form_b_issued, votes_secured, vote_share_pct, result_outcome
      ) VALUES (
        'Surendra Pal Singh', $1, 'Independent', 'IND', true, 'Vidhan Sabha (AC)', 2026,
        $2, $3, $4, 'NOM-UP-VAR-388-004', '2026-03-16', 'ACTIVE_CAMPAIGN', 'Accepted',
        false, false, 2250, 1.2, 'Under Contest'
      ) ON CONFLICT DO NOTHING;
    `, [indPartyId, upStateId, varPcId, varNorthAcId]);

    await client.query('COMMIT');
    console.log('🎉 Phase 1 Database Migration & Seeding completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error during Phase 1 migration:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrationAndSeed().catch(console.error);
