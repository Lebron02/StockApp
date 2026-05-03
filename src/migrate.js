const fs = require('fs');
const path = require('path');
const { pool, waitForDb } = require('./db');

/**
 * Run database migrations using a PostgreSQL advisory lock
 * to prevent concurrent migration runs from multiple replicas.
 */
async function runMigrations() {
  await waitForDb();

  const client = await pool.connect();
  try {
    // Acquire an advisory lock so only one replica runs migrations
    const MIGRATION_LOCK_ID = 1;
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_ID]);
    console.log('Acquired migration lock.');

    // Create migrations tracking table
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id        SERIAL PRIMARY KEY,
        filename  TEXT   NOT NULL UNIQUE,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Read migration files
    const migrationsDir = path.join(__dirname, '..', 'migrations');
    const files = fs.readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      // Check if already applied
      const { rows } = await client.query(
        'SELECT id FROM migrations WHERE filename = $1',
        [file]
      );

      if (rows.length > 0) {
        console.log(`Migration ${file} already applied, skipping.`);
        continue;
      }

      // Apply migration
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await client.query(sql);

      // Record migration
      await client.query(
        'INSERT INTO migrations (filename) VALUES ($1)',
        [file]
      );
      console.log(`Migration ${file} applied successfully.`);
    }

    // Release advisory lock
    await client.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_ID]);
    console.log('Released migration lock.');
  } catch (err) {
    console.error('Migration failed:', err);
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { runMigrations };
