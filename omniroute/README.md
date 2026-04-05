# OmniRoute Configuration

AI gateway com 6 providers e 112+ modelos via endpoint OpenAI-compatible.

## Providers

| Provider | Prefixo | Modelos | Tipo |
|----------|---------|---------|------|
| Claude Code | `cc/` | 5 | Subscription (pro) |
| OpenAI Codex | `cx/`, `codex/` | 32 | OAuth |
| Kiro | `kr/`, `kiro/` | 4 | OAuth |
| Google Gemini | `gemini/` | 54 | OAuth |
| Antigravity | `antigravity/` | 7 | OAuth |
| LM Studio | `openai-compatible/` | 5+ | Local (Windows/WSL) |

## Uso

```bash
# API
curl http://localhost:20128/v1/models \
  -H "Authorization: Bearer sk_omniroute"

# Chat com Claude Code
curl http://localhost:20128/v1/chat/completions \
  -H "Authorization: Bearer sk_omniroute" \
  -H "Content-Type: application/json" \
  -d '{"model":"cc/claude-sonnet-4-5-20250929","messages":[{"role":"user","content":"Hello"}]}'

# Chat com LM Studio (local)
curl http://localhost:20128/v1/chat/completions \
  -H "Authorization: Bearer sk_omniroute" \
  -H "Content-Type: application/json" \
  -d '{"model":"openai-compatible/qwen3.5-2b-uncensored-hauhaucs-aggressive","messages":[{"role":"user","content":"Hello"}]}'
```

## Claude Code CLI

Config em `~/.claude/settings.json`:
```json
{
  "env": {
    "ANTHROPIC_BASE_URL": "http://localhost:20128/v1",
    "ANTHROPIC_AUTH_TOKEN": "sk_omniroute",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "cc/claude-sonnet-4-5-20250929"
  }
}
```

## Setup

```bash
bash ~/dotfiles/omniroute/setup.sh
```

## LM Studio

Roda no Windows (host WSL) na porta `1234`.
Acesso via `http://172.26.64.1:1234/v1` (gateway do WSL).

Para adicionar novos modelos:
1. Carregue o modelo no LM Studio
2. No dashboard OmniRoute → Providers → Sync Models
3. Ou edite `apply-config.mjs` e rode `node apply-config.mjs`
