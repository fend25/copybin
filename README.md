# 🔥 Copybin

Ephemeral pastebin with PIN protection. RAM only, no logs, no persistence.

## Features

- **Zero persistence** — data lives only in memory
- **Auto-expire** — pastes self-destruct after 5 minutes
- **PIN protected** — share link publicly, PIN privately
- **Burn after reading** — optional one-time view
- **No dependencies** — pure Node.js

## Quick Start
```bash
docker compose up -d
```

Available at `http://localhost:3000`

## Usage

1. Paste your secret
2. Set PIN (or get random 4-digit)
3. Share link in public chat
4. Send PIN via secure channel

### curl
```bash
# create paste
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{"content":"secret","pin":"1234","burn":false}'

# view paste
curl -X POST http://localhost:3000/<id> \
  -H "Content-Type: application/json" \
  -d '{"pin":"1234"}'
```

## Reverse Proxy with Basic Auth (Caddy)
```
yourdomain.com {
    basicauth {
        user $2a$14$hashedpassword
    }
    reverse_proxy localhost:3000
}
```

Generate password hash:
```bash
caddy hash-password --plaintext 'your_password'
```

## Configuration

Environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |

## License

MIT