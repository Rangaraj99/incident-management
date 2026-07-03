const express = require('express');
const { createIncidentsController } = require('../controllers/incidents.controller');
const { asyncHandler } = require('../middleware/asyncHandler');
const { requireAdmin } = require('../middleware/auth');

function createIncidentsRouter(service, writeLimiter) {
  const router = express.Router();
  const controller = createIncidentsController(service);

  router.post('/', writeLimiter, controller.create);
  router.get('/', controller.list);
  router.get('/:id', controller.getOne);
  router.patch('/:id/status', writeLimiter, controller.updateStatus);
  router.get('/:id/status-history', controller.getStatusHistory);
  router.patch('/:id/severity', writeLimiter, requireAdmin, controller.updateSeverity);
  router.post('/:id/ai-insights', writeLimiter, asyncHandler(controller.getAiInsights));

  return router;
}

module.exports = { createIncidentsRouter };
