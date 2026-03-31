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
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import * as z from 'zod/v4';
const API_BASE = process.env['MOTE_API_URL'] ?? 'https://mote-api-production.up.railway.app';
// ── API helpers ──────────────────────────────────────────────────────────
async function apiGet(path) {
    const res = await fetch(`${API_BASE}${path}`, {
        headers: { 'Accept': 'application/json' },
    });
    if (!res.ok) {
        const text = await res.text();
        throw new Error(`API ${res.status}: ${text}`);
    }
    return res.json();
}
// ── Server setup ─────────────────────────────────────────────────────────
const server = new McpServer({
    name: 'mote-registry',
    version: '0.1.0',
});
// ── Categories ───────────────────────────────────────────────────────────
const CATEGORIES = [
    'travel',
    'professional_services',
    'digital_services',
    'physical_goods',
    'defi',
    'food_beverage',
    'health_wellness',
    'creative_services',
    'local_services',
    'other',
];
// ── Tool: search_merchants ───────────────────────────────────────────────
server.registerTool('search_merchants', {
    description: 'Search the MOTE merchant registry for businesses. Filter by text query, category, and location. Returns matching merchants with name, category, description, location, pricing, and contact info.',
    inputSchema: {
        query: z.string().describe('Search query, e.g. "Thai food Nashville" or "web design"'),
        category: z.string().optional().describe('Filter by category: travel, professional_services, digital_services, physical_goods, defi, food_beverage, health_wellness, creative_services, local_services, other'),
        location: z.string().optional().describe('Filter by location, e.g. "Nashville, TN" or "Austin"'),
        limit: z.number().optional().default(10).describe('Max results to return (default 10, max 100)'),
    },
}, async ({ query, category, location, limit }) => {
    const params = new URLSearchParams();
    if (category)
        params.set('category', category);
    params.set('limit', '100');
    params.set('offset', '0');
    const data = await apiGet(`/v1/merchants?${params}`);
    let merchants = data.merchants ?? [];
    // Client-side text search (query matches name, tagline, category, location)
    if (query) {
        const q = query.toLowerCase();
        merchants = merchants.filter((m) => {
            const searchable = [
                m.business_name,
                m.tagline,
                m.category,
                m.location,
            ].filter(Boolean).join(' ').toLowerCase();
            return searchable.includes(q) || q.split(/\s+/).some(word => searchable.includes(word));
        });
    }
    // Client-side location filter
    if (location) {
        const loc = location.toLowerCase();
        merchants = merchants.filter((m) => m.location && m.location.toLowerCase().includes(loc));
    }
    const capped = Math.min(limit ?? 10, 100);
    merchants = merchants.slice(0, capped);
    if (merchants.length === 0) {
        return {
            content: [{
                    type: 'text',
                    text: `No merchants found matching "${query}"${category ? ` in category "${category}"` : ''}${location ? ` near "${location}"` : ''}. Try broadening your search.`,
                }],
        };
    }
    const results = merchants.map((m) => ({
        id: m.id,
        name: m.business_name,
        category: m.category,
        tagline: m.tagline,
        location: m.location ?? null,
        price_range: m.price_from ?? null,
        delivery_time: m.delivery_time ?? null,
        reputation_score: m.reputation?.score ?? null,
        profile_url: m.profile ?? null,
        mpp_url: m.mpp ?? null,
    }));
    return {
        content: [{
                type: 'text',
                text: JSON.stringify({
                    count: results.length,
                    total_in_registry: data.count,
                    merchants: results,
                }, null, 2),
            }],
    };
});
// ── Tool: get_merchant ───────────────────────────────────────────────────
server.registerTool('get_merchant', {
    description: 'Get the full profile for a specific merchant by ID or slug. Returns all details including description, pricing, delivery, reputation, contact info, and machine-readable manifest URLs (llms.txt, MPP, x402).',
    inputSchema: {
        id: z.string().describe('Merchant ID or slug, e.g. "tulum-beachfront-suites"'),
    },
}, async ({ id }) => {
    const merchant = await apiGet(`/v1/merchants/${encodeURIComponent(id)}`);
    const profile = {
        id: merchant.id,
        did: merchant.did,
        name: merchant.business_name,
        tagline: merchant.tagline,
        description: merchant.description,
        category: merchant.category,
        location: merchant.location ?? null,
        pricing: merchant.pricing ?? null,
        delivery: merchant.delivery ?? null,
        reputation: merchant.reputation ?? null,
        website: merchant.website ?? null,
        registered_at: merchant.registered_at ?? null,
        contact: merchant.how_to_hire ?? null,
        manifests: {
            llms_txt_url: merchant.manifests?.llms_txt ?? null,
            mpp_url: merchant.manifests?.mpp ?? null,
            x402_url: merchant.manifests?.x402 ?? null,
        },
    };
    return {
        content: [{
                type: 'text',
                text: JSON.stringify(profile, null, 2),
            }],
    };
});
// ── Tool: list_categories ────────────────────────────────────────────────
server.registerTool('list_categories', {
    description: 'List all business categories in the MOTE registry with the number of merchants in each. Use this to discover what types of businesses are available before searching.',
}, async () => {
    const data = await apiGet('/v1/merchants?limit=100&offset=0');
    const merchants = data.merchants ?? [];
    const counts = {};
    for (const cat of CATEGORIES) {
        counts[cat] = 0;
    }
    for (const m of merchants) {
        const cat = m.category ?? 'other';
        counts[cat] = (counts[cat] ?? 0) + 1;
    }
    const categories = CATEGORIES.map(cat => ({
        category: cat,
        display_name: cat.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        merchant_count: counts[cat],
    }));
    return {
        content: [{
                type: 'text',
                text: JSON.stringify({
                    total_merchants: data.count ?? merchants.length,
                    categories,
                }, null, 2),
            }],
    };
});
// ── Start ────────────────────────────────────────────────────────────────
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
}
main().catch(err => {
    process.stderr.write(`mote-registry MCP error: ${err.message}\n`);
    process.exit(1);
});
