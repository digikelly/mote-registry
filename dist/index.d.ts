#!/usr/bin/env node
/**
 * MOTE Registry MCP Server
 *
 * Exposes the MOTE AI agent registry as MCP tools so any LLM can
 * discover businesses that are machine-readable and ready for agent commerce.
 *
 * Three tools:
 *   search_merchants — search by query, category, location
 *   get_merchant     — full profile for a specific merchant
 *   list_categories  — all business categories with merchant counts
 *
 * Install in Claude Desktop:
 *   {
 *     "mcpServers": {
 *       "mote-registry": {
 *         "command": "node",
 *         "args": ["<path>/mcp/dist/index.js"]
 *       }
 *     }
 *   }
 */
export {};
