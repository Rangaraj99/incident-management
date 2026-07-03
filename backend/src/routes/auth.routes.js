const express = require('express');
const { createAuthController } = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth');

function createAuthRouter(service, authLimiter) {
  const router = express.Router();
  const controller = createAuthController(service);

  router.post('/signup', authLimiter, controller.signup);
  router.post('/login', authLimiter, controller.login);
  router.post('/logout', controller.logout);
  router.get('/me', requireAuth, controller.me);

  return router;
}

module.exports = { createAuthRouter };
