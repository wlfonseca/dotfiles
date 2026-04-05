#!/usr/bin/env bash
# OmniRoute Setup Script
# Restores all provider configurations, API keys, and Claude Code settings

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
DATA_DIR="${HOME}/.omniroute"

echo "=== OmniRoute Setup ==="

# 1. Install OmniRoute
if ! command -v omniroute &>/dev/null; then
  echo "[1/4] Installing OmniRoute..."
  npm install -g omniroute
else
  echo "[1/4] OmniRoute already installed: $(omniroute --version 2>/dev/null)"
fi

# 2. Start server (if not running)
if ! curl -sf http://localhost:20128/v1/models &>/dev/null; then
  echo "[2/4] Starting OmniRoute..."
  # Kill any existing instance
  fuser -k 20128/tcp 2>/dev/null || true
  sleep 1
  nohup omniroute --no-open > /tmp/omniroute.log 2>&1 &
  echo "Waiting for server..."
  for i in $(seq 1 20); do
    if curl -sf http://localhost:20128/v1/models &>/dev/null; then
      break
    fi
    sleep 1
  done
else
  echo "[2/4] OmniRoute already running"
fi

# 3. Apply configuration
echo "[3/4] Applying provider configuration..."
node "$SCRIPT_DIR/apply-config.mjs"

# 4. Configure Claude Code
echo "[4/4] Configuring Claude Code..."
cat > "${HOME}/.claude/settings.json" << 'EOF'
{
  "env": {
    "ANTHROPIC_BASE_URL": "http://localhost:20128/v1",
    "ANTHROPIC_AUTH_TOKEN": "sk_omniroute",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "cc/claude-opus-4-5-20251101",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "cc/claude-sonnet-4-5-20250929",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "cc/claude-haiku-4-5-20251001"
  }
}
EOF

echo ""
echo "=== Setup Complete ==="
echo "API:     http://localhost:20128/v1"
echo "Dashboard: http://localhost:20128"
echo "API Key: sk_omniroute"
echo ""
echo "Providers configured:"
echo "  - Claude Code (cc/)        : 5 models (Subscription Pro)"
echo "  - OpenAI Codex (cx/)       : 32 models"
echo "  - Kiro (kr/)               : Claude Sonnet 4.5, Haiku 4.5"
echo "  - Google Gemini (gemini/)   : 54 models"
echo "  - Antigravity              : 7 models"
echo "  - LM Studio (openai-compatible/): Local models from Windows"
echo ""
echo "Test: curl http://localhost:20128/v1/models -H 'Authorization: Bearer sk_omniroute'"
