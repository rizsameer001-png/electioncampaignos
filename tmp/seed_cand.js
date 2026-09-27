const { getPool } = require('./src/server/cadreDesignationMaster');
async function seed() {
  const pool = getPool();
  try {
    await pool.query(`
      INSERT INTO candidate_candidacies (
        candidate_id, candidate_email, candidate_name, election_type, title, state, district_name,
        pc_id, pc_name, ac_id, ac_name, municipal_body_id, municipal_body_name, ward_id, ward_name,
        block_name, gram_panchayat_name, panchayat_ward, party_name, is_primary, status
      ) VALUES 
      (
        'usr-cand-1787300039192', 'aftabsyyed007@gmail.com', 'Aftab Sayyed', 'assembly',
        'Okhla Assembly Election 2026', 'Delhi (NCT)', 'South East Delhi',
        'pc-dl-7', 'South Delhi Lok Sabha', 'ac-dl-54', 'Okhla Assembly Constituency',
        NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Aam Aadmi Party', true, 'active'
      ),
      (
        'usr-cand-1787300039192', 'aftabsyyed007@gmail.com', 'Aftab Sayyed', 'parliamentary',
        'South Delhi Parliamentary Campaign 2026', 'Delhi (NCT)', 'South Delhi',
        'pc-dl-7', 'South Delhi Lok Sabha Constituency', 'ac-dl-54', 'Okhla Assembly Segment',
        NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Aam Aadmi Party', false, 'active'
      ),
      (
        'usr-cand-1787300039192', 'aftabsyyed007@gmail.com', 'Aftab Sayyed', 'municipal',
        'MCD Ward 204 Municipal Campaign', 'Delhi (NCT)', 'South East Delhi',
        'pc-dl-7', 'South Delhi Lok Sabha', 'ac-dl-54', 'Okhla Assembly Constituency',
        'mcd-delhi', 'Municipal Corporation of Delhi (MCD)', 'ward-mcd-204', 'Ward 204 - Okhla Industrial Area',
        NULL, NULL, NULL, 'Aam Aadmi Party', false, 'active'
      )
      ON CONFLICT DO NOTHING;
    `);
    const count = await pool.query('SELECT COUNT(*)::int as count FROM candidate_candidacies;');
    console.log('Candidacies count after seed:', count.rows[0].count);
    const rows = await pool.query('SELECT * FROM candidate_candidacies;');
    console.log('Rows:', rows.rows);
  } catch (e) {
    console.error('Error seeding candidacies:', e);
  } finally {
    process.exit(0);
  }
}
seed();
