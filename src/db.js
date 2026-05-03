const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'stockmarket',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle database client', err);
});

/**
 * Wait for the database to become available.
 * Retries every `intervalMs` for up to `maxRetries` attempts.
 */
async function waitForDb(maxRetries = 30, intervalMs = 1000) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const client = await pool.connect();
      client.release();
      console.log('Database connection established.');
      return;
    } catch (err) {
      console.log(`Waiting for database... attempt ${attempt}/${maxRetries}`);
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }
  throw new Error('Could not connect to database after maximum retries');
}

module.exports = { pool, waitForDb };
