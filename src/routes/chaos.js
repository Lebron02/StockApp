const express = require('express');

const router = express.Router();

/**
 * POST /chaos
 * Simulates a hard crash by killing the Node.js process.
 * No HTTP response is returned — the connection drops immediately.
 */
router.post('/', (req, res) => {
  console.log('CHAOS: Killing process...');
  process.exit(1);
});

module.exports = router;
