const { mkdtempSync, copyFileSync } = require('fs');
const { tmpdir } = require('os');
const path = require('path');
const { spawn } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const SOURCE_STORE = path.join(ROOT_DIR, 'data', 'store.json');

function createTempStore() {
  const dir = mkdtempSync(path.join(tmpdir(), 'envmanager-tests-'));
  const storeFile = path.join(dir, 'store.json');
  copyFileSync(SOURCE_STORE, storeFile);
  return { storeFile };
}

async function waitForHealth(port, basePath = '', timeoutMs = 10000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}${basePath}/api/health`);
      if (res.ok) {
        return;
      }
    } catch {
      // keep polling until server is ready
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Server did not become ready on port ${port}`);
}

async function startServer(options = {}) {
  const port = options.port || 8791;
  const basePath = options.basePath || '';
  const { storeFile } = createTempStore();

  const child = spawn('node', ['server.js'], {
    cwd: ROOT_DIR,
    env: {
      ...process.env,
      PORT: String(port),
      BASE_PATH: basePath,
      DATA_FILE: storeFile
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let logs = '';
  child.stdout.on('data', (buf) => {
    logs += buf.toString();
  });
  child.stderr.on('data', (buf) => {
    logs += buf.toString();
  });

  await waitForHealth(port, basePath);

  return {
    port,
    basePath,
    storeFile,
    logs: () => logs,
    stop: async () => {
      if (child.killed) {
        return;
      }
      child.kill('SIGTERM');
      await new Promise((resolve) => child.once('exit', resolve));
    }
  };
}

module.exports = {
  startServer
};
