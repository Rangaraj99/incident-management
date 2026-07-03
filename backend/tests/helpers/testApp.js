const fs = require('fs');
const os = require('os');
const path = require('path');
const { createConnection } = require('../../src/db/connection');
const { createApp } = require('../../src/app');

function buildTestApp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ims-test-'));
  const dbPath = path.join(dir, 'test.db');
  const db = createConnection(dbPath);
  const app = createApp(db);

  function cleanup() {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }

  return { app, db, cleanup };
}

module.exports = { buildTestApp };
