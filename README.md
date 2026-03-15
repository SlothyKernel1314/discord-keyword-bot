# Discord Keyword Responder Bot

A lightweight, self-hosted Discord bot that monitors specific channels and automatically replies when a keyword is detected. Supports regex patterns, multiple random replies per trigger, and hot-reload without restart.

Built with [discord.js](https://discord.js.org/) v14, deployed as a Docker container.

## Features

- **Simple word detection** — automatic word boundaries, case-insensitive
- **Regex support** — handle plurals, conjugations, multi-word variants
- **Random replies** — multiple possible responses per trigger, picked at random
- **Channel filtering** — only monitors the channels you choose
- **Anti-loop** — ignores all bot messages (including its own)
- **Hot-reload** — edit `triggers.json`, changes apply in seconds without restarting
- **Separate config files** — `config.json` for bot settings, `triggers.json` for keywords and replies
- **Tiny footprint** — ~50-70 MB RAM (Node.js + discord.js + Docker overhead)

## Quick Start

### Prerequisites

- Docker and Docker Compose
- A Discord bot with the **Message Content** privileged intent enabled ([Discord Developer Portal](https://discord.com/developers/applications))

### 1. Clone the repo

```bash
git clone https://github.com/YOUR-USERNAME/discord-keyword-bot.git
cd discord-keyword-bot
```

### 2. Configure the bot token

```bash
cp .env.example .env
nano .env
```

Paste your Discord bot token (no quotes, no spaces around `=`):

```
DISCORD_TOKEN=your_bot_token_here
```

### 3. Configure the channels to monitor

```bash
cp config/triggers.example.json config/triggers.json
nano config/config.json
```

Replace the placeholder channel IDs in `allowedChannels` with your real Discord channel IDs.

To get a channel ID: enable Developer Mode in Discord settings, then right-click a channel → "Copy ID".

### 4. Configure triggers

```bash
nano config/triggers.json
```

See [Trigger Format](#trigger-format) below.

### 5. Launch

```bash
docker compose up -d
docker compose logs -f
```

You should see:

```
[INFO] 3 trigger(s) chargé(s).
[INFO] Bot connecté en tant que YourBot#1234
[INFO] Channels surveillés : 123456789, 987654321
[INFO] Hot-reload : activé
```

## Trigger Format

Triggers are defined in `config/triggers.json`. Each trigger has this structure:

```json
{
  "_comment": "Human-readable description (ignored by the bot)",
  "name": "trigger name (shown in logs)",
  "pattern": "word or regex",
  "regex": false,
  "replies": [
    "Possible reply 1",
    "Possible reply 2"
  ]
}
```

### Simple word trigger

```json
{
  "name": "hello",
  "pattern": "hello",
  "regex": false,
  "replies": ["Hello there!", "Hi!", "Hey!"]
}
```

With `"regex": false`, the bot automatically adds word boundaries and case-insensitivity. "hello" matches in "say hello to everyone" but not in "helloween".

### Regex trigger (plurals, variants)

```json
{
  "name": "cat/cats",
  "pattern": "\\bcats?\\b",
  "regex": true,
  "replies": ["Meow!", "Did someone say cat? 🐱"]
}
```

With `"regex": true`, the pattern is used as a raw JavaScript regex. The `i` flag (case-insensitive) is added automatically.

**Note:** In JSON, backslashes must be doubled (`\\b` to get `\b`).

### Common regex patterns

| Pattern | Matches |
|---|---|
| `\\bpieds?\\b` | pied, pieds |
| `\\b(?:chat\|chaton\|matou)s?\\b` | chat, chats, chaton, chatons, matou, matous |
| `\\btrous?\\s+noirs?\\b` | trou noir, trous noirs, trous noir |
| `\\bcliqu(?:e\|ez)\\b` | clique, cliquez |

## Configuration

### config.json

| Field | Description | Restart needed? |
|---|---|---|
| `allowedChannels` | Array of Discord channel IDs to monitor | Yes |
| `singleTriggerPerMessage` | If `true`, only the first matching trigger fires per message | Yes |
| `hotReload` | If `true`, watches `triggers.json` for changes every 5 seconds | Yes |

### triggers.json

See [Trigger Format](#trigger-format). Changes are picked up automatically via hot-reload (no restart needed).

### Docker commands

| What changed | Command |
|---|---|
| `config/triggers.json` | Nothing (hot-reload) |
| `config/config.json` | `docker compose restart` |
| `.env` | `docker compose down && docker compose up -d` |
| `bot.js` or `package.json` | `docker compose up -d --build` |

## Project Structure

```
discord-keyword-bot/
├── bot.js                  # Main bot script
├── package.json            # Node.js dependencies
├── Dockerfile              # Docker image (node:22-alpine)
├── docker-compose.yml      # Docker Compose config
├── .env.example            # Template for the bot token
├── .gitignore
├── LICENSE                 # MIT License
├── CHANGELOG.md
├── README.md
└── config/
    ├── config.json             # Bot settings (channels, options)
    ├── triggers.json           # Your triggers (git-ignored)
    └── triggers.example.json   # Example triggers (committed)
```

## Discord Setup

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications)
2. Select your application → **Bot**
3. Under **Privileged Gateway Intents**, enable **Message Content Intent**
4. The bot needs **Send Messages** and **Read Message History** permissions in the channels it monitors

## License

[MIT](LICENSE)
