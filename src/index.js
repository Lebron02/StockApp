const express = require('express');
const { runMigrations } = require('./migrate');

const stocksRouter = require('./routes/stocks');
const walletsRouter = require('./routes/wallets');
const logRouter = require('./routes/log');
const chaosRouter = require('./routes/chaos');

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3000;

// Middleware
app.use(express.json());

// Routes
app.use('/stocks', stocksRouter);
app.use('/wallets', walletsRouter);
app.use('/log', logRouter);
app.use('/chaos', chaosRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server after migrations
async function start() {
  try {
    await runMigrations();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Stock Market API running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
