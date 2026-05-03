const express = require('express');
const { pool } = require('../db');

const router = express.Router();

/**
 * GET /wallets/:wallet_id
 * Returns the current state of a particular wallet.
 */
router.get('/:wallet_id', async (req, res) => {
  const { wallet_id } = req.params;

  const { rows } = await pool.query(
    'SELECT stock_name AS name, quantity FROM wallet_stocks WHERE wallet_id = $1 ORDER BY stock_name',
    [wallet_id]
  );

  res.json({ id: wallet_id, stocks: rows });
});

/**
 * GET /wallets/:wallet_id/stocks/:stock_name
 * Returns a single number — the quantity of the specified stock in the wallet.
 */
router.get('/:wallet_id/stocks/:stock_name', async (req, res) => {
  const { wallet_id, stock_name } = req.params;

  const { rows } = await pool.query(
    'SELECT quantity FROM wallet_stocks WHERE wallet_id = $1 AND stock_name = $2',
    [wallet_id, stock_name]
  );

  const quantity = rows.length > 0 ? rows[0].quantity : 0;
  res.json(quantity);
});

/**
 * POST /wallets/:wallet_id/stocks/:stock_name
 * Simulates buying or selling a single stock.
 *
 * Uses pessimistic row-level locking (SELECT ... FOR UPDATE)
 * to prevent double-spending and race conditions.
 */
router.post('/:wallet_id/stocks/:stock_name', async (req, res) => {
  const { wallet_id, stock_name } = req.params;
  const { type } = req.body;

  if (!type || (type !== 'buy' && type !== 'sell')) {
    return res.status(400).json({ error: 'Body must contain "type" field with value "buy" or "sell".' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Lock the bank stock row — prevents concurrent modifications
    const bankResult = await client.query(
      'SELECT quantity FROM bank_stocks WHERE stock_name = $1 FOR UPDATE',
      [stock_name]
    );

    // If stock doesn't exist in the system, return 404
    if (bankResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: `Stock "${stock_name}" not found.` });
    }

    const bankQuantity = bankResult.rows[0].quantity;

    if (type === 'buy') {
      // Check if bank has stock available
      if (bankQuantity < 1) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `Stock "${stock_name}" is not available in the bank.` });
      }

      // Decrement bank stock
      await client.query(
        'UPDATE bank_stocks SET quantity = quantity - 1 WHERE stock_name = $1',
        [stock_name]
      );

      // Add stock to wallet (create wallet entry if it doesn't exist)
      await client.query(
        `INSERT INTO wallet_stocks (wallet_id, stock_name, quantity)
         VALUES ($1, $2, 1)
         ON CONFLICT (wallet_id, stock_name) DO UPDATE SET quantity = wallet_stocks.quantity + 1`,
        [wallet_id, stock_name]
      );
    } else {
      // type === 'sell'
      // Lock the wallet stock row
      const walletResult = await client.query(
        'SELECT quantity FROM wallet_stocks WHERE wallet_id = $1 AND stock_name = $2 FOR UPDATE',
        [wallet_id, stock_name]
      );

      // Check if wallet has the stock
      if (walletResult.rows.length === 0 || walletResult.rows[0].quantity < 1) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `Wallet "${wallet_id}" does not have stock "${stock_name}".` });
      }

      const walletQuantity = walletResult.rows[0].quantity;

      if (walletQuantity === 1) {
        // Remove the row entirely to keep the table clean
        await client.query(
          'DELETE FROM wallet_stocks WHERE wallet_id = $1 AND stock_name = $2',
          [wallet_id, stock_name]
        );
      } else {
        // Decrement wallet stock
        await client.query(
          'UPDATE wallet_stocks SET quantity = quantity - 1 WHERE wallet_id = $1 AND stock_name = $2',
          [wallet_id, stock_name]
        );
      }

      // Increment bank stock
      await client.query(
        'UPDATE bank_stocks SET quantity = quantity + 1 WHERE stock_name = $1',
        [stock_name]
      );
    }

    // Log the successful operation
    await client.query(
      'INSERT INTO audit_log (type, wallet_id, stock_name) VALUES ($1, $2, $3)',
      [type, wallet_id, stock_name]
    );

    await client.query('COMMIT');
    res.status(200).json({ success: true });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

module.exports = router;
