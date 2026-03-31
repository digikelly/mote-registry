# MOTE Registry MCP Server

Search the [MOTE](https://mote.network) AI agent registry — find businesses that are machine-readable and ready for agent commerce.

MOTE gives businesses a permanent decentralised identity (DID) on Sui blockchain and submits them to major AI agent registries so autonomous AI agents can discover and transact with them.

## Tools

| Tool | Description |
|------|-------------|
| `search_merchants` | Search for merchants by keyword, category, and location |
| `get_merchant` | Get full profile for a specific merchant |
| `list_categories` | List all business categories with merchant counts |

## Install

### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "mote-registry": {
      "command": "npx",
      "args": ["tsx", "/path/to/mote/mcp/src/index.ts"]
    }
  }
}
```

Or if you've built the project:

```json
{
  "mcpServers": {
    "mote-registry": {
      "command": "node",
      "args": ["/path/to/mote/mcp/dist/index.js"]
    }
  }
}
```

### Claude Code

```bash
claude mcp add mote-registry -- npx tsx /path/to/mote/mcp/src/index.ts
```

### Local development

```bash
# From repo root
npm run mcp          # points to localhost:3000
npm run mcp:prod     # points to production API
```

## Example queries

Once installed, you can ask your AI assistant:

- "Find me a florist in Austin under $75"
- "What restaurants are in the MOTE registry?"
- "Show me the full profile for tulum-beachfront-suites"
- "What categories of businesses are available?"
- "Search for web designers in New York"

## How it works

The MCP server calls the live MOTE API at `https://mote-api-production.up.railway.app/v1/merchants`. No API key required — the merchant registry is public.

Each merchant in MOTE has:
- A **DID** (decentralised identifier) on Sui blockchain
- Machine-readable manifests (`llms.txt`, MPP, x402)
- Reputation scores from on-chain settlement records
- Contact and delivery information

## Categories

- Travel
- Professional Services
- Digital Services
- Physical Goods
- DeFi
- Food & Beverage
- Health & Wellness
- Creative Services
- Local Services
- Other

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `MOTE_API_URL` | `https://mote-api-production.up.railway.app` | MOTE API base URL |

## License

ISC
