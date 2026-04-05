#!/usr/bin/env node
// Apply OmniRoute provider configuration to SQLite database

import { Database } from 'better-sqlite3';
import { randomUUID } from 'crypto';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.HOME + '/.omniroute/storage.sqlite';

// Resolve better-sqlite3 from omniroute's node_modules
const omnirouteRoot = join(__dirname, '../../..');
const betterSqlite3Path = join(omnirouteRoot, 'node_modules/better-sqlite3');
const { default: BetterSQLite3 } = await import(betterSqlite3Path);

const db = new Database(dbPath);
const now = new Date().toISOString();

console.log('Applying OmniRoute configuration...');

// ── API Key ──
const existingKey = db.prepare("SELECT id FROM api_keys WHERE key = ?").get('sk_omniroute');
if (!existingKey) {
  db.prepare(`INSERT INTO api_keys (id, name, key, no_log, created_at, auto_resolve, is_active, max_sessions)
    VALUES (?, 'default-key', 'sk_omniroute', 0, ?, 0, 1, -1)`).run(randomUUID(), now);
  console.log('  ✓ API key: sk_omniroute');
} else {
  console.log('  ⏭ API key exists');
}

// ── Claude Code (cc) ──
// Read OAuth token from Claude Code credentials
let claudeToken = null;
try {
  const creds = JSON.parse(readFileSync(process.env.HOME + '/.claude/.credentials.json', 'utf8'));
  claudeToken = creds.claudeAiOauth;
} catch {}

const ccConn = db.prepare("SELECT id FROM provider_connections WHERE provider = 'cc'").get();
if (!ccConn) {
  const expiresAt = claudeToken ? new Date(claudeToken.expiresAt).toISOString() : '2027-01-01T00:00:00.000Z';
  db.prepare(`INSERT INTO provider_connections (
    id, provider, auth_type, priority, is_active,
    access_token, refresh_token, expires_at, token_expires_at,
    test_status, created_at, updated_at, provider_specific_data
  ) VALUES (?, 'cc', 'oauth', 1, 1, ?, ?, ?, ?, 'active', ?, ?, ?)`).run(
    randomUUID(),
    claudeToken?.accessToken || '',
    claudeToken?.refreshToken || '',
    expiresAt,
    expiresAt,
    now, now,
    JSON.stringify({ subscriptionType: claudeToken?.subscriptionType || 'pro', rateLimitTier: 'default_claude_ai' })
  );
  console.log('  ✓ Claude Code (cc/): 5 models');
} else {
  console.log('  ⏭ Claude Code exists');
}

// ── LM Studio provider node ──
const LM_STUDIO_BASE = 'http://172.26.64.1:1234/v1';
const lmNode = db.prepare("SELECT id FROM provider_nodes WHERE name = 'LM Studio'").get();
let lmNodeId = lmNode?.id;
if (!lmNodeId) {
  lmNodeId = 'openai-compatible-chat-lm-studio-' + randomUUID();
  db.prepare(`INSERT INTO provider_nodes (id, type, name, prefix, api_type, base_url, chat_path, models_path, created_at, updated_at)
    VALUES (?, 'openai-compatible', 'LM Studio', 'openai-compatible', 'chat', ?, '/chat/completions', '/models', ?, ?)`).run(
    lmNodeId, LM_STUDIO_BASE, now, now
  );
  console.log('  ✓ LM Studio node created');
} else {
  console.log('  ⏭ LM Studio node exists');
}

// ── LM Studio connection ──
const lmConn = db.prepare("SELECT id FROM provider_connections WHERE provider = 'openai-compatible'").get();
if (!lmConn) {
  db.prepare(`INSERT INTO provider_connections (
    id, provider, auth_type, priority, is_active,
    api_key, test_status, created_at, updated_at, provider_specific_data
  ) VALUES (?, 'openai-compatible', 'none', 1, 1, 'dummy', 'active', ?, ?, ?)`).run(
    'openai-compatible-' + randomUUID(), now, now, JSON.stringify({})
  );
  console.log('  ✓ openai-compatible connection created');
}

// ── LM Studio custom models ──
const lmModels = [
  { id: 'liquid/lfm2-1.2b', name: 'LFM2 1.2B', source: 'auto-sync', apiFormat: 'chat-completions', supportedEndpoints: ['chat'] },
  { id: 'qwen3-vl-4b-thinking', name: 'Qwen3 VL 4B Thinking', source: 'auto-sync', apiFormat: 'chat-completions', supportedEndpoints: ['chat'] },
  { id: 'qwen3-vl-4b-thinking:2', name: 'Qwen3 VL 4B Thinking v2', source: 'auto-sync', apiFormat: 'chat-completions', supportedEndpoints: ['chat'] },
  { id: 'qwen3.5-2b-uncensored-hauhaucs-aggressive', name: 'Qwen3.5 2B Uncensored', source: 'auto-sync', apiFormat: 'chat-completions', supportedEndpoints: ['chat'] },
  { id: 'text-embedding-nomic-embed-text-v1.5', name: 'Nomic Embed Text v1.5', source: 'auto-sync', apiFormat: 'chat-completions', supportedEndpoints: ['chat'] }
];
db.prepare("INSERT OR REPLACE INTO key_value (namespace, key, value) VALUES ('customModels', ?, ?)").run(
  'openai-compatible', JSON.stringify(lmModels)
);
console.log('  ✓ LM Studio models: ' + lmModels.length);

db.close();
console.log('\nDone! Restart OmniRoute to apply changes.');
