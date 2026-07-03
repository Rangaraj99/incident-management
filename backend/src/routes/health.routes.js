const express = require('express');

function createHealthRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    try {
      db.prepare('SELECT 1').get();
      res.json({ status: 'ok', db: 'connected' });
    } catch (err) {
      res.status(503).json({ status: 'error', db: 'disconnected', message: err.message });
    }
  });

  return router;
}

module.exports = { createHealthRouter };
