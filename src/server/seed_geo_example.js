import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/campaign_os'
});

async function main() {
  try {
    // 1. Update AC 101 to Lucknow
    await pool.query(`
      UPDATE electoral_acs 
      SET district_id = 2, pc_id = 2, name = 'Lucknow Central (AC-101)', category = 'GEN'
      WHERE id = 641 OR ac_number = 101;
    `);
    console.log('Updated AC 101');

    // Also update ACs 170-175 to Lucknow
    await pool.query(`
      UPDATE electoral_acs SET district_id = 2, pc_id = 2, name = 'Lucknow Cantt (AC-175)' WHERE ac_number = 175;
      UPDATE electoral_acs SET district_id = 2, pc_id = 2, name = 'Lucknow West (AC-171)' WHERE ac_number = 171;
      UPDATE electoral_acs SET district_id = 2, pc_id = 2, name = 'Lucknow North (AC-172)' WHERE ac_number = 172;
      UPDATE electoral_acs SET district_id = 2, pc_id = 2, name = 'Lucknow East (AC-173)' WHERE ac_number = 173;
      UPDATE electoral_acs SET district_id = 2, pc_id = 2, name = 'Sarojini Nagar (AC-170)' WHERE ac_number = 170;
    `);
    console.log('Updated Lucknow ACs');

    // 2. Ensure Ward 1 exists for AC 101
    const wardCheck = await pool.query('SELECT id FROM electoral_wards WHERE ac_id = 641 AND ward_number = 1');
    let ward1Id;
    if (wardCheck.rows.length === 0) {
      const wRes = await pool.query(`
        INSERT INTO electoral_wards (ward_code, ward_number, name, ac_id, district_id, local_body_type, total_voters)
        VALUES ('WRD-LKO-01', 1, 'Ward 1 - Hazratganj', 641, 2, 'Municipal Corporation', 2450)
        RETURNING id;
      `);
      ward1Id = wRes.rows[0].id;
      console.log('Created Ward 1, id:', ward1Id);
    } else {
      ward1Id = wardCheck.rows[0].id;
      console.log('Ward 1 already exists, id:', ward1Id);
    }

    // 3. Ensure Booth #44 exists for AC 101 & Ward 1
    const boothCheck = await pool.query('SELECT id FROM electoral_booths WHERE ac_id = 641 AND booth_number = 44');
    let booth44Id;
    if (boothCheck.rows.length === 0) {
      const bRes = await pool.query(`
        INSERT INTO electoral_booths (
          booth_code, booth_number, name, building_name, ac_id, ward_id, district_id,
          latitude, longitude, total_voters, male_voters, female_voters, third_gender_voters,
          is_sensitive, is_model_booth, blo_name, blo_phone
        ) VALUES (
          'BTH-101-44', 44, 'Booth #44 - Hazratganj Municipal Inter College Room 1',
          'Hazratganj Municipal Inter College', 641, $1, 2,
          26.8467, 80.9462, 1045, 540, 505, 0,
          false, true, 'Anil Kumar Srivastava', '+91 94150 11223'
        ) RETURNING id;
      `, [ward1Id]);
      booth44Id = bRes.rows[0].id;
      console.log('Created Booth #44, id:', booth44Id);
    } else {
      booth44Id = boothCheck.rows[0].id;
      console.log('Booth #44 exists, id:', booth44Id);
    }

    // 4. Ensure Voters exist for Booth #44
    const vCheck = await pool.query("SELECT COUNT(*) FROM voters WHERE assembly_name ILIKE '%AC-101%' AND booth_number = 44");
    if (parseInt(vCheck.rows[0].count, 10) === 0) {
      const voterRecords = [
        ['VTR-LKO-4401', 'Mohammad Tariq', 'UP/35/101/004401', 'Male', 42, '+91 98390 12345', 'Supporter', '14/B Hazratganj, Lucknow', 'Undecided'],
        ['VTR-LKO-4402', 'Sunita Saxena', 'UP/35/101/004402', 'Female', 38, '+91 98390 23456', 'Supporter', '18/C Civil Lines, Lucknow', 'Supporter'],
        ['VTR-LKO-4403', 'Abhishek Awasthi', 'UP/35/101/004403', 'Male', 24, '+91 98390 34567', 'First-Time Voter', '22 Nawal Kishore Road, Lucknow', 'Undecided'],
        ['VTR-LKO-4404', 'Deepa Rastogi', 'UP/35/101/004404', 'Female', 51, '+91 98390 45678', 'Supporter', '31 Park Road, Lucknow', 'Supporter'],
        ['VTR-LKO-4405', 'Gurvinder Singh', 'UP/35/101/004405', 'Male', 47, '+91 98390 56789', 'Influencer', '8 MG Marg, Hazratganj, Lucknow', 'Supporter'],
        ['VTR-LKO-4406', 'Ritu Srivastava', 'UP/35/101/004406', 'Female', 29, '+91 98390 67890', 'Undecided', '45 Ashok Marg, Lucknow', 'Undecided'],
        ['VTR-LKO-4407', 'Manoj Kumar Gupta', 'UP/35/101/004407', 'Male', 62, '+91 98390 78901', 'Supporter', '12 Gokhale Marg, Lucknow', 'Supporter']
      ];

      for (const [code, name, epic, gender, age, phone, tag, addr, status] of voterRecords) {
        const email = `${code.toLowerCase()}@election.in`;
        await pool.query(`
          INSERT INTO voters (
            voter_code, name, epic_no, epic_card_no, age, gender, phone, email,
            state, constituency_name, parliamentary_constituency, assembly_name, ward,
            booth_id, booth_number, locality, pincode, status_tag, support_likelihood, support_status, voter_status, address
          ) VALUES (
            $1, $2, $3, $3, $4, $5, $6, $7,
            'Uttar Pradesh', 'Lucknow', 'Lucknow Lok Sabha (PC-35)', 'Lucknow Central (AC-101)', 'Ward 1 - Hazratganj',
            'Booth #44 - Hazratganj Municipal Inter College Room 1', 44, 'Hazratganj', '226001',
            $8, $9, $9, 'Active', $10
          ) ON CONFLICT (epic_no) DO NOTHING;
        `, [code, name, epic, age, gender, phone, email, tag, status, addr]);
      }
      console.log('Seeded voters for Booth #44 in Lucknow Central (AC-101)');
    } else {
      console.log('Voters already exist for Booth 44:', vCheck.rows[0].count);
    }
  } catch (err) {
    console.error('Seeding error:', err);
  } finally {
    await pool.end();
  }
}

main();
