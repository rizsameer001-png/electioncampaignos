import pg from 'pg';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function fix() {
  const candidateId = 'usr-cand-1789853241511';
  const candidateName = 'Z Basu';
  const managerId = 'cm-1789934992817';
  const managerName = 'aman k';
  const volId = 'vol-vol-1790070297947';
  const email = 'aazuo007@gmail.com';
  const name = 'Azzu k';
  const phone = '9876554430';
  const ward = 'Ward 12 - Dashashwamedh';
  const booth = 'Booth #105 Panchayat Bhawan Cantt Board';

  console.log('Starting DB hierarchy update for Azzu k under Z Basu...');

  try {
    // 1. Update user
    const q1 = await pool.query(`
      UPDATE users SET
        user_code = $1,
        name = $2,
        role = 'volunteer',
        assigned_candidate_id = $3,
        assigned_candidate_name = $4,
        constituency_name = 'Lucknow Central (AC-101)',
        booth_number = '105',
        status = 'active',
        updated_at = CURRENT_TIMESTAMP
      WHERE email = $5 RETURNING id, email, user_code, assigned_candidate_id, assigned_candidate_name;
    `, [volId, name, candidateId, candidateName, email]);
    console.log('1. User updated:', q1.rows[0]);

    // 2. Update volunteer in volunteers table
    const q2 = await pool.query(`
      UPDATE volunteers SET
        id = $1,
        user_id = $1,
        name = $2,
        phone = $3,
        candidate_id = $4,
        candidate_name = $5,
        manager_id = $6,
        reporting_manager_id = $6,
        reporting_manager_name = $7,
        ward = $8,
        region = $8,
        assigned_booth = $9,
        assigned_booth_id = $9,
        role = 'volunteer',
        designation = 'Field Volunteer',
        status = 'Active',
        is_active = true,
        is_deleted = false,
        updated_at = CURRENT_TIMESTAMP
      WHERE email = $10 OR id = $1 OR id = 'vol-1790070297947'
      RETURNING id, name, email, candidate_id, candidate_name, reporting_manager_id, reporting_manager_name, ward, assigned_booth;
    `, [volId, name, phone, candidateId, candidateName, managerId, managerName, ward, booth, email]);
    console.log('2. Volunteer updated:', q2.rows[0]);

    // 3. Update scoped_team_members
    await pool.query(`
      DELETE FROM scoped_team_members WHERE email = $1 AND role = 'volunteer';
    `, [email]);

    const q3ins = await pool.query(`
      INSERT INTO scoped_team_members (
        id, member_id, candidate_id, candidate_name, reporting_manager_id, reporting_manager_name,
        name, email, phone, role, designation, scope_level, ward, assigned_scope,
        assigned_wards, assigned_booths, assigned_booth, assigned_booth_id, status, is_active, is_deleted,
        created_at, updated_at
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11, $12, $13, $14,
        $15::jsonb, $16::jsonb, $17, $17, $18, true, false,
        CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
      RETURNING id, name, email, candidate_id, reporting_manager_id, reporting_manager_name, ward, status, is_deleted;
    `, [
      `tm-${Date.now()}`, volId, candidateId, candidateName, managerId, managerName,
      name, email, phone, 'volunteer', 'Field Volunteer', 'Ward', ward, `${ward} • ${booth}`,
      JSON.stringify([ward]), JSON.stringify([booth]), booth, 'Active'
    ]);
    console.log('3. Scoped team member configured:', q3ins.rows[0]);

    // 4. Update or Insert Scoped Task
    const q4 = await pool.query(`
      INSERT INTO scoped_tasks (
        id, candidate_id, manager_id, manager_name, manager_designation,
        title, description, assigned_to, assigned_role, operational_scope,
        priority, status, progress_pct, total_doors, completed_doors,
        target_booths, due_date, instructions
      )
      VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11, $12, $13, $14, $15,
        $16::jsonb, $17, $18
      )
      ON CONFLICT (id) DO UPDATE SET
        assigned_to = EXCLUDED.assigned_to,
        status = EXCLUDED.status,
        manager_id = EXCLUDED.manager_id,
        manager_name = EXCLUDED.manager_name,
        candidate_id = EXCLUDED.candidate_id,
        updated_at = CURRENT_TIMESTAMP
      RETURNING id, title, assigned_to, manager_name, status;
    `, [
      'tsk-azzu-ward12',
      candidateId,
      managerId,
      managerName,
      'Campaign Manager',
      'Door-to-Door Voter Contact & Slip Verification (Ward 12)',
      'Conduct direct voter slip distribution and identify undecided households across Booth #105 in Dashashwamedh Ward.',
      name,
      'Field Volunteer',
      `${ward} • ${booth}`,
      'High',
      'In Progress',
      45,
      150,
      68,
      JSON.stringify([booth]),
      new Date(Date.now() + 4 * 86400000),
      'Prioritize senior citizen voter verification and distribute campaign vision leaflets.'
    ]);
    console.log('4. Scoped task created/updated:', q4.rows[0]);

    console.log('✅ ALL DATABASE RELATIONSHIPS SUCCESSFULLY CONFIGURED!');
  } catch (err) {
    console.error('Error during execution:', err);
  } finally {
    await pool.end();
  }
}

fix();
