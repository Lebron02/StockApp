const express = require('express');
const { pool } = require('../db');

const router = express.Router();

/**
 * GET /stocks
 * Returns current state of the bank.
 */
router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT stock_name AS name, quantity FROM bank_stocks ORDER BY stock_name'
  );
  res.json({ stocks: rows });
});

/**
 * POST /stocks
 * Sets the state of the bank. Overwrites all existing bank stocks.
 * This operation is NOT logged in the audit log.
 */
router.post('/', async (req, res) => {
  const { stocks } = req.body;

  if (!Array.isArray(stocks)) {
    return res.status(400).json({ error: 'Request body must contain a "stocks" array.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Clear all existing bank stocks
    await client.query('DELETE FROM bank_stocks');

    // Insert new stocks
    for (const stock of stocks) {
      await client.query(
        'INSERT INTO bank_stocks (stock_name, quantity) VALUES ($1, $2)',
        [stock.name, stock.quantity]
      );
    }

    await client.query('COMMIT');
    res.status(200).json({ stocks });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

module.exports = router;
