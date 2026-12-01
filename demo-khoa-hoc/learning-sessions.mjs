import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, openSync, closeSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { accountFile } from './learning-accounts.mjs';

const databaseFile = process.env.DEMO_LEARNING_SESSIONS || accountFile + '.sessions.sqlite';
let statements;

function store() {
  if (statements) return statements;
  mkdirSync(dirname(databaseFile), { recursive: true, mode: 0o700 });
  closeSync(openSync(databaseFile, 'a', 0o600));
  const db = new DatabaseSync(databaseFile);
  db.exec(`PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS sessions (
      key TEXT PRIMARY KEY, username TEXT NOT NULL, role TEXT NOT NULL,
      credential TEXT NOT NULL, expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS session_expiration ON sessions(expires);`);
  statements = {
    read: db.prepare('SELECT username, role, credential, expires FROM sessions WHERE key = ?'),
    drop: db.prepare('DELETE FROM sessions WHERE key = ?'),
    purge: db.prepare('DELETE FROM sessions WHERE expires <= ?'),
    put: db.prepare('INSERT INTO sessions VALUES (?, ?, ?, ?, ?)'),
  };
  return statements;
}

export function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function accountMarker(account) {
  return tokenHash(JSON.stringify([account.digest, account.revision ?? null]));
}

export function lookupSession(key) {
  return key ? store().read.get(key) : null;
}

export function removeSession(key) {
  if (key) store().drop.run(key);
}

export function issueSession(username, role, account, maxAge) {
  const token = randomBytes(32).toString('hex');
  const now = Date.now();
  const sessionStore = store();
  sessionStore.purge.run(now);
  sessionStore.put.run(tokenHash(token), username, role, accountMarker(account), now + maxAge * 1000);
  return token;
}
