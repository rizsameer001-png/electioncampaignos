// scripts/sync_user_manual_db.js
import dotenv from 'dotenv';
dotenv.config();
import pg from 'pg';
import { CANONICAL_MANUAL_SECTIONS } from '../src/server/userManualRoutes.js';

console.log('Synchronizing canonical manual sections with Neon PostgreSQL...');

async function syncDb() {
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    for (const item of CANONICAL_MANUAL_SECTIONS) {
      await pool.query(`
        INSERT INTO user_manual_sections (
          id, slug, category, title, short_description,
          roles, steps, tips, important_notes, warnings,
          image_url, related_modules, order_index, is_published,
          created_by, updated_by
        ) VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9, $10,
          $11, $12, $13, $14,
          'system_seed', 'system_seed'
        ) ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          slug = EXCLUDED.slug,
          category = EXCLUDED.category,
          short_description = EXCLUDED.short_description,
          roles = EXCLUDED.roles,
          steps = EXCLUDED.steps,
          tips = EXCLUDED.tips,
          important_notes = EXCLUDED.important_notes,
          warnings = EXCLUDED.warnings,
          image_url = EXCLUDED.image_url,
          related_modules = EXCLUDED.related_modules,
          order_index = EXCLUDED.order_index,
          is_published = EXCLUDED.is_published,
          updated_at = CURRENT_TIMESTAMP
      `, [
        item.id,
        item.slug,
        item.category,
        item.title,
        item.short_description,
        JSON.stringify(item.roles),
        JSON.stringify(item.steps),
        JSON.stringify(item.tips),
        JSON.stringify(item.important_notes),
        JSON.stringify(item.warnings),
        item.image_url,
        JSON.stringify(item.related_modules),
        item.order_index,
        item.is_published
      ]);
      console.log(`✓ Synced: [${item.id}] ${item.title}`);
    }

    const res = await pool.query('SELECT count(*) FROM user_manual_sections');
    console.log(`\n🎉 Total operational manual sections in PostgreSQL: ${res.rows[0].count}`);
  } catch (err) {
    console.error('Error syncing user manual to DB:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

syncDb();
