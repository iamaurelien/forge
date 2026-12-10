import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

describe('service worker safety', () => {
  it('never intercepts /api/*, /_next/data/*, or non-GET requests, while serving precached shell assets', () => {
    const swPath = path.resolve(process.cwd(), 'public/sw.js');
    const source = fs.readFileSync(swPath, 'utf8');

    const listeners = new Map<string, (event: unknown) => void>();
    const sandbox = {
      URL,
      self: {
        location: { origin: 'https://forge.example.com' },
        addEventListener: (type: string, cb: (event: unknown) => void) => {
          listeners.set(type, cb);
        },
        skipWaiting: () => Promise.resolve(),
        clients: { claim: () => Promise.resolve() },
      },
      caches: {
        open: () => Promise.resolve({ addAll: () => Promise.resolve() }),
        keys: () => Promise.resolve([]),
        delete: () => Promise.resolve(true),
        match: () => Promise.resolve(new Response('cached')),
      },
      fetch: () => Promise.resolve(new Response('network')),
    };

    vm.runInNewContext(source, sandbox);

    const fetchHandler = listeners.get('fetch');
    expect(fetchHandler).toBeTypeOf('function');

    function simulateFetch(url: string, method = 'GET'): boolean {
      let responded = false;
      fetchHandler?.({
        request: { url, method },
        respondWith: () => {
          responded = true;
        },
      });
      return responded;
    }

    // Must NEVER intercept API or data routes or mutations
    expect(simulateFetch('https://forge.example.com/api/workouts', 'GET')).toBe(false);
    expect(simulateFetch('https://forge.example.com/api/stats', 'GET')).toBe(false);
    expect(simulateFetch('https://forge.example.com/api/auth/session', 'GET')).toBe(false);
    expect(simulateFetch('https://forge.example.com/api/workouts', 'POST')).toBe(false);
    expect(simulateFetch('https://forge.example.com/_next/data/build/index.json', 'GET')).toBe(false);
    expect(simulateFetch('https://evil.example.net/icon-192.svg', 'GET')).toBe(false);

    // Precached static shell assets ARE handled
    expect(simulateFetch('https://forge.example.com/manifest.webmanifest', 'GET')).toBe(true);
    expect(simulateFetch('https://forge.example.com/icon-192.svg', 'GET')).toBe(true);
  });
});
