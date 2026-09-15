import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const candidatesData = [
  {
    candidate_name: 'Arvind Pratap Singh',
    party_name: 'Indian National Congress',
    party_abbr: 'INC',
    election_type: 'Vidhan Sabha',
    election_year: 2027,
    state_name: 'Uttar Pradesh',
    district_name: 'Lucknow',
    pc_name: 'Lucknow',
    ac_name: 'Lucknow Central',
    nomination_number: 'NOM-UP-2027-0001',
    symbol_allocated: 'Hand',
    lifecycle_stage: 'NOMINATION_FILED'
  },
  {
    candidate_name: 'Meera Shukla',
    party_name: 'Bharatiya Janata Party',
    party_abbr: 'BJP',
    election_type: 'Vidhan Sabha',
    election_year: 2027,
    state_name: 'Uttar Pradesh',
    district_name: 'Kanpur Nagar',
    pc_name: 'Kanpur Nagar',
    ac_name: 'Govind Nagar',
    nomination_number: 'NOM-UP-2027-0002',
    symbol_allocated: 'Lotus',
    lifecycle_stage: 'NOMINATION_FILED'
  },
  {
    candidate_name: 'Vivek Anand',
    party_name: 'Samajwadi Party',
    party_abbr: 'SP',
    election_type: 'Vidhan Sabha',
    election_year: 2027,
    state_name: 'Uttar Pradesh',
    district_name: 'Prayagraj',
    pc_name: 'Prayagraj',
    ac_name: 'Allahabad North',
    nomination_number: 'NOM-UP-2027-0003',
    symbol_allocated: 'Bicycle',
    lifecycle_stage: 'NOMINATION_FILED'
  },
  {
    candidate_name: 'Sunita Verma',
    party_name: 'Bahujan Samaj Party',
    party_abbr: 'BSP',
    election_type: 'Vidhan Sabha',
    election_year: 2027,
    state_name: 'Uttar Pradesh',
    district_name: 'Varanasi',
    pc_name: 'Varanasi',
    ac_name: 'Varanasi Cantt.',
    nomination_number: 'NOM-UP-2027-0004',
    symbol_allocated: 'Elephant',
    lifecycle_stage: 'NOMINATION_FILED'
  },
  {
    candidate_name: 'Rahul Dev Chauhan',
    party_name: 'Aam Aadmi Party',
    party_abbr: 'AAP',
    election_type: 'Vidhan Sabha',
    election_year: 2027,
    state_name: 'Uttar Pradesh',
    district_name: 'Gorakhpur',
    pc_name: 'Gorakhpur',
    ac_name: 'Gorakhpur Urban',
    nomination_number: 'NOM-UP-2027-0005',
    symbol_allocated: 'Broom',
    lifecycle_stage: 'NOMINATION_FILED'
  },
  {
    candidate_name: 'Pooja Tiwari',
    party_name: 'Independent',
    party_abbr: 'IND',
    election_type: 'Vidhan Sabha',
    election_year: 2027,
    state_name: 'Uttar Pradesh',
    district_name: 'Varanasi',
    pc_name: 'Varanasi',
    ac_name: 'Varanasi North',
    nomination_number: 'NOM-UP-2027-0006',
    symbol_allocated: 'Kite',
    lifecycle_stage: 'NOMINATION_FILED'
  },
  {
    candidate_name: 'Dharmendra Yadav',
    party_name: 'Samajwadi Party',
    party_abbr: 'SP',
    election_type: 'Vidhan Sabha',
    election_year: 2027,
    state_name: 'Uttar Pradesh',
    district_name: 'Etawah',
    pc_name: 'Mainpuri',
    ac_name: 'Jaswantnagar',
    nomination_number: 'NOM-UP-2027-0007',
    symbol_allocated: 'Bicycle',
    lifecycle_stage: 'CONTESTING_CANDIDATE'
  },
  {
    candidate_name: 'Alok Kumar Mishra',
    party_name: 'Bharatiya Janata Party',
    party_abbr: 'BJP',
    election_type: 'Vidhan Sabha',
    election_year: 2027,
    state_name: 'Uttar Pradesh',
    district_name: 'Lucknow',
    pc_name: 'Lucknow',
    ac_name: 'Lucknow East',
    nomination_number: 'NOM-UP-2027-0008',
    symbol_allocated: 'Lotus',
    lifecycle_stage: 'CONTESTING_CANDIDATE'
  },
  {
    candidate_name: 'Nisha Bano',
    party_name: 'Indian National Congress',
    party_abbr: 'INC',
    election_type: 'Vidhan Sabha',
    election_year: 2027,
    state_name: 'Uttar Pradesh',
    district_name: 'Varanasi',
    pc_name: 'Varanasi',
    ac_name: 'Varanasi South',
    nomination_number: 'NOM-UP-2027-0009',
    symbol_allocated: 'Hand',
    lifecycle_stage: 'CONTESTING_CANDIDATE'
  },
  {
    candidate_name: 'Satish Chandra Gautam',
    party_name: 'Bahujan Samaj Party',
    party_abbr: 'BSP',
    election_type: 'Vidhan Sabha',
    election_year: 2027,
    state_name: 'Uttar Pradesh',
    district_name: 'Aligarh',
    pc_name: 'Aligarh',
    ac_name: 'Aligarh City',
    nomination_number: 'NOM-UP-2027-0010',
    symbol_allocated: 'Elephant',
    lifecycle_stage: 'CONTESTING_CANDIDATE'
  }
];

