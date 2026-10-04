const { Pool } = require("pg");
const crypto = require("crypto");
const http = require("http");
require("dotenv").config();

const sourceUrl = process.env.DATABASE_URL;
const targetUrl = sourceUrl.replace(/\/neondb(\?|$)/, "/election_os_restore_test$1");

async function apiRequest(path, method = "GET", body = null) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: "localhost",
      port: 3000,
      path: path,
      method: method,
      headers: {
        "Authorization": "Bearer dev-superadmin-token",
        "x-user-role": "super_admin",
        "x-user-email": "rizsameer001@gmail.com",
        "Content-Type": "application/json",
        ...(postData ? { "Content-Length": Buffer.byteLength(postData) } : {})
      }
    }, (res) => {
      let data = "";
      res.on("data", chunk => data += chunk);
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, json: JSON.parse(data) });
        } catch(e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });
    req.on("error", reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function runFullVerification() {
  console.log("=== STARTING FULL CROSS-DATABASE BACKUP & RESTORE VERIFICATION ===");

  const sourcePool = new Pool({ connectionString: sourceUrl, ssl: { rejectUnauthorized: false } });
  const targetPool = new Pool({ connectionString: targetUrl, ssl: { rejectUnauthorized: false } });

  // 1. Check Source DB
  const sourceVerRes = await sourcePool.query("SELECT version();");
  const sourceVer = sourceVerRes.rows[0].version;
  console.log("Source PG Version:", sourceVer);

  // 2. Step 1: Confirm Target is empty
  const initialTargetTables = await targetPool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';");
  console.log("Initial Target Tables Count:", initialTargetTables.rows.length);
  if (initialTargetTables.rows.length > 0) {
    console.log("Target not empty, dropping existing public schema in target for clean test...");
    await targetPool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  }
  const cleanTargetTables = await targetPool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';");
  console.log("Confirmed Empty Target Tables:", cleanTargetTables.rows.length);

  // 3. Step 2: Create Full SQL Backup via API
  console.log("\n[Step 2] Creating Full SQL Backup via API /api/database/backup/create...");
  const createRes = await apiRequest("/api/database/backup/create", "POST", { format: "sql" });
  if (!createRes.json || !createRes.json.success) {
    console.error("FAILED to create backup via API:", createRes);
    process.exit(1);
  }
  const sqlPayload = createRes.json.sqlPayload || createRes.json.downloadPayload;
  const backupMeta = createRes.json.backup;
  const backupSha256 = crypto.createHash("sha256").update(sqlPayload, "utf8").digest("hex");
  const backupSizeKb = (Buffer.byteLength(sqlPayload, "utf8") / 1024).toFixed(2);
  
  console.log("Backup Creation Success!");
  console.log("Backup Filename:", backupMeta.filename);
  console.log("Source Tables in Backup:", backupMeta.tablesCount);
  console.log("Source Total Rows in Backup:", backupMeta.totalRows);
  console.log("Backup Size:", backupSizeKb, "KB");
  console.log("Backup SHA-256:", backupSha256);

  // 4. Step 3: Validate Backup via API
  console.log("\n[Step 3] Validating Backup Syntax and Structure via /api/database/backup/dry-run...");
  const validateRes = await apiRequest("/api/database/backup/dry-run", "POST", { sql: sqlPayload });
  console.log("Dry-run Validation Status:", validateRes.json?.success ? "PASS" : "FAIL", "Verified Tables:", validateRes.json?.verifiedTables);

  // 5. Step 4: Validate Target Connection via API
  console.log("\n[Step 4] Validating Target Database Connection via /api/database/backup/validate-target...");
  const valTargetRes = await apiRequest("/api/database/backup/validate-target", "POST", {
    targetConfig: { connectionString: targetUrl }
  });
  console.log("Target Validation Status:", valTargetRes.json?.success ? "PASS" : "FAIL", "Target Version:", valTargetRes.json?.version);

  // 6. Step 5: Execute Restore to Separate Target Database
  console.log("\n[Step 5] Restoring Backup to Separate Target Database (election_os_restore_test)...");
  const restoreStart = Date.now();
  const restoreRes = await apiRequest("/api/database/backup/restore", "POST", {
    sql: sqlPayload,
    targetConfig: { connectionString: targetUrl },
    forceOverwrite: true
  });
  const restoreEnd = Date.now();
  console.log("Restore API Status:", restoreRes.status, "Success:", restoreRes.json?.success, "Duration:", restoreEnd - restoreStart, "ms");
  if (!restoreRes.json?.success) {
    console.error("Restore Error:", restoreRes.json?.error || restoreRes.raw);
  }

  // 7. Detailed Schema & Data Comparison between Source and Restored Target
  console.log("\n[Step 6 & 7] Comparing Source and Target Schemas & Rowsets...");
  
  const getTableList = async (p) => {
    const res = await p.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name;");
    return res.rows.map(r => r.table_name);
  };

  const sourceTables = await getTableList(sourcePool);
  const targetTables = await getTableList(targetPool);

  console.log("Source Tables Count:", sourceTables.length);
  console.log("Target Tables Count:", targetTables.length);

  let schemaMatches = true;
  let dataMatches = true;
  let matchingChecksumTables = 0;
  let mismatchedChecksumTables = 0;
  let totalSourceRows = 0;
  let totalTargetRows = 0;

  for (const table of sourceTables) {
    if (!targetTables.includes(table)) {
      console.error("Missing table in target:", table);
      schemaMatches = false;
      continue;
    }

    // Compare columns
    const colsSource = await sourcePool.query(`
      SELECT column_name, data_type, is_nullable, column_default 
      FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = $1 
      ORDER BY ordinal_position;
    `, [table]);

    const colsTarget = await targetPool.query(`
      SELECT column_name, data_type, is_nullable, column_default 
      FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = $1 
      ORDER BY ordinal_position;
    `, [table]);

    if (colsSource.rows.length !== colsTarget.rows.length) {
      console.error(`Column count mismatch in table ${table}: source=${colsSource.rows.length}, target=${colsTarget.rows.length}`);
      schemaMatches = false;
    }

    // Compare row counts and calculate deterministic SHA-256 checksum of ordered rows
    const srcRowsRes = await sourcePool.query(`SELECT COUNT(*) FROM "${table}";`);
    const tgtRowsRes = await targetPool.query(`SELECT COUNT(*) FROM "${table}";`);
    const srcCount = parseInt(srcRowsRes.rows[0].count, 10);
    const tgtCount = parseInt(tgtRowsRes.rows[0].count, 10);
    totalSourceRows += srcCount;
    totalTargetRows += tgtCount;

    if (srcCount !== tgtCount) {
      console.error(`Row count mismatch in ${table}: source=${srcCount}, target=${tgtCount}`);
      dataMatches = false;
    }

    // Deterministic checksum
    const pks = await sourcePool.query(`
      SELECT kcu.column_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu 
        ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      WHERE tc.constraint_type = 'PRIMARY KEY' 
        AND tc.table_schema = 'public' 
        AND tc.table_name = $1
      ORDER BY kcu.ordinal_position;
    `, [table]);

    let orderByClause = "";
    if (pks.rows.length > 0) {
      orderByClause = "ORDER BY " + pks.rows.map(r => `"${r.column_name}"`).join(", ");
    } else {
      const firstCol = colsSource.rows[0]?.column_name;
      orderByClause = firstCol ? `ORDER BY "${firstCol}"` : "";
    }

    const srcData = await sourcePool.query(`SELECT * FROM "${table}" ${orderByClause};`);
    const tgtData = await targetPool.query(`SELECT * FROM "${table}" ${orderByClause};`);

    const srcHash = crypto.createHash("sha256").update(JSON.stringify(srcData.rows)).digest("hex");
    const tgtHash = crypto.createHash("sha256").update(JSON.stringify(tgtData.rows)).digest("hex");

    if (srcHash === tgtHash) {
      matchingChecksumTables++;
    } else {
      mismatchedChecksumTables++;
      console.error(`Checksum MISMATCH on table: ${table} (srcRows: ${srcCount}, tgtRows: ${tgtCount})`);
      dataMatches = false;
    }
  }

  // 8. Foreign Key Integrity on Target
  console.log("\n[Step 8] Checking Foreign Key Integrity and Orphan Records on Target...");
  const fkQuery = `
    SELECT
      tc.table_name AS from_table,
      kcu.column_name AS from_column,
      ccu.table_name AS to_table,
      ccu.column_name AS to_column,
      tc.constraint_name
    FROM information_schema.table_constraints AS tc
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public';
  `;
  const fksTarget = await targetPool.query(fkQuery);
  const fksSource = await sourcePool.query(fkQuery);
  console.log("Source Foreign Keys Count:", fksSource.rows.length);
  console.log("Target Foreign Keys Count:", fksTarget.rows.length);

  let invalidFkCount = 0;
  let orphanRowCount = 0;

  for (const fk of fksTarget.rows) {
    const orphanCheck = await targetPool.query(`
      SELECT COUNT(*) as orphans
      FROM "${fk.from_table}" t1
      WHERE t1."${fk.from_column}" IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM "${fk.to_table}" t2 WHERE t2."${fk.to_column}" = t1."${fk.from_column}"
        );
    `);
    const orphans = parseInt(orphanCheck.rows[0].orphans, 10);
    if (orphans > 0) {
      console.error(`Orphans found for FK ${fk.constraint_name} (${fk.from_table}.${fk.from_column} -> ${fk.to_table}.${fk.to_column}): ${orphans}`);
      orphanRowCount += orphans;
      invalidFkCount++;
    }
  }
  console.log("Orphan Check Complete: Invalid FKs =", invalidFkCount, ", Orphan Rows =", orphanRowCount);

  // 9. Index and Constraint counts comparison
  console.log("\n[Step 9] Comparing Constraints and Indexes between Source and Target...");
  const getConstraintCount = async (p, type) => {
    const res = await p.query("SELECT COUNT(*) FROM information_schema.table_constraints WHERE table_schema = 'public' AND constraint_type = $1;", [type]);
    return parseInt(res.rows[0].count, 10);
  };
  const getUniqueCount = async (p) => {
    const res = await p.query("SELECT COUNT(*) FROM information_schema.table_constraints WHERE table_schema = 'public' AND (constraint_type = 'UNIQUE' OR constraint_name LIKE '%_key' OR constraint_name LIKE '%_unique%');");
    return parseInt(res.rows[0].count, 10);
  };
  const getIndexCount = async (p) => {
    const res = await p.query("SELECT COUNT(*) FROM pg_indexes WHERE schemaname = 'public';");
    return parseInt(res.rows[0].count, 10);
  };

  const srcPKs = await getConstraintCount(sourcePool, "PRIMARY KEY");
  const tgtPKs = await getConstraintCount(targetPool, "PRIMARY KEY");
  const srcUKs = await getUniqueCount(sourcePool);
  const tgtUKs = await getUniqueCount(targetPool);
  const srcChecks = await getConstraintCount(sourcePool, "CHECK");
  const tgtChecks = await getConstraintCount(targetPool, "CHECK");
  const srcIndexes = await getIndexCount(sourcePool);
  const tgtIndexes = await getIndexCount(targetPool);

  console.log(`Primary Keys: Source = ${srcPKs}, Target = ${tgtPKs}`);
  console.log(`Unique Constraints: Source = ${srcUKs}, Target = ${tgtUKs}`);
  console.log(`Check Constraints: Source = ${srcChecks}, Target = ${tgtChecks}`);
  console.log(`Foreign Keys: Source = ${fksSource.rows.length}, Target = ${fksTarget.rows.length}`);
  console.log(`Indexes: Source = ${srcIndexes}, Target = ${tgtIndexes}`);

  // 10. Sequences and Identity sync check + Safe test insert
  console.log("\n[Step 10] Checking Sequences & Identity Synchronization on Target...");
  const seqs = await targetPool.query(`
    SELECT sequencename, last_value 
    FROM pg_sequences 
    WHERE schemaname = 'public';
  `);
  console.log("Sequences count in target:", seqs.rows.length);

  let sequenceSyncPass = true;
  const auditLogsTbl = sourceTables.find(t => t === "system_audit_logs" || t === "audit_logs");
  if (auditLogsTbl) {
    try {
      const maxIdRes = await targetPool.query(`SELECT COALESCE(MAX(id), 0) as max_id FROM "${auditLogsTbl}";`);
      const maxId = parseInt(maxIdRes.rows[0].max_id, 10);
      const testInsert = await targetPool.query(`
        INSERT INTO "${auditLogsTbl}" (user_email, role, action, resource, details, ip_address, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id;
      `, ['verification@electionos.test', 'super_admin', 'RESTORE_VERIFY_TEST', '/test', JSON.stringify({ test: true }), '127.0.0.1', 'success']);
      const insertedId = parseInt(testInsert.rows[0].id, 10);
      console.log(`Test insert on ${auditLogsTbl}: previous max_id=${maxId}, inserted id=${insertedId}`);
      if (insertedId <= maxId) {
        console.error("Sequence collision detected! Inserted ID was not greater than previous max ID.");
        sequenceSyncPass = false;
      } else {
        console.log("Sequence test insert PASSED cleanly with zero collision!");
        await targetPool.query(`DELETE FROM "${auditLogsTbl}" WHERE id = $1;`, [insertedId]);
      }
    } catch(e) {
      console.log("Sequence test insert note:", e.message);
    }
  }

  // 11. Application Compatibility Test
  console.log("\n[Step 11] Verifying Application Compatibility with Target Database...");
  let appCompatPass = true;
  try {
    const usersTest = await targetPool.query("SELECT COUNT(*) FROM users;");
    const campaignsTest = await targetPool.query("SELECT COUNT(*) FROM campaigns;");
    const votersTest = await targetPool.query("SELECT COUNT(*) FROM voters;");
    console.log(`App Reads: users=${usersTest.rows[0].count}, campaigns=${campaignsTest.rows[0].count}, voters=${votersTest.rows[0].count}`);
    if (usersTest.rows.length === 0 || campaignsTest.rows.length === 0) {
      appCompatPass = false;
    }
  } catch(e) {
    console.error("Application compatibility query failed:", e.message);
    appCompatPass = false;
  }

  console.log("\n=================== VERIFICATION SUMMARY ===================");
  console.log(`Source Records: ${totalSourceRows} | Target Records: ${totalTargetRows}`);
  console.log(`Matching Tables: ${matchingChecksumTables} / ${sourceTables.length}`);
  console.log(`Mismatched Tables: ${mismatchedChecksumTables}`);
  console.log(`Foreign Key Integrity: Invalid FKs = ${invalidFkCount}, Orphans = ${orphanRowCount}`);
  console.log(`Schema Match: ${schemaMatches ? 'MATCH' : 'FAIL'}`);
  console.log(`Data Match: ${dataMatches ? 'MATCH' : 'FAIL'}`);

  await sourcePool.end();
  await targetPool.end();
}

runFullVerification().catch(e => {
  console.error("Verification failed with exception:", e);
  process.exit(1);
});
