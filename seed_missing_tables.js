import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function initAndSeedTables() {
  const client = await pool.connect();
  console.log('--- Initializing and Seeding All Admin & System Tables in Neon PostgreSQL ---');

  // 1. LEADS TABLE
  await client.query(`
    CREATE TABLE IF NOT EXISTS leads (
      id VARCHAR(100) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255),
      phone VARCHAR(50),
      source VARCHAR(150),
      service_interest VARCHAR(255),
      message TEXT,
      status VARCHAR(50) DEFAULT 'New',
      assigned_to VARCHAR(255),
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const leadsCount = await client.query('SELECT COUNT(*) FROM leads;');
  if (parseInt(leadsCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial leads...');
    await client.query(`
      INSERT INTO leads (id, name, email, phone, source, service_interest, message, status, assigned_to, notes, created_at)
      VALUES
      ('ld-1', 'Siddharth Rao', 'siddharth.rao@politico.in', '+91 98200 11223', 'Public Services Page', 'AI Election Campaign Strategy Engine', 'Preparing for upcoming State Assembly elections in Maharashtra. Need complete digital and ground deployment.', 'New', NULL, NULL, '2026-08-04 12:00:00'),
      ('ld-2', 'Kavita Chawla', 'kavita.c@campaignlead.org', '+91 97111 88990', 'Contact Form', 'Booth-Level Ground Volunteer Management', 'Looking to manage 1,200 booth workers across South Delhi constituency.', 'Contacted', 'Rajesh Sharma (Admin)', 'Called candidate office. Scheduled demo for Thursday 3 PM.', '2026-08-03 15:30:00'),
      ('ld-3', 'Anil Deshmukh', 'anil.deshmukh@leader.in', '+91 98334 55667', 'Public Services Page', 'Constituency Intel & Swing Voter Analytics', 'Need detailed voter census breakdown and booth war room setup in Nagpur.', 'Qualified', 'Amit Verma (Admin)', 'High priority candidate. Proposal sent.', '2026-08-05 10:15:00'),
      ('ld-4', 'Meenakshi Sundaram', 'meenakshi.s@campaign.org', '+91 94440 12345', 'Demo Request Form', 'AI Speech Generator & Speech Localizer', 'Requires speech synthesis in Tamil and English for upcoming rally.', 'New', NULL, 'Requested phone callback tomorrow morning.', '2026-08-06 08:45:00')
      ON CONFLICT DO NOTHING;
    `);
  }

  // 2. VOLUNTEERS TABLE
  await client.query(`
    CREATE TABLE IF NOT EXISTS volunteers (
      id VARCHAR(100) PRIMARY KEY,
      user_id VARCHAR(100),
      candidate_id VARCHAR(100),
      name VARCHAR(255) NOT NULL,
      phone VARCHAR(50),
      email VARCHAR(255),
      address TEXT,
      assigned_booth VARCHAR(255),
      status VARCHAR(50) DEFAULT 'active',
      joined_at VARCHAR(50),
      tasks_completed INTEGER DEFAULT 0,
      attendance_rate INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const volCount = await client.query('SELECT COUNT(*) FROM volunteers;');
  if (parseInt(volCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial volunteers...');
    await client.query(`
      INSERT INTO volunteers (id, user_id, candidate_id, name, phone, email, address, assigned_booth, status, joined_at, tasks_completed, attendance_rate)
      VALUES
      ('vol-1', 'usr-vol1', 'usr-cand1', 'Aarav Kumar', '+91 99887 76655', 'aarav.vns@volunteers.in', 'Godowlia Crossing, Ward 12, Varanasi', 'Booth #104 (Godowlia Girls School)', 'active', '2026-03-01', 18, 94),
      ('vol-2', 'usr-vol2', 'usr-cand1', 'Priya Sharma', '+91 98765 12345', 'priya.s@volunteers.in', 'Assi Ghat Road, Varanasi', 'Booth #88 (Assi Inter College)', 'active', '2026-03-05', 24, 98),
      ('vol-3', 'usr-vol3', 'usr-cand1', 'Mohd. Salim', '+91 91234 56789', 'salim.weaver@volunteers.in', 'Madanpura, Varanasi', 'Booth #142 (Madanpura Primary Center)', 'active', '2026-03-12', 15, 88),
      ('vol-4', 'usr-vol4', 'usr-cand1', 'Vikram Singh', '+91 94150 99887', 'vikram.singh@volunteers.in', 'Lanka Crossing, Varanasi', 'Booth #72 (BHU Gate South)', 'active', '2026-03-20', 21, 92)
      ON CONFLICT DO NOTHING;
    `);
  }

  // 3. TASKS TABLE
  await client.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id VARCHAR(100) PRIMARY KEY,
      candidate_id VARCHAR(100),
      volunteer_id VARCHAR(100),
      assigned_booth VARCHAR(255),
      title VARCHAR(255) NOT NULL,
      description TEXT,
      priority VARCHAR(50) DEFAULT 'Medium',
      status VARCHAR(50) DEFAULT 'Pending',
      due_date VARCHAR(100),
      completion_notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const taskCount = await client.query('SELECT COUNT(*) FROM tasks;');
  if (parseInt(taskCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial tasks...');
    await client.query(`
      INSERT INTO tasks (id, candidate_id, volunteer_id, assigned_booth, title, description, priority, status, due_date, completion_notes, created_at)
      VALUES
      ('tsk-101', 'usr-cand1', 'vol-1', 'Booth #104', 'Door-to-Door Pamphlet Distribution', 'Distribute handloom worker welfare pamphlets in Godowlia Ward 12 households.', 'High', 'Completed', '2026-08-04T18:00:00Z', 'Covered 140 households. High enthusiasm among shop owners.', '2026-08-02T09:00:00Z'),
      ('tsk-102', 'usr-cand1', 'vol-2', 'Booth #88', 'Youth Voter Registration Verification', 'Verify 50 new voter applications submitted from BHU campus hostel block.', 'High', 'In Progress', '2026-08-06T17:00:00Z', NULL, '2026-08-03T10:00:00Z'),
      ('tsk-103', 'usr-cand1', 'vol-3', 'Booth #142', 'Corner Meeting Setup at Madanpura', 'Arrange sound system, 100 chairs, and banners for candidate evening address.', 'Medium', 'Pending', '2026-08-07T16:00:00Z', NULL, '2026-08-04T11:00:00Z')
      ON CONFLICT DO NOTHING;
    `);
  }

  // 4. CAMPAIGN METRICS TABLE
  await client.query(`
    CREATE TABLE IF NOT EXISTS campaign_metrics (
      id VARCHAR(100) PRIMARY KEY,
      user_id VARCHAR(100),
      volunteers_active INTEGER DEFAULT 0,
      booths_covered_percent NUMERIC(5,2) DEFAULT 0,
      sentiment_score INTEGER DEFAULT 0,
      survey_count INTEGER DEFAULT 0,
      social_reach INTEGER DEFAULT 0,
      funds_utilized_percent NUMERIC(5,2) DEFAULT 0,
      metric_date VARCHAR(50),
      trend_indicators JSONB DEFAULT '{}'::jsonb,
      recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const metricsCount = await client.query('SELECT COUNT(*) FROM campaign_metrics;');
  if (parseInt(metricsCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial campaign metrics...');
    await client.query(`
      INSERT INTO campaign_metrics (id, user_id, volunteers_active, booths_covered_percent, sentiment_score, survey_count, social_reach, funds_utilized_percent, metric_date, trend_indicators)
      VALUES
      ('met-001', 'usr-cand1', 342, 81.5, 42, 4280, 185000, 64.2, '2026-08-05', '{"volunteersChange": 12.4, "boothsChange": 5.2, "sentimentChange": 8.1}'::jsonb)
      ON CONFLICT DO NOTHING;
    `);
  }

  // 5. READINESS REPORTS TABLE
  await client.query(`
    CREATE TABLE IF NOT EXISTS readiness_reports (
      id VARCHAR(100) PRIMARY KEY,
      user_id VARCHAR(100),
      input_id VARCHAR(100),
      overall_score INTEGER NOT NULL,
      organization_score INTEGER DEFAULT 80,
      digital_score INTEGER DEFAULT 75,
      resources_score INTEGER DEFAULT 70,
      voter_score INTEGER DEFAULT 80,
      visibility_score INTEGER DEFAULT 80,
      strengths JSONB DEFAULT '[]'::jsonb,
      weaknesses JSONB DEFAULT '[]'::jsonb,
      recommendations JSONB DEFAULT '[]'::jsonb,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const readinessCount = await client.query('SELECT COUNT(*) FROM readiness_reports;');
  if (parseInt(readinessCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial readiness report...');
    await client.query(`
      INSERT INTO readiness_reports (id, user_id, input_id, overall_score, organization_score, digital_score, resources_score, voter_score, visibility_score, strengths, weaknesses, recommendations)
      VALUES
      (
        'rep-001', 'usr-cand1', 'inp-001', 78, 82, 74, 68, 85, 80,
        '["Strong booth-level volunteer coverage (82% booths covered)", "High positive sentiment among youth voters in urban areas", "Clear manifesto localized to handloom and heritage worker concerns"]'::jsonb,
        '["Limited budget allocation for traditional hoarding and regional print media", "Low volunteer check-in rate in outer rural ward clusters"]'::jsonb,
        '["Deploy targeted WhatsApp broadcast campaign for rural ward booths 110-145.", "Increase ground rally frequency in weaver-heavy clusters during morning hours."]'::jsonb
      )
      ON CONFLICT DO NOTHING;
    `);
  }

  // 6. SYSTEM SETTINGS TABLE (Persists all platform branding, hero presets, payment, communication, AI keys, security config, feature flags)
  await client.query(`
    CREATE TABLE IF NOT EXISTS system_settings (
      id VARCHAR(100) PRIMARY KEY DEFAULT 'global_config',
      branding JSONB DEFAULT '{"brandName": "AI Election Campaign OS", "theme": "dark", "primaryColor": "#2563eb", "tagline": "Empowering Democratic Leadership with Intelligence"}'::jsonb,
      hero_presets JSONB DEFAULT '[]'::jsonb,
      payment_config JSONB DEFAULT '{"gateway": "razorpay", "razorpayKeyId": "rzp_test_9923812", "stripePublicKey": "pk_test_51Mz", "currency": "INR", "testMode": true}'::jsonb,
      communication_config JSONB DEFAULT '{"provider": "twilio", "twilioSid": "AC_test_88123", "sendgridApiKey": "SG.test", "smtpHost": "smtp.sendgrid.net", "smtpPort": 587}'::jsonb,
      ai_keys_config JSONB DEFAULT '{"geminiApiKey": "AIzaSy_test", "modelAlias": "gemini-3.6-flash", "dailyLimit": 50000, "perUserLimit": 100}'::jsonb,
      security_config JSONB DEFAULT '{"mfaRequired": true, "maxFailedLoginAttempts": 5, "sessionTimeoutMinutes": 60}'::jsonb,
      feature_flags JSONB DEFAULT '{"enableAiWarRoom": true, "enableGisMapping": true, "enableWhatsAppBroadcast": true}'::jsonb,
      booth_search_config JSONB DEFAULT '{"radiusKm": 5, "enableGpsLocate": true}'::jsonb,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const sysSettingsCount = await client.query('SELECT COUNT(*) FROM system_settings;');
  if (parseInt(sysSettingsCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial system settings...');
    const initialHeroPresets = [
      {
        id: 'hero-1',
        title: 'Win Elections with Real-Time Data Intelligence & AI War Room',
        badge: '⚡ NEXT-GEN ELECTION CAMPAIGN ENGINE 2026',
        subheadline: 'Empower your constituency campaign with booth-level AI analytics, automated voter sentiment tracking, localized rally speeches, and GPS volunteer coordination.',
        ctaText: 'Get Campaign Proposal',
        ctaTarget: 'onboarding_modal',
        gradientTheme: 'saffron_blue',
        gradientFrom: 'from-blue-800',
        gradientVia: 'via-indigo-800',
        gradientTo: 'to-amber-600',
        bannerImage: null,
        active: true,
        updatedAt: new Date().toISOString()
      },
      {
        id: 'hero-2',
        title: 'Transform Your Constituency Into an Unstoppable Electoral Victory Engine',
        badge: '🏛️ PARLIAMENTARY & ASSEMBLY WAR ROOM',
        subheadline: 'Direct booth captains, generate localized rally speeches in regional dialects, and track swing voters in real-time.',
        ctaText: 'Launch Candidate Onboarding',
        ctaTarget: 'onboarding_modal',
        gradientTheme: 'sunset_fire',
        gradientFrom: 'from-amber-600',
        gradientVia: 'via-orange-600',
        gradientTo: 'to-red-700',
        bannerImage: null,
        active: false,
        updatedAt: new Date(Date.now() - 86400000).toISOString()
      }
    ];
    await client.query(`
      INSERT INTO system_settings (id, branding, hero_presets, payment_config, communication_config, ai_keys_config, security_config, feature_flags, booth_search_config)
      VALUES
      (
        'global_config',
        '{"brandName": "AI Election Campaign OS", "theme": "dark", "primaryColor": "#2563eb", "tagline": "Empowering Democratic Leadership with Intelligence"}'::jsonb,
        $1::jsonb,
        '{"gateway": "razorpay", "razorpayKeyId": "rzp_test_9923812", "stripePublicKey": "pk_test_51Mz", "currency": "INR", "testMode": true}'::jsonb,
        '{"provider": "twilio", "twilioSid": "AC_test_88123", "sendgridApiKey": "SG.test", "smtpHost": "smtp.sendgrid.net", "smtpPort": 587}'::jsonb,
        '{"geminiApiKey": "AIzaSy_test", "modelAlias": "gemini-3.6-flash", "dailyLimit": 50000, "perUserLimit": 100}'::jsonb,
        '{"mfaRequired": true, "maxFailedLoginAttempts": 5, "sessionTimeoutMinutes": 60}'::jsonb,
        '{"enableAiWarRoom": true, "enableGisMapping": true, "enableWhatsAppBroadcast": true}'::jsonb,
        '{"radiusKm": 5, "enableGpsLocate": true}'::jsonb
      )
      ON CONFLICT DO NOTHING;
    `, [JSON.stringify(initialHeroPresets)]);
  }

  // 7. CAMPAIGN TELEMETRY TABLE (Super Admin Monitoring)
  await client.query(`
    CREATE TABLE IF NOT EXISTS campaign_telemetry (
      id VARCHAR(100) PRIMARY KEY,
      candidate_name VARCHAR(255) NOT NULL,
      constituency VARCHAR(255),
      state VARCHAR(100),
      readiness_score INTEGER DEFAULT 0,
      volunteer_count INTEGER DEFAULT 0,
      booth_coverage_pct INTEGER DEFAULT 0,
      last_activity_days_ago INTEGER DEFAULT 0,
      sentiment_score INTEGER DEFAULT 50,
      election_proximity_days INTEGER DEFAULT 60,
      flags JSONB DEFAULT '[]'::jsonb,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const telCount = await client.query('SELECT COUNT(*) FROM campaign_telemetry;');
  if (parseInt(telCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial campaign telemetry...');
    await client.query(`
      INSERT INTO campaign_telemetry (id, candidate_name, constituency, state, readiness_score, volunteer_count, booth_coverage_pct, last_activity_days_ago, sentiment_score, election_proximity_days, flags)
      VALUES
      ('cmp_001', 'Rajesh Kumar', 'Varanasi', 'Uttar Pradesh', 84, 1420, 88, 1, 68, 45, '[]'::jsonb),
      ('cmp_002', 'Priya Sharma', 'Gorakhpur', 'Uttar Pradesh', 62, 0, 45, 8, 42, 30, '["Zero Volunteers", "No Activity >7 Days", "Low Sentiment (<50)"]'::jsonb),
      ('cmp_003', 'Amit Verma', 'Patna Sahib', 'Bihar', 91, 2850, 96, 0, 78, 60, '[]'::jsonb),
      ('cmp_004', 'Kavita Singh', 'South Delhi', 'Delhi', 76, 890, 72, 2, 61, 50, '[]'::jsonb)
      ON CONFLICT DO NOTHING;
    `);
  }

  // 8. AI USAGE LOGS TABLE
  await client.query(`
    CREATE TABLE IF NOT EXISTS ai_usage_logs (
      id VARCHAR(100) PRIMARY KEY,
      user_name VARCHAR(255) NOT NULL,
      tool_name VARCHAR(255) NOT NULL,
      tokens INTEGER DEFAULT 0,
      cost_usd NUMERIC(10,4) DEFAULT 0.0000,
      status VARCHAR(100) DEFAULT 'Success',
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const aiLogCount = await client.query('SELECT COUNT(*) FROM ai_usage_logs;');
  if (parseInt(aiLogCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial AI usage logs...');
    await client.query(`
      INSERT INTO ai_usage_logs (id, user_name, tool_name, tokens, cost_usd, status, timestamp)
      VALUES
      ('log_101', 'Rajesh Kumar', 'Speech Generator', 1420, 0.0028, 'Success', '2026-08-06 10:14:22'),
      ('log_102', 'Priya Sharma', 'Manifesto Writer', 2850, 0.0057, 'Success', '2026-08-06 10:12:05'),
      ('log_103', 'Amit Verma', 'Opposition Counter', 820, 0.0016, 'Success', '2026-08-06 09:55:10'),
      ('log_104', 'Kavita Singh', 'Speech Generator', 0, 0.0000, 'Failed (Rate Limit)', '2026-08-06 09:30:00'),
      ('log_105', 'Siddharth Rao', 'AI Campaign Plan', 3400, 0.0068, 'Success', '2026-08-07 11:20:00')
      ON CONFLICT DO NOTHING;
    `);
  }

  // 9. AUDIT LOGS TABLE
  await client.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id VARCHAR(100) PRIMARY KEY,
      action VARCHAR(100) NOT NULL,
      performed_by VARCHAR(255) NOT NULL,
      role VARCHAR(50) DEFAULT 'admin',
      target VARCHAR(255),
      ip_address VARCHAR(50) DEFAULT '127.0.0.1',
      status VARCHAR(50) DEFAULT 'SUCCESS',
      details TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const auditCount = await client.query('SELECT COUNT(*) FROM audit_logs;');
  if (parseInt(auditCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial audit logs...');
    await client.query(`
      INSERT INTO audit_logs (id, action, performed_by, role, target, ip_address, status, details, created_at)
      VALUES
      ('log_101', 'APPROVE_USER', 'admin.vikram@election.in', 'admin', 'Priya Sharma (Candidate ID: usr_002)', '103.24.12.88', 'SUCCESS', 'Approved candidate application for Gorakhpur constituency.', '2026-08-07 09:15:00'),
      ('log_102', 'UPDATE_CONSTITUENCY', 'admin.vikram@election.in', 'admin', 'Varanasi North Ward #12', '103.24.12.88', 'SUCCESS', 'Updated population census metrics from 1,10,000 to 1,20,000.', '2026-08-06 14:20:10'),
      ('log_103', 'UPDATE_AI_QUOTA', 'super.admin@election.in', 'super_admin', 'Global Candidate Monthly Quota', '157.34.19.11', 'SUCCESS', 'Elevated candidate monthly limit to 50 AI requests.', '2026-08-06 11:05:40'),
      ('log_104', 'SYSTEM_SETTINGS_UPDATE', 'super.admin@election.in', 'super_admin', 'Global Hero Banner & Payment Gateway', '157.34.19.11', 'SUCCESS', 'Updated hero preset and verified Razorpay test key.', '2026-08-07 08:30:00')
      ON CONFLICT DO NOTHING;
    `);
  }

  // 10. REPORTS ANALYTICS TABLE
  await client.query(`
    CREATE TABLE IF NOT EXISTS reports_analytics (
      id VARCHAR(100) PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      category VARCHAR(100) DEFAULT 'General',
      description TEXT,
      export_format VARCHAR(20) DEFAULT 'PDF',
      created_by VARCHAR(255) DEFAULT 'System Admin',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const reportsCount = await client.query('SELECT COUNT(*) FROM reports_analytics;');
  if (parseInt(reportsCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial reports analytics...');
    await client.query(`
      INSERT INTO reports_analytics (id, title, category, description, export_format, created_by)
      VALUES
      ('rep_001', 'User & Candidate Growth Report', 'Growth', '30-day onboarding, approval conversion rate & retention', 'PDF', 'System Admin'),
      ('rep_002', 'Campaign Performance & Readiness Summary', 'Operations', '5-Pillar audit scores, volunteer counts & booth GIS coverage', 'EXCEL', 'System Admin'),
      ('rep_003', 'AI Engine Utilization & Cost Disclosure', 'AI Intelligence', 'Gemini 3.6 API token consumption per tool & candidate billing', 'PDF', 'Super Admin'),
      ('rep_004', 'Constituency & Polling Ward Demographics', 'GIS Demographics', 'Electoral literacy, urban ratio & victory margin analyses', 'CSV', 'System Admin')
      ON CONFLICT DO NOTHING;
    `);
  }

  // 11. CAMPAIGN SETTINGS TABLE
  await client.query(`
    CREATE TABLE IF NOT EXISTS campaign_settings (
      id SERIAL PRIMARY KEY,
      campaign_id INTEGER,
      branding JSONB DEFAULT '{"brandName": "AI Election Campaign OS", "theme": "dark"}'::jsonb,
      notifications_enabled BOOLEAN DEFAULT true,
      target_voter_goal INTEGER DEFAULT 100000,
      booth_count INTEGER DEFAULT 150,
      ai_features_enabled BOOLEAN DEFAULT true,
      field_tracking_enabled BOOLEAN DEFAULT true,
      currency VARCHAR(10) DEFAULT 'INR',
      meta JSONB DEFAULT '{}'::jsonb,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const settingsCount = await client.query('SELECT COUNT(*) FROM campaign_settings;');
  if (parseInt(settingsCount.rows[0].count, 10) === 0) {
    console.log('Seeding initial campaign settings...');
    await client.query(`
      INSERT INTO campaign_settings (id, campaign_id, branding, notifications_enabled, target_voter_goal, booth_count, ai_features_enabled, field_tracking_enabled, currency, meta)
      VALUES
      (1, NULL, '{"brandName": "AI Election Campaign OS", "theme": "dark", "primaryColor": "#2563eb", "tagline": "Empowering Democratic Leadership with Intelligence"}'::jsonb, true, 100000, 150, true, true, 'INR', '{}'::jsonb)
      ON CONFLICT DO NOTHING;
    `);
  }

  console.log('--- All requested tables and seeds initialized successfully in Neon! ---');
  client.release();
  await pool.end();
}

initAndSeedTables().catch(err => {
  console.error('Setup error:', err);
  pool.end();
});
