const fs = require('fs');
const path = require('path');
const { buildSeed } = require('./data/seed');

const FILE = path.join(__dirname, '..', 'data-runtime.json');
const persist = () => process.env.PERSIST === 'true';

let state;

function init() {
  if (persist() && fs.existsSync(FILE)) {
    try { state = JSON.parse(fs.readFileSync(FILE, 'utf8')); return state; } catch { /* usa seed */ }
  }
  state = buildSeed();
  return state;
}

function save() {
  if (persist()) fs.writeFileSync(FILE, JSON.stringify(state));
}

function reset() {
  state = buildSeed();
  save();
  return state;
}

const get = () => state;

module.exports = { init, get, save, reset };
