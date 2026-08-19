import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function initAndSeedVmsTables() {
  const client = await pool.connect();
  console.log('--- Initializing VMS (Volunteer Management System) Tables in Neon DB ---');

  // 1. ALTER OR CREATE VOLUNTEERS TABLE WITH FULL VMS SCHEMA
  await client.query(`
    CREATE TABLE IF NOT EXISTS volunteers (
      id VARCHAR(100) PRIMARY KEY,
      user_id VARCHAR(100),
      candidate_id VARCHAR(100),
      candidate_name VARCHAR(255) DEFAULT 'Rajesh Sharma',
      name VARCHAR(255) NOT NULL,
      phone VARCHAR(50),
      email VARCHAR(255),
      address TEXT,
      role VARCHAR(50) DEFAULT 'volunteer',
      designation VARCHAR(100) DEFAULT 'Booth Worker',
      region VARCHAR(255) DEFAULT 'Ward #12 - Godowlia',
      assigned_booth_id VARCHAR(100) DEFAULT 'BTH-104',
      assigned_booth VARCHAR(255) DEFAULT 'Booth #104 (Godowlia Girls School)',
      booth_preference VARCHAR(255),
      skills JSONB DEFAULT '[]'::jsonb,
      total_hours INTEGER DEFAULT 0,
      tasks_completed INTEGER DEFAULT 0,
      tasks_total INTEGER DEFAULT 0,
      attendance_rate INTEGER DEFAULT 95,
      status VARCHAR(50) DEFAULT 'Approved',
      joined_at VARCHAR(50),
      avatar TEXT,
      recent_logs JSONB DEFAULT '[]'::jsonb,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Add missing columns if volunteers table already existed from previous seed
  const volCols = [
    "ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS candidate_name VARCHAR(255) DEFAULT 'Rajesh Sharma';",
    "ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'volunteer';",
    "ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS designation VARCHAR(100) DEFAULT 'Booth Worker';",
    "ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS region VARCHAR(255) DEFAULT 'Ward #12 - Godowlia';",
    "ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS assigned_booth_id VARCHAR(100) DEFAULT 'BTH-104';",
    "ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS booth_preference VARCHAR(255);",
    "ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS skills JSONB DEFAULT '[]'::jsonb;",
    "ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS total_hours INTEGER DEFAULT 0;",
    "ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS tasks_total INTEGER DEFAULT 0;",
    "ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS avatar TEXT;",
    "ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS recent_logs JSONB DEFAULT '[]'::jsonb;"
  ];
  for (const alterQuery of volCols) {
    try { await client.query(alterQuery); } catch (e) { console.log('Column alter note:', e.message); }
  }

  // Seed volunteers if count is < 5
  const volCount = await client.query('SELECT COUNT(*) FROM volunteers;');
  if (parseInt(volCount.rows[0].count, 10) < 5) {
    console.log('Seeding full VMS volunteers list...');
    await client.query(`
      INSERT INTO volunteers (id, user_id, candidate_id, candidate_name, name, phone, email, address, role, designation, region, assigned_booth_id, assigned_booth, booth_preference, skills, total_hours, tasks_completed, tasks_total, attendance_rate, status, joined_at, avatar, recent_logs)
      VALUES
      ('vol-101', 'usr-vol1', 'cand-101', 'Rajesh Sharma', 'Aarav Kumar', '+91 99887 76655', 'aarav.vns@volunteers.in', 'B-14/2, Godowlia Main Road, Varanasi', 'volunteer', 'Booth Captain', 'Ward #12 - Godowlia', 'BTH-104', 'Booth #104 (Godowlia Girls School)', 'Booth #104 (Godowlia Girls School)', '["Door Canvassing", "Bhojpuri & Hindi", "Event Setup"]'::jsonb, 128, 32, 35, 96, 'Approved', '2026-02-10', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', '[{"id": "log-1", "activity": "Door-to-door pamphlet distribution", "hours": 6, "date": "2026-08-04", "region": "Ward #12 - Godowlia"}]'::jsonb),
      ('vol-102', 'usr-vol2', 'cand-101', 'Rajesh Sharma', 'Priya Sharma', '+91 98765 12345', 'priya.s@volunteers.in', 'Assi Ghat Lane 4, Varanasi', 'volunteer', 'Ground Canvasser', 'Ward #5 - Assi Ghat', 'BTH-108', 'Booth #108 (Assi Inter College)', 'Booth #108 (Assi Inter College)', '["Youth Mobilization", "Social Media", "Survey Conduct"]'::jsonb, 145, 41, 42, 98, 'Approved', '2026-02-14', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80', '[{"id": "log-3", "activity": "Ghat corner rally management", "hours": 8, "date": "2026-08-04", "region": "Ward #5 - Assi Ghat"}]'::jsonb),
      ('vol-103', 'usr-vol3', 'cand-101', 'Rajesh Sharma', 'Mohd. Salim Ansari', '+91 91234 56789', 'salim.weaver@volunteers.in', 'Madanpura Handloom Colony, Varanasi', 'volunteer', 'Community Outreach Lead', 'Ward #14 - Madanpura', 'BTH-112', 'Booth #112 (Madanpura Primary Center)', 'Booth #112 (Madanpura Primary Center)', '["Handloom Weaver Network", "Public Speaking", "Urdu & Hindi"]'::jsonb, 112, 28, 30, 91, 'Approved', '2026-02-20', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80', '[{"id": "log-5", "activity": "Artisan welfare meeting setup", "hours": 7, "date": "2026-08-03", "region": "Ward #14 - Madanpura"}]'::jsonb),
      ('vol-104', 'usr-vol4', 'cand-101', 'Rajesh Sharma', 'Vikram Singh', '+91 94150 99887', 'vikram.singh@volunteers.in', 'Lanka Crossing, Varanasi', 'volunteer', 'Event Logistics', 'Ward #8 - Lanka Chowk', 'BTH-102', 'Booth #102 (BHU Gate South)', 'Booth #102 (BHU Gate South)', '["Sound & Stage Setup", "Crowd Management", "Driving"]'::jsonb, 94, 22, 25, 89, 'Approved', '2026-03-01', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80', '[]'::jsonb),
      ('vol-105', 'usr-vol5', 'cand-101', 'Rajesh Sharma', 'Sunita Devi', '+91 97920 44332', 'sunita.devi@volunteers.in', 'Dashashwamedh Ghat Road, Varanasi', 'volunteer', 'Women Wing Coordinator', 'Ward #18 - Dashashwamedh', 'BTH-110', 'Booth #110 (Ghat Sanskrit School)', 'Booth #110 (Ghat Sanskrit School)', '["Self-Help Groups", "Micro-Meetings", "Bhojpuri"]'::jsonb, 168, 48, 50, 99, 'Approved', '2026-01-18', 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=150&auto=format&fit=crop&q=80', '[]'::jsonb)
      ON CONFLICT (id) DO UPDATE SET
        region = EXCLUDED.region,
        assigned_booth = EXCLUDED.assigned_booth,
        candidate_name = EXCLUDED.candidate_name,
        role = EXCLUDED.role;
    `);
  }

  // 2. VMS PENDING APPLICATIONS TABLE
  await client.query(`
    CREATE TABLE IF NOT EXISTS vms_pending_applications (
      id VARCHAR(100) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255),
      phone VARCHAR(50),
      address TEXT,
      candidate_id VARCHAR(100) DEFAULT 'cand-101',
      candidate_name VARCHAR(255) DEFAULT 'Rajesh Sharma',
      booth_preference VARCHAR(255),
      role VARCHAR(50) DEFAULT 'volunteer',
      applied_date VARCHAR(50),
      status VARCHAR(50) DEFAULT 'Pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const appCount = await client.query('SELECT COUNT(*) FROM vms_pending_applications;');
  if (parseInt(appCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial VMS pending applications...');
    await client.query(`
      INSERT INTO vms_pending_applications (id, name, email, phone, address, candidate_id, candidate_name, booth_preference, role, applied_date, status)
      VALUES
      ('app-201', 'Karan Patel', 'karan.patel@gmail.com', '+91 98221 00998', 'Sigra Chauraha, Varanasi', 'cand-101', 'Rajesh Sharma', 'Booth #105 (Sigra Stadium Complex)', 'volunteer', '2026-08-06', 'Pending'),
      ('app-202', 'Ananya Gupta', 'ananya.vns@yahoo.com', '+91 97112 33445', 'BHU Campus Hostel 12, Varanasi', 'cand-101', 'Rajesh Sharma', 'Booth #102 (BHU Gate South)', 'volunteer', '2026-08-05', 'Pending')
      ON CONFLICT (id) DO NOTHING;
    `);
  }

  // 3. VMS BOOTHS TABLE
  await client.query(`
    CREATE TABLE IF NOT EXISTS vms_booths (
      booth_code VARCHAR(100) PRIMARY KEY,
      booth_name VARCHAR(255) NOT NULL,
      ward VARCHAR(255),
      voter_count INTEGER DEFAULT 0,
      is_critical BOOLEAN DEFAULT false,
      critical_reason TEXT,
      assigned_volunteers_count INTEGER DEFAULT 0,
      assigned_volunteers JSONB DEFAULT '[]'::jsonb,
      last_check_in VARCHAR(100),
      coverage_status VARCHAR(50) DEFAULT 'Yellow',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const bthCount = await client.query('SELECT COUNT(*) FROM vms_booths;');
  if (parseInt(bthCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial VMS booths...');
    await client.query(`
      INSERT INTO vms_booths (booth_code, booth_name, ward, voter_count, is_critical, critical_reason, assigned_volunteers_count, assigned_volunteers, last_check_in, coverage_status)
      VALUES
      ('BTH-101', 'Booth #101 (Godowlia Primary School)', 'Ward #12 - Godowlia', 1420, true, 'Swing Booth / 8% Margin in 2022', 4, '["Aarav Kumar", "Ramesh Chandra"]'::jsonb, '2026-08-07 09:15 AM', 'Green'),
      ('BTH-102', 'Booth #102 (BHU Gate South)', 'Ward #8 - Lanka Chowk', 1850, true, 'High Youth & Student Voter Density', 2, '["Vikram Singh"]'::jsonb, '2026-08-07 08:30 AM', 'Yellow'),
      ('BTH-104', 'Booth #104 (Godowlia Girls School)', 'Ward #12 - Godowlia', 1100, false, '', 3, '["Aarav Kumar"]'::jsonb, '2026-08-07 10:05 AM', 'Green'),
      ('BTH-108', 'Booth #108 (Assi Inter College)', 'Ward #5 - Assi Ghat', 1650, false, '', 3, '["Priya Sharma", "Neha Srivastava"]'::jsonb, '2026-08-07 09:40 AM', 'Green'),
      ('BTH-110', 'Booth #110 (Ghat Sanskrit School)', 'Ward #18 - Dashashwamedh', 1280, false, '', 2, '["Sunita Devi"]'::jsonb, '2026-08-06 05:20 PM', 'Yellow'),
      ('BTH-112', 'Booth #112 (Madanpura Primary Center)', 'Ward #14 - Madanpura', 1980, true, 'Artisan Community & High Minority Turnout', 1, '["Mohd. Salim Ansari"]'::jsonb, '2026-08-07 07:50 AM', 'Yellow'),
      ('BTH-115', 'Booth #115 (Cantt Station Ground)', 'Ward #10 - Cantt Station', 1540, false, '', 0, '[]'::jsonb, 'Never', 'Red')
      ON CONFLICT (booth_code) DO NOTHING;
    `);
  }

  // 4. TASKS TABLE WITH VMS EXTENSION
  await client.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id VARCHAR(100) PRIMARY KEY,
      candidate_id VARCHAR(100) DEFAULT 'cand-101',
      volunteer_id VARCHAR(100),
      assigned_booth VARCHAR(255),
      assigned_type VARCHAR(50) DEFAULT 'individual',
      assigned_to VARCHAR(255),
      title VARCHAR(255) NOT NULL,
      description TEXT,
      deadline VARCHAR(100),
      priority VARCHAR(50) DEFAULT 'Medium',
      status VARCHAR(50) DEFAULT 'Pending',
      due_date VARCHAR(100),
      completion_notes TEXT,
      photos JSONB DEFAULT '[]'::jsonb,
      is_overdue BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const taskAlters = [
    "ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_type VARCHAR(50) DEFAULT 'individual';",
    "ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_to VARCHAR(255);",
    "ALTER TABLE tasks ADD COLUMN IF NOT EXISTS deadline VARCHAR(100);",
    "ALTER TABLE tasks ADD COLUMN IF NOT EXISTS photos JSONB DEFAULT '[]'::jsonb;",
    "ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_overdue BOOLEAN DEFAULT false;"
  ];
  for (const alterQuery of taskAlters) {
    try { await client.query(alterQuery); } catch (e) { console.log('Task column alter note:', e.message); }
  }

  const tskCount = await client.query('SELECT COUNT(*) FROM tasks;');
  if (parseInt(tskCount.rows[0].count, 10) < 4) {
    console.log('Seeding initial VMS tasks...');
    await client.query(`
      INSERT INTO tasks (id, candidate_id, volunteer_id, assigned_booth, assigned_type, assigned_to, title, description, deadline, priority, status, completion_notes, photos, is_overdue)
      VALUES
      ('tsk-301', 'cand-101', 'vol-101', 'Booth #104 (Godowlia Girls School)', 'individual', 'Aarav Kumar', 'Door-to-Door Manifesto Pamphlet Distribution', 'Distribute candidate promise slips and verify voter contact details in Ward #12.', '2026-08-08', 'High', 'In Progress', 'Covered 120 households near temple street. 15 voter slips updated.', '["https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=300&auto=format&fit=crop&q=80"]'::jsonb, false),
      ('tsk-302', 'cand-101', 'vol-102', 'Booth #108 (Assi Inter College)', 'group', 'Youth Wing', 'Assi Ghat Evening Public Rally Sound Setup', 'Coordinate with stage audio technicians and manage corner crowd seating.', '2026-08-05', 'High', 'Pending', '', '[]'::jsonb, true),
      ('tsk-303', 'cand-101', 'vol-104', 'Booth #102 (BHU Gate South)', 'individual', 'Vikram Singh', 'Voter List Verification & Form 6 Collection', 'Help new voters fill Form 6 registration slips near BHU campus.', '2026-08-10', 'Medium', 'Pending', '', '[]'::jsonb, false),
      ('tsk-304', 'cand-101', 'vol-103', 'Booth #112 (Madanpura Primary Center)', 'group', 'Women Wing', 'Handloom Weaver SHG Women Meeting', 'Organize micro-dialogue with women weavers regarding craft insurance.', '2026-08-04', 'High', 'Completed', 'Successfully conducted meeting with 45 women weavers. High enthusiasm.', '["https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=300&auto=format&fit=crop&q=80"]'::jsonb, false)
      ON CONFLICT (id) DO UPDATE SET
        assigned_to = EXCLUDED.assigned_to,
        assigned_booth = EXCLUDED.assigned_booth,
        deadline = EXCLUDED.deadline;
    `);
  }

  // 5. VMS ATTENDANCE LOGS TABLE
  await client.query(`
    CREATE TABLE IF NOT EXISTS vms_attendance_logs (
      id VARCHAR(100) PRIMARY KEY,
      volunteer_id VARCHAR(100),
      volunteer_name VARCHAR(255),
      booth_code VARCHAR(100),
      booth_name VARCHAR(255),
      check_in_time VARCHAR(100),
      geo_coords VARCHAR(255),
      status VARCHAR(50) DEFAULT 'Present',
      is_locked BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const attCount = await client.query('SELECT COUNT(*) FROM vms_attendance_logs;');
  if (parseInt(attCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial VMS attendance logs...');
    await client.query(`
      INSERT INTO vms_attendance_logs (id, volunteer_id, volunteer_name, booth_code, booth_name, check_in_time, geo_coords, status, is_locked)
      VALUES
      ('att-401', 'vol-101', 'Aarav Kumar', 'BTH-104', 'Booth #104 (Godowlia Girls School)', '2026-08-07 08:30 AM', '25.3109° N, 83.0104° E (Godowlia Chowk)', 'Present', true),
      ('att-402', 'vol-102', 'Priya Sharma', 'BTH-108', 'Booth #108 (Assi Inter College)', '2026-08-07 08:45 AM', '25.2820° N, 82.9982° E (Assi Ghat Road)', 'Present', true),
      ('att-403', 'vol-104', 'Vikram Singh', 'BTH-102', 'Booth #102 (BHU Gate South)', '2026-08-07 09:15 AM', '25.2677° N, 82.9913° E (BHU Gate)', 'Late', false)
      ON CONFLICT (id) DO NOTHING;
    `);
  }

  // 6. VMS RALLY REPORTS TABLE
  await client.query(`
    CREATE TABLE IF NOT EXISTS vms_rally_reports (
      id VARCHAR(100) PRIMARY KEY,
      rally_name VARCHAR(255) NOT NULL,
      location VARCHAR(255),
      estimated_crowd INTEGER DEFAULT 0,
      issues_faced TEXT,
      submitted_by VARCHAR(255),
      timestamp VARCHAR(100),
      photos JSONB DEFAULT '[]'::jsonb,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const ralCount = await client.query('SELECT COUNT(*) FROM vms_rally_reports;');
  if (parseInt(ralCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial VMS rally reports...');
    await client.query(`
      INSERT INTO vms_rally_reports (id, rally_name, location, estimated_crowd, issues_faced, submitted_by, timestamp, photos)
      VALUES
      ('ral-501', 'Ganga Ghat Youth & Artisan Swabhiman Rally', 'Assi Ghat Open Lawn, Varanasi', 4500, 'Traffic congestion near Sonarpura crossing; sound system permit delayed by 20 mins.', 'Priya Sharma', '2026-08-04 07:30 PM', '["https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=400&auto=format&fit=crop&q=80", "https://images.unsplash.com/photo-1511578314322-379afb476865?w=400&auto=format&fit=crop&q=80"]'::jsonb)
      ON CONFLICT (id) DO NOTHING;
    `);
  }

  console.log('--- All VMS Tables & Seeds Successfully Provisioned in Neon DB! ---');
  client.release();
  await pool.end();
}

initAndSeedVmsTables().catch(err => {
  console.error('VMS Setup error:', err);
  pool.end();
});
