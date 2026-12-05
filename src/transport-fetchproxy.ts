// Adapter letting @fetchproxy/server satisfy HtTransport.
//
// harristeeter.com runs on Kroger's web platform behind Akamai Bot Manager: a
// server-side request does not even get an HTTP response (the edge resets the
// HTTP/2 stream, on `/` as much as on the API). Every call therefore runs
// inside the user's own signed-in tab, which has already cleared the edge and
// carries the session cookies. There is no server-side fallback to offer.
//
// The verb surface (fetch / runProbe / status / start / close) comes from the
// shared `createFetchproxyTransport` in @chrischall/mcp-utils/fetchproxy; this
// module only adds the pharmacy-tab hint to a timed-out write.

import {
  createFetchproxyTransport,
  type CreateFetchproxyTransportOptions,
  type FetchproxyTransport as FetchproxyVerbTransport,
} from '@chrischall/mcp-utils/fetchproxy';
import { McpToolError } from '@chrischall/mcp-utils';
import type { HtTransport, FetchInit, FetchResult } from './transport.js';

/**
 * Observed live 2026-11-11: when every open harristeeter.com tab is a pharmacy
 * (/rx/…) page, POSTs relayed through it never answer while GETs do. Say so,
 * because the bare timeout reads like a dead bridge.
 */
export const RX_TAB_HINT =
  'If the only harristeeter.com tabs open are pharmacy (/rx) pages, open https://www.harristeeter.com/ in another tab — the bridge cannot send these requests from a pharmacy page.';

export interface HtTransportOptions {
  /**
   * Bridge port override. Leave unset so @fetchproxy/server applies
   * `FETCHPROXY_WS_PORT ?? 37149` — the concentrator port the whole fleet
   * shares and the ContextMint Bridge extension dials.
   */
  port?: number;
  version: string;
  fetchTimeoutMs?: number;
  /** Test seam: build a fake FetchproxyServer instead of a real bridge. */
  createServer?: CreateFetchproxyTransportOptions['createServer'];
}

/** The bridge transport: the shared verb surface, with `fetch` narrowed to HtTransport's. */
export type HtBridgeTransport = Omit<HtTransport, 'status' | 'runProbe'> & Pick<FetchproxyVerbTransport, 'status' | 'runProbe'>;

export function createHtTransport(opts: HtTransportOptions): HtBridgeTransport {
  const inner = createFetchproxyTransport<FetchproxyVerbTransport>({
    ...(opts.port !== undefined ? { port: opts.port } : {}),
    serverName: 'harristeeter-mcp',
    version: opts.version,
    logListening: true,
    debugEnvVar: 'HARRISTEETER_DEBUG',
    domains: ['harristeeter.com'],
    defaultSubdomain: 'www',
    ...(opts.fetchTimeoutMs !== undefined ? { fetchTimeoutMs: opts.fetchTimeoutMs } : {}),
    ...(opts.createServer !== undefined ? { createServer: opts.createServer } : {}),
  });

  return {
    start: () => inner.start(),
    close: () => inner.close(),
    status: () => inner.status(),
    runProbe: (fetchFn, probePath) => inner.runProbe(fetchFn, probePath),
    async fetch(init: FetchInit): Promise<FetchResult> {
      try {
        const response = await inner.fetch({
          method: init.method,
          path: init.path,
          headers: init.headers,
          body: init.body,
        });
        return { status: response.status, body: response.body, url: response.url };
      } catch (err) {
        if (init.method !== 'GET' && (err as Error)?.name === 'FetchproxyTimeoutError') {
          throw new McpToolError((err as Error).message, { hint: RX_TAB_HINT, kind: 'timeout', cause: err });
        }
        throw err;
      }
    },
  };
}
