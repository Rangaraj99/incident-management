// Cross-platform launcher for E2E runs (Playwright's webServer spawns this
// via the OS shell, so we can't rely on `VAR=value node server.js` syntax
// working on Windows).
process.env.DB_PATH = process.env.DB_PATH || './data/e2e-test.db';
require('../server');
