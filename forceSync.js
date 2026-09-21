import { Pool } from 'pg';
import dotenv from 'dotenv';
import { CANONICAL_MANUAL_SECTIONS } from './src/server/userManualRoutes.js';

dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function sync() {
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
        'system_reset', 'system_reset'
      ) ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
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
  }
  console.log('Synced ' + CANONICAL_MANUAL_SECTIONS.length + ' sections.');
  process.exit(0);
}
sync();
