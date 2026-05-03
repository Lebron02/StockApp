const express = require('express');
const { pool } = require('../db');

const router = express.Router();

/**
 * GET /log
 * Returns the entire audit log in chronological order.
 * Only successful buy/sell operations are logged.
 */
router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT type, wallet_id, stock_name FROM audit_log ORDER BY id ASC'
  );
  res.json({ log: rows });
});

module.exports = router;