// Generate candidates 11 to 100
const partyRoster = [
  { name: 'Bharatiya Janata Party', abbr: 'BJP', symbol: 'Lotus', isInd: false },
  { name: 'Indian National Congress', abbr: 'INC', symbol: 'Hand', isInd: false },
  { name: 'Samajwadi Party', abbr: 'SP', symbol: 'Bicycle', isInd: false },
  { name: 'Bahujan Samaj Party', abbr: 'BSP', symbol: 'Elephant', isInd: false },
  { name: 'Aam Aadmi Party', abbr: 'AAP', symbol: 'Broom', isInd: false },
  { name: 'Communist Party of India (Marxist)', abbr: 'CPI(M)', symbol: 'Hammer, Sickle and Star', isInd: false },
  { name: 'Independent', abbr: 'IND', symbol: 'Torch', isInd: true },
  { name: 'Independent', abbr: 'IND', symbol: 'Kite', isInd: true },
  { name: 'Independent', abbr: 'IND', symbol: 'Sewing Machine', isInd: true },
  { name: 'Rashtriya Lok Dal', abbr: 'RLD', symbol: 'Hand Pump', isInd: false }
];

const regions = [
  { district: 'Lucknow', pc: 'Lucknow', ac: 'Lucknow Central' },
  { district: 'Lucknow', pc: 'Lucknow', ac: 'Lucknow West' },
  { district: 'Varanasi', pc: 'Varanasi', ac: 'Rohaniya' },
  { district: 'Varanasi', pc: 'Varanasi', ac: 'Varanasi North' },
  { district: 'Varanasi', pc: 'Varanasi', ac: 'Varanasi South' },
  { district: 'Varanasi', pc: 'Varanasi', ac: 'Varanasi Cantt.' },
  { district: 'Varanasi', pc: 'Varanasi', ac: 'Sevapuri' },
  { district: 'Prayagraj', pc: 'Prayagraj', ac: 'Prayagraj Central' },
  { district: 'Prayagraj', pc: 'Prayagraj', ac: 'Prayagraj Rural' },
  { district: 'Gorakhpur', pc: 'Gorakhpur', ac: 'Gorakhpur Rural' },
  { district: 'Kanpur Nagar', pc: 'Kanpur Nagar', ac: 'Kanpur Nagar Central' },
  { district: 'Ayodhya', pc: 'Ayodhya', ac: 'Ayodhya Central' },
  { district: 'Jhansi', pc: 'Jhansi', ac: 'Jhansi Central' },
  { district: 'Bareilly', pc: 'Bareilly', ac: 'Bareilly Central' },
  { district: 'Aligarh', pc: 'Aligarh', ac: 'Aligarh Central' },
  { district: 'Meerut', pc: 'Meerut', ac: 'Meerut Cantt' },
  { district: 'Agra', pc: 'Agra', ac: 'Agra Rural' },
  { district: 'Moradabad', pc: 'Moradabad', ac: 'Moradabad Rural' },
  { district: 'Jaunpur', pc: 'Jaunpur', ac: 'Jaunpur' },
  { district: 'Azamgarh', pc: 'Azamgarh', ac: 'Azamgarh Central' },
  { district: 'Sitapur', pc: 'Sitapur', ac: 'Sitapur Rural' },
  { district: 'Barabanki', pc: 'Barabanki', ac: 'Barabanki Central' },
  { district: 'Basti', pc: 'Basti', ac: 'Basti Central' },
  { district: 'Mirzapur', pc: 'Mirzapur', ac: 'Mirzapur Central' },
  { district: 'Ghaziabad', pc: 'Ghaziabad', ac: 'Ghaziabad Central' }
];

