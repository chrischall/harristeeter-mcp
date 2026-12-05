import { join } from 'node:path';
import { defineServerBootSuite } from '@chrischall/mcp-utils/test';

// End-to-end boot guard: spawns the REAL built artifact (package.json `bin` is
// dist/bundle.js) and runs the handshake an MCP host runs at install time, once
// with node_modules and once from a bare directory (the .mcpb runtime).
//
// harristeeter-mcp needs no credentials — every call rides the browser tab's
// own signed-in session — so it must boot with the optional Kroger app
// credentials blank.
defineServerBootSuite({
  root: join(import.meta.dirname, '..'),
  bin: 'dist/bundle.js',
  minTools: 5, // a floor, never the exact count: PR CI runs the branch merged with main
  mustInclude: ['ht_healthcheck', 'ht_search_products'],
  blankEnv: ['KROGER_API_CLIENT_ID', 'KROGER_API_CLIENT_SECRET'],
  // Keep the boot test off the shared fleet concentrator port (37149) so it can
  // never disturb — or be disturbed by — a real bridge running on this machine.
  env: { HARRISTEETER_WS_PORT: '39731' },
});
