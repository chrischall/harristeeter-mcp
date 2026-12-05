import { describe, it, expect } from 'vitest';
import type { CreateFetchproxyTransportOptions, FetchproxyServer } from '@chrischall/mcp-utils/fetchproxy';
import { createHtTransport, RX_TAB_HINT } from '../src/transport-fetchproxy.js';

type ServerOpts = Parameters<NonNullable<CreateFetchproxyTransportOptions['createServer']>>[0];

function timeoutError(): Error {
  const e = new Error('https://www.harristeeter.com/atlas/v1/x did not respond within 30000ms.');
  e.name = 'FetchproxyTimeoutError';
  return e;
}

/** A fake FetchproxyServer whose request() always times out; captures the constructor opts. */
function fakeServer(seen: ServerOpts[]) {
  return (opts: ServerOpts) => {
    seen.push(opts);
    return {
      listen: async () => {},
      close: async () => {},
      bridgeHealth: () => ({ port: opts.port ?? 0 }),
      request: async () => {
        throw timeoutError();
      },
    } as unknown as FetchproxyServer;
  };
}

function transportThatTimesOut() {
  return createHtTransport({ version: '0.0.0', createServer: fakeServer([]) });
}

type HintedError = Error & { hint?: string; kind?: string };

/** The rejection, typed — and a failure if the call resolved instead. */
async function failure(p: Promise<unknown>): Promise<HintedError> {
  try {
    await p;
  } catch (e) {
    return e as HintedError;
  }
  throw new Error('expected the call to reject');
}

describe('createHtTransport', () => {
  it('adds the pharmacy-tab hint to a POST that times out', async () => {
    const err = await failure(transportThatTimesOut().fetch({ method: 'POST', path: '/atlas/v1/x', body: '{}' }));
    expect(err).toBeInstanceOf(Error);
    expect(err.hint).toBe(RX_TAB_HINT);
    expect(err.kind).toBe('timeout');
  });

  it('leaves a GET timeout as the bridge reported it', async () => {
    const err = await failure(transportThatTimesOut().fetch({ method: 'GET', path: '/atlas/v1/x' }));
    expect(err.name).toBe('FetchproxyTimeoutError');
    expect(err.hint).toBeUndefined();
  });

  it('forwards no port when none is set, so FETCHPROXY_WS_PORT ?? 37149 applies', () => {
    const seen: ServerOpts[] = [];
    createHtTransport({ version: '0.0.0', createServer: fakeServer(seen) });
    expect(seen).toHaveLength(1);
    expect('port' in seen[0]!).toBe(false);
  });

  it('forwards an explicit port override', () => {
    const seen: ServerOpts[] = [];
    createHtTransport({ version: '0.0.0', port: 39_000, createServer: fakeServer(seen) });
    expect(seen[0]!.port).toBe(39_000);
  });

  it('serves www.harristeeter.com as harristeeter-mcp', () => {
    const seen: ServerOpts[] = [];
    createHtTransport({ version: '1.2.3', createServer: fakeServer(seen) });
    expect(seen[0]).toMatchObject({ serverName: 'harristeeter-mcp', version: '1.2.3', domains: ['harristeeter.com'] });
  });
});