const firstNames = [
  'Amit', 'Deepak', 'Sanjay', 'Vandana', 'Rakesh', 'Neeraj', 'Manish', 'Suman', 'Vikram', 'Pankaj',
  'Anil', 'Archana', 'Gaurav', 'Vinay', 'Pradeep', 'Sadhana', 'Abhishek', 'Shashi', 'Santosh', 'Preeti',
  'Shailendra', 'Anurag', 'Ramesh', 'Sudhir', 'Ashok', 'Sarita', 'Kamlesh', 'Harish', 'Nirmala', 'Devendra',
  'Mahesh', 'Kusum', 'Brijesh', 'Poonam', 'Shyam', 'Radha', 'Rajan', 'Geeta', 'Satyendra', 'Manju',
  'Akhilesh', 'Mamta', 'Suresh', 'Urmila', 'Mukesh', 'Pushpa', 'Dinesh', 'Kiran', 'Narendra', 'Rekha',
  'Yogesh', 'Renu', 'Subhash', 'Shanti', 'Praveen', 'Anita', 'Sunil', 'Meena', 'Ajay', 'Shobha',
  'Bhupendra', 'Indu', 'Jitendra', 'Lalita', 'Hemant', 'Sudha', 'Rajendra', 'Tara', 'Manoj', 'Maya',
  'Mohan', 'Sushma', 'Gopal', 'Usha', 'Jagdish', 'Madhu', 'Sohan', 'Seema', 'Chandra', 'Baby',
  'Lalit', 'Chhaya', 'Govind', 'Gita', 'Harishankar', 'Pinki', 'Ramakant', 'Rani', 'Kripashankar', 'Karthik'
];

const lastNames = [
  'Pandey', 'Yadav', 'Singh', 'Gupta', 'Shukla', 'Chaurasia', 'Maurya', 'Dubey', 'Patel', 'Srivastava',
  'Tripathi', 'Chauhan', 'Kushwaha', 'Verma', 'Gautam', 'Nishad', 'Rajput', 'Joshi', 'Tiwari', 'Rao',
  'Kanojia', 'Dwivedi', 'Paswan', 'Mishra', 'Pal', 'Agrawal', 'Upadhyay', 'Saxena', 'Rawat', 'Bind'
];

const stages = ['NOMINATION_FILED', 'NOMINATION_SCRUTINIZED', 'SCRUTINY_APPROVED', 'SYMBOL_ALLOCATED', 'CONTESTING_CANDIDATE', 'ACTIVE_CAMPAIGN'];

for (let i = 11; i <= 100; i++) {
  const fName = firstNames[(i - 11) % firstNames.length];
  const lName = lastNames[(i * 7) % lastNames.length];
  const candName = i === 100 ? 'Karthik Rao' : `${fName} ${lName}`;
  const party = i === 100 
    ? { name: 'Communist Party of India (Marxist)', abbr: 'CPI(M)', symbol: 'Hammer, Sickle and Star', isInd: false }
    : partyRoster[(i - 1) % partyRoster.length];
  const reg = i === 100
    ? { district: 'Jaunpur', pc: 'Jaunpur', ac: 'Jaunpur' }
    : regions[(i - 1) % regions.length];
  const pad = String(i).padStart(4, '0');
  const stage = stages[(i * 3) % stages.length];

  candidatesData.push({
    candidate_name: candName,
    party_name: party.name,
    party_abbr: party.abbr,
    election_type: 'Vidhan Sabha',
    election_year: 2027,
    state_name: 'Uttar Pradesh',
    district_name: reg.district,
    pc_name: reg.pc,
    ac_name: reg.ac,
    nomination_number: `NOM-UP-2027-${pad}`,
    symbol_allocated: party.symbol,
    lifecycle_stage: stage
  });
}

