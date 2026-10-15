const { Pool } = require("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function createTables() {
  const teamTable = `
    CREATE TABLE IF NOT EXISTS cms_about_team (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      role VARCHAR(255) NOT NULL,
      photo_url TEXT,
      short_description TEXT,
      long_description TEXT,
      display_order INTEGER DEFAULT 0,
      status VARCHAR(50) DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  const specialistsTable = `
    CREATE TABLE IF NOT EXISTS cms_about_specialists (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      role VARCHAR(255) NOT NULL,
      photo_url TEXT,
      description TEXT,
      display_order INTEGER DEFAULT 0,
      status VARCHAR(50) DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  try {
    await pool.query(teamTable);
    console.log("cms_about_team created.");
    await pool.query(specialistsTable);
    console.log("cms_about_specialists created.");
  } catch (e) {
    console.error("Migration error:", e);
  } finally {
    await pool.end();
  }
}

createTables();
