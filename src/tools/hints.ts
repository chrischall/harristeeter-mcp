/**
 * Context-group hints, published on each tool as `_meta.mint` (the mcp-host
 * context-groups contract). The types and builder live in
 * `@chrischall/mcp-utils/mint`.
 *
 * Grocery tools sit in the `food` group; the pharmacy tools in `health`.
 * No read is canonical yet: upcoming orders and refill status have not been
 * observed with real data, and a canonical read needs a verified brief view.
 */
import { mintMeta } from '@chrischall/mcp-utils/mint';

export const foodMeta = mintMeta('food');
export const healthMeta = mintMeta('health');