async function ingestAll() {
  console.log(`Preparing to ingest ${candidatesData.length} candidate nominations into Neon PostgreSQL...`);

  // 1. Fetch reference caches
  const states = (await pool.query('SELECT id, name FROM electoral_states')).rows;
  const pcs = (await pool.query('SELECT id, name FROM electoral_pcs')).rows;
  const acs = (await pool.query('SELECT id, name, ac_code FROM electoral_acs')).rows;
  const parties = (await pool.query('SELECT id, name, abbr FROM political_parties')).rows;

  console.log(`Loaded cache: ${states.length} states, ${pcs.length} PCs, ${acs.length} ACs, ${parties.length} parties.`);

  let inserted = 0;
  let updated = 0;

  for (const c of candidatesData) {
    try {
      // Resolve state_id
      let stateId = 1;
      const matchedState = states.find(s => s.name?.toLowerCase() === c.state_name?.toLowerCase());
      if (matchedState) stateId = matchedState.id;

      // Resolve pc_id (nullable)
      let pcId = null;
      if (c.pc_name) {
        const matchedPc = pcs.find(p => p.name?.toLowerCase() === c.pc_name?.toLowerCase() || p.name?.toLowerCase().includes(c.pc_name?.toLowerCase()));
        if (matchedPc) pcId = matchedPc.id;
      }

      // Resolve ac_id (nullable)
      let acId = null;
      if (c.ac_name) {
        const matchedAc = acs.find(a => a.name?.toLowerCase() === c.ac_name?.toLowerCase() || a.name?.toLowerCase().includes(c.ac_name?.toLowerCase()));
        if (matchedAc) acId = matchedAc.id;
      }

      // Resolve party_id (nullable)
      let partyId = null;
      if (c.party_abbr || c.party_name) {
        const matchedParty = parties.find(p => 
          (c.party_abbr && p.abbr?.toLowerCase() === c.party_abbr?.toLowerCase()) ||
          (c.party_name && p.name?.toLowerCase() === c.party_name?.toLowerCase()) ||
          (c.party_name && p.name?.toLowerCase().includes(c.party_name?.toLowerCase()))
        );
        if (matchedParty) partyId = matchedParty.id;
      }

      const isInd = Boolean(c.party_abbr === 'IND' || c.party_name?.toLowerCase().includes('independent'));
      const scrutinyStatus = 'Accepted';
      const resultOutcome = 'Under Contest';

      // Check if already exists by nomination_number
      const existRes = await pool.query('SELECT id FROM candidate_nominations WHERE nomination_number = $1', [c.nomination_number]);

      if (existRes.rows.length > 0) {
        await pool.query(`
          UPDATE candidate_nominations SET
            candidate_name = $1,
            party_id = $2,
            party_name = $3,
            party_abbr = $4,
            is_independent = $5,
            election_type = $6,
            election_year = $7,
            state_id = $8,
            pc_id = $9,
            ac_id = $10,
            symbol_allocated = $11,
            lifecycle_stage = $12,
            scrutiny_status = $13,
            result_outcome = $14,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = $15
        `, [
          c.candidate_name, partyId, c.party_name, c.party_abbr, isInd,
          c.election_type, c.election_year, stateId, pcId, acId,
          c.symbol_allocated, c.lifecycle_stage, scrutinyStatus, resultOutcome,
          existRes.rows[0].id
        ]);
        updated++;
      } else {
        await pool.query(`
          INSERT INTO candidate_nominations (
            candidate_name, party_id, party_name, party_abbr, is_independent, election_type, election_year,
            state_id, pc_id, ac_id, nomination_number, nomination_filing_date,
            symbol_allocated, lifecycle_stage, scrutiny_status, result_outcome, created_at, updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_DATE, $12, $13, $14, $15, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `, [
          c.candidate_name, partyId, c.party_name, c.party_abbr, isInd,
          c.election_type, c.election_year, stateId, pcId, acId,
          c.nomination_number, c.symbol_allocated, c.lifecycle_stage, scrutinyStatus, resultOutcome
        ]);
        inserted++;
      }
    } catch (err) {
      console.error(`Error processing nomination ${c.nomination_number}:`, err.message);
    }
  }

  console.log(`Ingestion finished: ${inserted} inserted, ${updated} updated.`);

  const finalCount = await pool.query('SELECT COUNT(*) FROM candidate_nominations');
  console.log(`Current Total Rows in candidate_nominations: ${finalCount.rows[0].count}`);

  // Create an import_batch entry so the audit trail is complete
  try {
    const batchNumber = `BATCH-NOM-2027-${Date.now().toString().slice(-4)}`;
    await pool.query(`
      INSERT INTO import_batches (
        batch_number, data_type, entity, table_name, file_name, total_records, valid_records, invalid_records, status,
        reconciliation_summary, transaction_id, created_at, completed_at
      ) VALUES (
        $1, 'CANDIDATES', 'nominations', 'candidate_nominations', '100_Candidate_Nominations_Lifecycle.csv',
        $2, $3, 0, 'COMMITTED',
        $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      ) ON CONFLICT (batch_number) DO NOTHING;
    `, [
      batchNumber,
      candidatesData.length,
      inserted + updated,
      JSON.stringify({ entity: 'Candidate Nominations & Lifecycle', totalRows: candidatesData.length, committedAt: new Date().toISOString() }),
      `TX-PG-${Date.now().toString().slice(-6)}`
    ]);
    console.log(`Created import_batch record ${batchNumber}`);
  } catch (ibErr) {
    console.warn('Batch record warning:', ibErr.message);
  }
}

ingestAll().then(() => {
  pool.end();
  process.exit(0);
}).catch(err => {
  console.error('Fatal ingestion error:', err);
  pool.end();
  process.exit(1);
});
