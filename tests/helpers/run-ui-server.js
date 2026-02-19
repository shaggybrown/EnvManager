const { mkdtempSync, copyFileSync } = require('fs');
const { tmpdir } = require('os');
const path = require('path');

const rootDir = path.resolve(__dirname, '..', '..');
const sourceStore = path.join(rootDir, 'data', 'store.json');
const tempDir = mkdtempSync(path.join(tmpdir(), 'envmanager-ui-'));
const storeFile = path.join(tempDir, 'store.json');
copyFileSync(sourceStore, storeFile);

process.env.PORT = process.env.PORT || '8793';
process.env.DATA_FILE = storeFile;
process.env.BASE_PATH = process.env.BASE_PATH || '';

require(path.join(rootDir, 'server.js'));
