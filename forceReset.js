import { safeQuery } from './src/server/db.js';

async function reset() {
  await safeQuery('DROP TABLE IF EXISTS user_manual_sections;');
  console.log('Table dropped, it will be recreated on server restart.');
  process.exit(0);
}
reset();
