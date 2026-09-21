import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function run() {
  const client = await pool.connect();
  try {
    console.log('Starting migration for campaign actions & wings...');
    await client.query('BEGIN');

    await client.query(`
      CREATE TABLE IF NOT EXISTS campaign_action_types (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        short_name VARCHAR(100),
        category VARCHAR(100) DEFAULT 'Voter Outreach',
        icon VARCHAR(50) DEFAULT 'Footprints',
        badge_color VARCHAR(100) DEFAULT 'bg-emerald-100 text-emerald-800 border-emerald-200',
        dot_color VARCHAR(50) DEFAULT 'bg-emerald-500',
        metric_unit VARCHAR(100) DEFAULT 'Units',
        default_target INTEGER DEFAULT 100,
        description TEXT,
        is_active BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS campaign_action_presets (
        id VARCHAR(100) PRIMARY KEY,
        action_type_id VARCHAR(100) REFERENCES campaign_action_types(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        priority VARCHAR(50) DEFAULT 'High',
        target_metric INTEGER DEFAULT 100,
        metric_unit VARCHAR(100) DEFAULT 'Units',
        is_active BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS campaign_wings (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        lead_name VARCHAR(255),
        lead_phone VARCHAR(50),
        member_count INTEGER DEFAULT 0,
        candidate_id VARCHAR(100),
        constituency VARCHAR(255),
        description TEXT,
        is_active BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    const cols = [
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS task_code VARCHAR(100);',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS action_type VARCHAR(100);',
      "ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_type VARCHAR(50) DEFAULT 'individual';",
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_to_id VARCHAR(100);',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_to_name VARCHAR(255);',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_to_phone VARCHAR(50);',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_wing VARCHAR(100);',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS state_id INTEGER;',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS state_name VARCHAR(255);',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS district_id INTEGER;',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS district_name VARCHAR(255);',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS pc_id INTEGER;',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS pc_name VARCHAR(255);',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS ac_id INTEGER;',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS ac_name VARCHAR(255);',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS ward_id INTEGER;',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS ward VARCHAR(255);',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS booth_id INTEGER;',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS booth_code VARCHAR(100);',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS target_metric INTEGER DEFAULT 100;',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS completed_metric INTEGER DEFAULT 0;',
      "ALTER TABLE tasks ADD COLUMN IF NOT EXISTS metric_unit VARCHAR(100) DEFAULT 'Units';",
      "ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due_time VARCHAR(20) DEFAULT '18:00';",
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS supervisor VARCHAR(255);',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS briefing_notes TEXT;',
      'ALTER TABLE tasks ADD COLUMN IF NOT EXISTS volunteer_notes TEXT;',
      "ALTER TABLE tasks ADD COLUMN IF NOT EXISTS voter_feedback_tags JSONB DEFAULT '[]'::jsonb;",
      "ALTER TABLE tasks ADD COLUMN IF NOT EXISTS proof_photos JSONB DEFAULT '[]'::jsonb;",
      "ALTER TABLE tasks ADD COLUMN IF NOT EXISTS history JSONB DEFAULT '[]'::jsonb;"
    ];

    for (const c of cols) {
      await client.query(c);
    }

    const types = [
      ['door_knocking', 'Door Knocking & Canvassing', 'Door Knocking', 'Voter Outreach', 'Footprints', 'bg-emerald-100 text-emerald-800 border-emerald-200', 'bg-emerald-500', 'Households Visited', 100, 'Visit residential households, engage voters on local issues, distribute promise slips, and record sentiment.', 1],
      ['phone_banking', 'Phone Banking & Tele-Voter Drive', 'Phone Banking', 'Voter Outreach', 'PhoneCall', 'bg-blue-100 text-blue-800 border-blue-200', 'bg-blue-500', 'Calls Made', 80, 'Call registered swing & undecided voters using the campaign tele-script, clarify doubts, and record voter pledge.', 2],
      ['voter_registration', 'Form 6 Voter ID & Registration Verification', 'Voter Registration', 'Election Compliance', 'UserCheck', 'bg-purple-100 text-purple-800 border-purple-200', 'bg-purple-500', 'Forms Collected / Verified', 50, 'Assist first-time and newly relocated voters in filling ECI Form 6 and verify voter slip roll numbers.', 3],
      ['rally_logistics', 'Public Rally & Townhall Logistics', 'Rally Logistics', 'Events & Mobilization', 'Megaphone', 'bg-amber-100 text-amber-800 border-amber-200', 'bg-amber-500', 'Attendees Managed / Setup Units', 250, 'Coordinate stage setup, public address systems, crowd seating, safety barricades, and volunteer marshals.', 4],
      ['pamphlet_distribution', 'Manifesto & Literature Distribution', 'Pamphlet Drop', 'Publicity & Media', 'FileText', 'bg-indigo-100 text-indigo-800 border-indigo-200', 'bg-indigo-500', 'Pamphlets Distributed', 300, 'Distribute candidate manifesto cards, guarantee cards, and local ward newsletters in markets and traffic junctions.', 5],
      ['voter_survey', 'Ward Voter Sentiment Survey', 'Sentiment Survey', 'Political Intelligence', 'ClipboardList', 'bg-teal-100 text-teal-800 border-teal-200', 'bg-teal-500', 'Surveys Recorded', 40, 'Collect structured survey responses regarding key ward development priorities and candidate approval ratings.', 6],
      ['social_media', 'Digital & WhatsApp Group Blitz', 'Digital / WhatsApp', 'Digital Outreach', 'Share2', 'bg-pink-100 text-pink-800 border-pink-200', 'bg-pink-500', 'Broadcast Groups / Posts', 25, 'Broadcast candidate video speeches and debunk opposition claims across localized neighborhood WhatsApp groups.', 7],
      ['poll_monitoring', 'Polling Booth Monitoring & Agent Duty', 'Booth Agent Duty', 'Polling Day Operations', 'ShieldCheck', 'bg-red-100 text-red-800 border-red-200', 'bg-red-500', 'Voter Slips Checked', 500, 'Serve as official polling agent, monitor voter turnout percentage, and assist booth helpdesks outside the 100m perimeter.', 8]
    ];

    for (const t of types) {
      await client.query(`
        INSERT INTO campaign_action_types 
        (id, name, short_name, category, icon, badge_color, dot_color, metric_unit, default_target, description, sort_order)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          short_name = EXCLUDED.short_name,
          category = EXCLUDED.category,
          icon = EXCLUDED.icon,
          badge_color = EXCLUDED.badge_color,
          dot_color = EXCLUDED.dot_color,
          metric_unit = EXCLUDED.metric_unit,
          default_target = EXCLUDED.default_target,
          description = EXCLUDED.description,
          sort_order = EXCLUDED.sort_order;
      `, t);
    }

    const presets = [
      ['preset-door-01', 'door_knocking', 'Door-to-Door Voter Slip & Manifesto Blitz', 'Visit 150 households, verify electoral roll numbers, and hand over the candidate promise manifesto card.', 'High', 150, 'Households Visited', 1],
      ['preset-phone-01', 'phone_banking', 'Tele-Calling Undecided Swing Voters', 'Call 80 registered undecided voters to address power tariff subsidy and local healthcare clinic commitments.', 'Urgent', 80, 'Calls Made', 2],
      ['preset-reg-01', 'voter_registration', 'First-Time Youth Voter Form 6 Enrollment Desk', 'Help college students and young adults verify and submit online NVSP Form 6 registrations.', 'Medium', 50, 'Forms Collected / Verified', 3],
      ['preset-rally-01', 'rally_logistics', 'Corner Townhall Sound, Stage & Banner Setup', 'Coordinate PA system loudspeakers, candidate backdrop banners, and volunteer security cordons for the evening rally.', 'High', 250, 'Attendees Managed / Setup Units', 4],
      ['preset-pamph-01', 'pamphlet_distribution', 'Main Bazaar & Transit Junction Leaflet Drop', 'Distribute 300 pocket guarantee cards to shopkeepers, handloom artisans, and local shoppers.', 'Medium', 300, 'Pamphlets Distributed', 5],
      ['preset-survey-01', 'voter_survey', 'Ward Civic Amenities & Sentiment Audit', 'Survey 40 households regarding drainage, drinking water quality, and candidate approval.', 'Medium', 40, 'Surveys Recorded', 6],
      ['preset-digital-01', 'social_media', 'Local WhatsApp Group Video Broadcast Blitz', 'Distribute candidate video rebuttal against opposition claims to 25 local neighborhood groups.', 'High', 25, 'Broadcast Groups / Posts', 7],
      ['preset-booth-01', 'poll_monitoring', 'Polling Booth Morning Setup & Mock Poll Check', 'Verify EVM mock poll certification and cross-check voter identity slips at the entry gate.', 'Urgent', 500, 'Voter Slips Checked', 8]
    ];

    for (const p of presets) {
      await client.query(`
        INSERT INTO campaign_action_presets
        (id, action_type_id, title, description, priority, target_metric, metric_unit, sort_order)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (id) DO UPDATE SET
          action_type_id = EXCLUDED.action_type_id,
          title = EXCLUDED.title,
          description = EXCLUDED.description,
          priority = EXCLUDED.priority,
          target_metric = EXCLUDED.target_metric,
          metric_unit = EXCLUDED.metric_unit,
          sort_order = EXCLUDED.sort_order;
      `, p);
    }

    const wings = [
      ['youth_wing', 'Youth & Student Wing', 'Rohit Verma', '+91 98765 43210', 48, null, 'Varanasi Cantt', 'Student mobilization, campus debates, and first-time voter outreach.', 1],
      ['women_wing', 'Women Outreach Wing (Mahila Morcha)', 'Sunita Devi', '+91 98765 43211', 36, null, 'Varanasi Cantt', 'Door-to-door female voter engagement, self-help groups, and welfare campaigns.', 2],
      ['weaver_cell', 'Handloom Artisan & Trader Cell', 'Salim Ansari', '+91 98765 43212', 28, null, 'Varanasi Cantt', 'Engagement with local weavers, market associations, and business owners.', 3],
      ['it_cell', 'IT & Digital Media Cell', 'Pooja Gupta', '+91 98765 43213', 18, null, 'Varanasi Cantt', 'Social media management, WhatsApp broadcast network, and digital creatives.', 4],
      ['booth_marshals', 'Ward Booth Marshals', 'Aarav Kumar', '+91 98765 43214', 64, null, 'Varanasi Cantt', 'Polling booth security, queue management, and voter facilitation.', 5],
      ['legal_cell', 'Legal & ECI Compliance Cell', 'Adv. M. K. Pandey', '+91 98765 43215', 12, null, 'Varanasi Cantt', 'ECI code of conduct monitoring, permissions, and election law compliance.', 6]
    ];

    for (const w of wings) {
      await client.query(`
        INSERT INTO campaign_wings
        (id, name, lead_name, lead_phone, member_count, candidate_id, constituency, description, sort_order)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          lead_name = EXCLUDED.lead_name,
          lead_phone = EXCLUDED.lead_phone,
          member_count = EXCLUDED.member_count,
          constituency = EXCLUDED.constituency,
          description = EXCLUDED.description,
          sort_order = EXCLUDED.sort_order;
      `, w);
    }

    await client.query('COMMIT');
    console.log('✅ Migration succeeded: campaign_action_types, campaign_action_presets, campaign_wings, and tasks updated.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(() => process.exit(1));
